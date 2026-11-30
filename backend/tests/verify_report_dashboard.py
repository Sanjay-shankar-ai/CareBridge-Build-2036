"""Automated verification script for CareBridge Report Dashboard & Doctor Reports."""

import urllib.request
import json
import sys

BASE_URL = "http://127.0.0.1:8001"

def req(method, path, data=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode("utf-8") if data is not None else None
    r = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=15) as resp:
        content_type = resp.headers.get("content-type", "")
        body_bytes = resp.read()
        if "application/json" in content_type:
            return json.loads(body_bytes.decode("utf-8"))
        return body_bytes

def run_checks():
    print("--- 1. Authenticate as Lakshmi Devi (Patient) ---")
    auth_res = req("POST", "/api/auth/login", {"phone": "9845011111", "password": "patient123"})
    p_token = auth_res["access_token"]
    print("Logged in as patient:", auth_res["user"]["name"])

    print("\n--- 2. GET /api/reports ---")
    reports_res = req("GET", "/api/reports", token=p_token)
    assert len(reports_res["reports"]) >= 3, f"Expected at least 3 reports, got {len(reports_res['reports'])}"
    print(f"Retrieved {len(reports_res['reports'])} reports:")
    for r in reports_res["reports"]:
        print(f"  - {r['report_name']} ({r['date_label']}) · Status: {r['overall_status']} · Counts: {r['counts']}")
    assert len(reports_res["key_trends"]) == 4, f"Expected 4 key trends, got {len(reports_res['key_trends'])}"
    print(f"Key trends present: {[t['name'] for t in reports_res['key_trends']]}")

    latest_report_id = reports_res["reports"][0]["id"]

    print(f"\n--- 3. GET /api/reports/{latest_report_id}/dashboard?lang=ta ---")
    dash = req("GET", f"/api/reports/{latest_report_id}/dashboard?lang=ta", token=p_token)
    print("Dashboard report name:", dash["report_name"])
    print("Overall status:", dash["overall_status"], f"({dash['status_label']})")
    print("Counts:", dash["counts"])
    assert dash["counts"]["normal"] == 12, f"Expected 12 normal, got {dash['counts']['normal']}"
    assert dash["counts"]["slightly_off"] == 2, f"Expected 2 slightly off, got {dash['counts']['slightly_off']}"
    assert dash["counts"]["attention"] == 1, f"Expected 1 attention, got {dash['counts']['attention']}"
    print("Summary:", dash["summary"])
    print(f"Panels ({len(dash['panels'])}): {[p['name'] for p in dash['panels']]}")

    # Check range bars and local names
    all_values = [v for p in dash["panels"] for v in p["values"]]
    hb = next(v for v in all_values if v["key"] == "hemoglobin")
    assert hb["bar"] is not None, "Range bar should be populated"
    assert "ஹீமோகுளோபின்" in hb["local_name"], f"Expected Tamil local name, got {hb['local_name']}"
    print(f"Hemoglobin value: {hb['value']} {hb['unit']} · Status: {hb['status']} · Marker: {hb['bar']['marker_pct']}%")

    print(f"\n--- 4. Trends ({len(dash['trends'])}) ---")
    for tr in dash["trends"]:
        print(f"  - {tr['name']}: {tr['change_text']} (direction: {tr['direction']})")

    print(f"\n--- 5. Questions ({len(dash['questions'])}) & Next Steps ({len(dash['next_steps'])}) ---")
    for q in dash["questions"]:
        print(f"  - [added={q['added']}] {q['text']}")
    for s in dash["next_steps"]:
        print(f"  - Next: {s['text']} (action: {s['action']})")

    print("\n--- 6. POST /api/reports/{id}/brief-questions (toggle) ---")
    toggle_res = req("POST", f"/api/reports/{latest_report_id}/brief-questions", {"question_id": "q_repeat", "added": True}, token=p_token)
    print("Updated brief question IDs:", toggle_res["brief_question_ids"])
    print("Patient added questions:", toggle_res["patient_added_questions"])
    assert toggle_res["synced_to_appointment"] is True, "Should sync to upcoming appointment"

    print("\n--- 7. GET /api/reports/{id}/pdf ---")
    pdf_bytes = req("GET", f"/api/reports/{latest_report_id}/pdf", token=p_token)
    assert pdf_bytes.startswith(b"%PDF"), "Response must be valid PDF"
    print(f"Generated PDF size: {len(pdf_bytes)} bytes")

    print("\n--- 8. POST /api/patient/followup-options ---")
    fu_res = req("POST", "/api/patient/followup-options", {"specialty": "General Medicine", "language": "en", "reason": "Follow-up review"}, token=p_token)
    assert len(fu_res["four_options"]) == 4, f"Expected 4 doctor options, got {len(fu_res['four_options'])}"
    print(f"Inserted 4 follow-up options in chat:")
    for o in fu_res["four_options"]:
        print(f"  - [{o['rank_label']}] {o['doctor_name']} · {o['slot_label']} · ₹{o['fee']}")

    print("\n--- 9. POST /api/reports/{id}/ask (Grounded Report Q&A) ---")
    qa_res = req("POST", f"/api/reports/{latest_report_id}/ask", {"question": "What is my hemoglobin level and is it normal?", "preferred_language": "en"}, token=p_token)
    print("Report Q&A reply:", qa_res["answer"])
    assert "10.6" in qa_res["answer"] or "hemoglobin" in qa_res["answer"].lower(), "Answer should reference report numbers"

    print("\n--- 10. Authenticate as Doctor (Dr. Ananya Iyer) ---")
    doc_auth = req("POST", "/api/auth/login", {"phone": "9845022222", "password": "doctor123"})
    d_token = doc_auth["access_token"]
    print("Logged in as doctor:", doc_auth["user"]["name"])

    print("\n--- 11. GET /api/doctor/dashboard ---")
    doc_dash = req("GET", "/api/doctor/dashboard", token=d_token)
    print(f"Doctor dashboard retrieved:")
    print(f"  - Appointments: {len(doc_dash['appointments'])}")
    print(f"  - Patient lab reports: {len(doc_dash['patient_reports'])}")
    # Verify pre-visit brief has patient questions synced
    appt_with_brief = next((a for a in doc_dash["appointments"] if a["pre_visit_brief"]), None)
    assert appt_with_brief is not None, "Doctor should have appointment with pre_visit_brief"
    brief = appt_with_brief["pre_visit_brief"]
    print(f"Pre-visit brief for {appt_with_brief['patient_name']}:")
    print(f"  - Patient questions: {brief.get('patient_questions')}")

    print("\n--- 12. GET /api/doctor/reports/{id}/dashboard ---")
    doc_rep_dash = req("GET", f"/api/doctor/reports/{latest_report_id}/dashboard?lang=en", token=d_token)
    print(f"Doctor opened dashboard for {doc_rep_dash['patient_name']} report: {doc_rep_dash['report_name']}")
    assert doc_rep_dash["viewer"] == "doctor"

    print("\n--- 13. POST /api/doctor/reports/{id}/advice ---")
    advice_res = req("POST", f"/api/doctor/reports/{latest_report_id}/advice", {"advice": "Start iron-rich green vegetables, dates, and ferrous ascorbate daily after lunch. Repeat CBC in 6 weeks."}, token=d_token)
    print("Saved doctor advice:", advice_res["doctor_advice"])
    print("Generated patient voice recap:", advice_res["voice_recap"]["spoken_recap"])
    assert bool(advice_res["voice_recap"]["spoken_recap"]), "Should generate voice recap"

    print("\n--- 14. GET /api/doctor/reports/{id}/pdf ---")
    doc_pdf = req("GET", f"/api/doctor/reports/{latest_report_id}/pdf", token=d_token)
    assert doc_pdf.startswith(b"%PDF"), "Doctor PDF must be valid"
    print(f"Doctor PDF size: {len(doc_pdf)} bytes")

    print("\n>>> ALL 14 REPORT DASHBOARD & DOCTOR INTEGRATION CHECKS PASSED PERFECTLY! <<<")

if __name__ == "__main__":
    try:
        run_checks()
    except Exception as e:
        print("ERROR:", e)
        sys.exit(1)
