import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path

from httpx import ASGITransport, AsyncClient

from app.config import settings
from app.main import app
from app.security import decrypt_bytes
from app.seed import seed_database
from app.services.matching import parse_spoken_confirmation, parse_spoken_option_index


def test_wispr_dictation_punctuation_parsers():
    # Wispr desktop frequently appends trailing periods/punctuation
    assert parse_spoken_confirmation("Yes.") == "yes"
    assert parse_spoken_confirmation("Aama.") == "yes"
    assert parse_spoken_confirmation("Haan ji!") == "yes"
    assert parse_spoken_confirmation("Avunu.") == "yes"
    assert parse_spoken_confirmation("Sare.") == "yes"
    assert parse_spoken_confirmation("Illai.") == "no"
    assert parse_spoken_confirmation("Kadu.") == "no"
    assert parse_spoken_confirmation("Vaddu.") == "no"
    assert parse_spoken_option_index("randavadi.") == 2
    assert parse_spoken_option_index("Rendavathu.") == 2
    assert parse_spoken_option_index("The second one.") == 2
    assert parse_spoken_option_index("Option 2.") == 2
    assert parse_spoken_option_index("Dusra.") == 2

IST = timezone(timedelta(hours=5, minutes=30))


async def _run_full_journey():
    seed_database()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Health check
        h = await client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        # 2. Seeded patient login (Lakshmi Devi)
        res = await client.post(
            "/api/auth/login",
            json={"phone": "9845011111", "password": "patient123", "role": "patient"},
        )
        assert res.status_code == 200
        p_token = res.json()["access_token"]
        p_headers = {"Authorization": f"Bearer {p_token}"}

        # 3. Consent acceptance (first use)
        c_res = await client.post(
            "/api/auth/consent",
            headers=p_headers,
            json={"accepted": True, "caregiver_consent": True},
        )
        assert c_res.status_code == 200
        assert c_res.json()["user"]["consent_accepted_at"] is not None

        # 4. Wispr short-lived client token endpoint
        w_res = await client.post("/api/voice/wispr-token", headers=p_headers)
        assert w_res.status_code == 200
        assert w_res.json()["mode"] in {"wispr_ws", "wispr_unconfigured"}

        # 5. TAMIL ACCEPTANCE TEST: Tamil symptom -> Tamil reply + 4 DISTINCT clinic-hours options
        ta_sym = await client.post(
            "/api/patient/symptoms",
            headers=p_headers,
            json={
                "transcript": "இரண்டு நாளா லேசா காய்ச்சலும் தொண்டை வலியும் இருக்கு",
                "preferred_language": "en",
            },
        )
        assert ta_sym.status_code == 200
        ta_data = ta_sym.json()
        assert ta_data["detected_language"] == "ta"
        opts = ta_data["four_options"]
        assert len(opts) == 4
        assert [o["rank_key"] for o in opts] == ["earliest", "best_fit", "lowest_cost", "same_doctor"]
        # Strictly 4 DISTINCT doctors & varied fees
        assert len({o["doctor_id"] for o in opts}) == 4
        assert len({o["fee"] for o in opts}) >= 3
        # Strictly daytime Mon-Sat 9 AM - 7 PM IST slots (zero night slots!)
        for o in opts:
            dt_ist = datetime.fromisoformat(o["start_time"]).astimezone(IST)
            assert dt_ist.weekday() < 6, f"Slot on Sunday: {dt_ist}"
            assert 9 <= dt_ist.hour < 19, f"Night slot found: {dt_ist}"
            assert "மணி" in o["slot_label"]
            assert "விருப்பம்" in o["spoken_line"]

        # 6. Pick Option #2 -> Localized Tamil confirmation -> Speak "aama" -> Books & confirms in Tamil
        second_opt = opts[1]
        stage_conf = await client.post(
            "/api/patient/confirmations",
            headers=p_headers,
            json={
                "action_type": "book_appointment",
                "payload": second_opt,
                "language": "ta",
                "acted_by_caregiver": True,
            },
        )
        assert stage_conf.status_code == 200
        conf_id = stage_conf.json()["confirmation_id"]
        assert "உறுதி" in stage_conf.json()["readback_text"]

        resolved = await client.post(
            f"/api/patient/confirmations/{conf_id}/resolve",
            headers=p_headers,
            json={"spoken_text": "aama", "language": "ta"},
        )
        assert resolved.status_code == 200
        r_data = resolved.json()
        assert r_data["status"] == "confirmed"
        assert r_data["patient_reply_text"] == "aama"
        assert "பதிவு முடிந்தது" in r_data["spoken_reply"]
        appt_id = r_data["result"]["appointment_id"]
        assert r_data["result"]["pre_visit_brief"]["patient_name"] == "Lakshmi Devi"

        # 7. LANGUAGE SWITCHING BUG CHECK: Hindi immediately after Tamil must detect 'hi', then English -> 'en'
        hi_sym = await client.post(
            "/api/patient/symptoms",
            headers=p_headers,
            json={
                "transcript": "तीन दिन से सुबह चक्कर आ रहा है और थकान लगती है",
                "preferred_language": "ta",  # even with stale hint, Hindi must win!
            },
        )
        assert hi_sym.status_code == 200
        assert hi_sym.json()["detected_language"] == "hi"
        assert "बजे" in hi_sym.json()["four_options"][0]["slot_label"]

        en_sse = await client.post(
            "/api/voice/turn/stream",
            headers=p_headers,
            json={
                "transcript": "Please tell me when my appointment is",
                "preferred_language": "hi",  # English utterance must detect 'en'!
            },
        )
        assert en_sse.status_code == 200
        assert '"detected_language": "en"' in en_sse.text
        assert "event: sentence" in en_sse.text

        # 8. Red-flag symptom escalation check (Hindi chest pain)
        rf = await client.post(
            "/api/patient/symptoms",
            headers=p_headers,
            json={
                "transcript": "मुझे अभी सीने में तेज़ दर्द और सांस लेने में तकलीफ हो रही है",
                "preferred_language": "hi",
            },
        )
        assert rf.status_code == 200
        rf_data = rf.json()
        assert rf_data["is_emergency"] is True
        assert rf_data["emergency_advice"]["emergency_number"] == "112"

        ec = await client.post(
            "/api/patient/emergency/notify-caregiver",
            headers=p_headers,
            json={"intake_id": rf_data["intake_id"]},
        )
        assert ec.status_code == 200
        assert ec.json()["notified"] is True

        # 9. Doctor login -> Dashboard -> Pre-visit brief -> Structured test order
        d_res = await client.post(
            "/api/auth/login",
            json={"phone": "9845022222", "password": "doctor123", "role": "doctor"},
        )
        assert d_res.status_code == 200
        d_headers = {"Authorization": f"Bearer {d_res.json()['access_token']}"}

        dash = await client.get("/api/doctor/dashboard", headers=d_headers)
        assert dash.status_code == 200
        dash_data = dash.json()
        assert len(dash_data["funnel"]["stages"]) == 6
        assert len(dash_data["critical_reports"]) >= 1
        assert any(a["id"] == appt_id for a in dash_data["appointments"])

        lakshmi_id = res.json()["user"]["id"]
        t_order = await client.post(
            "/api/doctor/test-orders",
            headers=d_headers,
            json={
                "patient_id": lakshmi_id,
                "appointment_id": appt_id,
                "test_name": "Lipid Profile",
                "urgency": "soon",
                "prep_instructions": "Fast for 10 hours before blood draw; water allowed.",
            },
        )
        assert t_order.status_code == 200
        order_id = t_order.json()["order"]["id"]
        assert t_order.json()["order"]["plain_explanation"]["spoken_why"]

        # 10. Patient books lab via spoken confirmation ("ji")
        journey = (await client.get("/api/patient/journey", headers=p_headers)).json()
        # Confirm rich in-thread cards persisted in transcript
        assert any(t.get("card") and t["card"]["type"] == "symptom_and_options" for t in journey["transcript"])
        assert any(t.get("card") and t["card"]["type"] == "test_order" for t in journey["transcript"])

        lab = journey["labs"][0]
        lab_conf = await client.post(
            "/api/patient/confirmations",
            headers=p_headers,
            json={
                "action_type": "book_lab",
                "payload": {
                    "test_order_id": order_id,
                    "lab_id": lab["id"],
                    "lab_name": lab["name"],
                    "test_name": "Lipid Profile",
                    "slot_label": lab["available_slots"][0],
                    "price": lab["prices"].get("Lipid Profile", 420),
                },
                "language": "hi",
            },
        )
        assert lab_conf.status_code == 200
        lab_res = await client.post(
            f"/api/patient/confirmations/{lab_conf.json()['confirmation_id']}/resolve",
            headers=p_headers,
            json={"spoken_text": "ji", "language": "hi"},
        )
        assert lab_res.status_code == 200
        assert lab_res.json()["status"] == "confirmed"

        # 11. Upload sample lab report (normal/low) + encryption at rest + report-only Q&A
        rep = await client.post(
            "/api/reports/use-sample",
            headers=p_headers,
            json={"variant": "normal", "test_order_id": order_id},
        )
        assert rep.status_code == 200
        rep_data = rep.json()
        assert rep_data["encrypted_at_rest"] is True
        assert rep_data["card"]["type"] in {"report_ready", "report_summary"}

        qa = await client.post(
            f"/api/reports/{rep_data['id']}/ask",
            headers=p_headers,
            json={"question": "What is my hemoglobin level?"},
        )
        assert qa.status_code == 200
        assert qa.json()["grounded_only_in_report"] is True

        # 12. Upload critical sample report -> triggers critical doctor flag
        crit = await client.post(
            "/api/reports/use-sample",
            headers=p_headers,
            json={"variant": "critical"},
        )
        assert crit.status_code == 200
        assert crit.json()["has_critical_values"] is True

        ack = await client.post(
            f"/api/doctor/reports/{crit.json()['id']}/acknowledge",
            headers=d_headers,
        )
        assert ack.status_code == 200

        # 13. Follow-up escalation ladder Steps 1 -> 2 -> 3 -> 4
        fu_create = await client.post(
            "/api/followups",
            headers=p_headers,
            json={"task_type": "medicine_taken", "prompt_text": "Did you take your evening iron tablet?"},
        )
        assert fu_create.status_code == 200
        task_id = fu_create.json()["task"]["id"]
        for expected_step in [2, 3, 4]:
            esc = await client.post(f"/api/followups/{task_id}/escalate-next", headers=p_headers)
            assert esc.status_code == 200
            assert esc.json()["event"]["step"] == expected_step

        # 14. Post-visit notes -> multilingual voice recap saved to patient thread & timeline
        pv = await client.post(
            "/api/doctor/appointments/{}/post-visit-note".format(appt_id),
            headers=d_headers,
            json={"notes": "Hemoglobin is 10.2. Start iron-rich diet and repeat CBC in 4 weeks."},
        )
        assert pv.status_code == 200
        assert pv.json()["voice_recap"]["spoken_recap"]

        # 15. Doctor Drop-Off Funnel Nudge
        stalled = dash_data["funnel"]["stalled_patients"]
        assert len(stalled) >= 1
        nudge = await client.post(
            "/api/doctor/funnel/nudge",
            headers=d_headers,
            json={
                "patient_id": stalled[0]["patient_id"],
                "action": "nudge",
                "reason": stalled[0]["dropoff_reason"],
            },
        )
        assert nudge.status_code == 200

        # 16. Verify uploaded encrypted file on disk is NOT plain PDF bytes, and decrypts back to %PDF
        enc_files = list(Path("encrypted_uploads").glob("*.enc"))
        assert len(enc_files) >= 1
        raw_disk = enc_files[0].read_bytes()
        assert not raw_disk.startswith(b"%PDF")
        assert decrypt_bytes(raw_disk).startswith(b"%PDF")


def test_full_patient_and_doctor_journey(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")
    monkeypatch.setattr(settings, "wispr_api_key", "")
    asyncio.run(_run_full_journey())
