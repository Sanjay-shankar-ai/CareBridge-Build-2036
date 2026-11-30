from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import require_patient
from ..models import (
    Appointment,
    ConversationTurn,
    DoctorProfile,
    DoctorSlot,
    EscalationEvent,
    FollowUpTask,
    HumanHandoff,
    Journey,
    Lab,
    LabBooking,
    LabReport,
    PatientProfile,
    PendingConfirmation,
    SymptomIntake,
    TestOrder,
    User,
)
from ..security import decrypt_json, decrypt_str, encrypt_json, encrypt_str
from ..services.gemini_llm import (
    analyze_symptoms,
    detect_language_heuristic,
    generate_pre_visit_brief,
)
from ..services.matching import (
    build_four_options,
    format_slot_localized,
    parse_spoken_confirmation,
)
from ..services import report_insights
from ..services.notifications import serialize_task

router = APIRouter(prefix="/api/patient", tags=["patient"])


class SymptomIntakeRequest(BaseModel):
    transcript: str = Field(min_length=2, max_length=2000)
    preferred_language: str | None = None
    acted_by_caregiver: bool = False


class CreateConfirmationRequest(BaseModel):
    action_type: str  # book_appointment | book_lab | share_report | caregiver_access | confirm_medicine
    payload: dict[str, Any]
    language: str | None = None
    acted_by_caregiver: bool = False


class ResolveConfirmationRequest(BaseModel):
    spoken_text: str | None = None
    decision: str | None = None  # yes | no
    language: str | None = None


class HumanHandoffRequest(BaseModel):
    reason: str = "Patient requested to speak with a clinic coordinator"


class CaregiverEmergencyRequest(BaseModel):
    intake_id: str | None = None


class FollowUpOptionsRequest(BaseModel):
    specialty: str = "General Medicine"
    language: str | None = None
    reason: str | None = None


def _get_or_create_journey(db: Session, patient: User) -> Journey:
    journey = db.scalar(
        select(Journey)
        .where(Journey.patient_id == patient.id)
        .order_by(Journey.created_at.desc())
    )
    if not journey:
        journey = Journey(patient_id=patient.id, stage="intake", detected_language=patient.preferred_language)
        db.add(journey)
        db.flush()
    return journey


def _localized_confirmation_question(action: str, payload: dict[str, Any], lang: str) -> str:
    lang = lang if lang in {"en", "hi", "ta", "te"} else "en"

    if action == "book_appointment":
        doc_name = payload.get("doctor_name", "your doctor")
        slot_label = payload.get("slot_label", "the chosen time")
        fee = payload.get("fee", 500)
        rank_label = payload.get("rank_label_local") or payload.get("rank_label", "selected")
        if lang == "hi":
            return f"आपने {rank_label} चुना है: {doc_name}, {slot_label}, फीस ₹{fee}। क्या मैं यह अपॉइंटमेंट पक्का कर दूँ?"
        if lang == "ta":
            return f"நீங்கள் {rank_label} தேர்ந்தெடுத்துள்ளீர்கள்: {doc_name}, {slot_label}, கட்டணம் ₹{fee}. இதை உறுதி செய்து பதிவு செய்யட்டுமா?"
        if lang == "te":
            return f"మీరు {rank_label} ఎంచుకున్నారు: {doc_name}, {slot_label}, ఫీజు ₹{fee}. ఈ అపాయింట్‌మెంట్ నిర్ధారించి బుక్ చేయాలా?"
        return f"You chose {rank_label}: {doc_name} on {slot_label}, fee ₹{fee}. Should I confirm and book this?"

    if action == "book_lab":
        lab_name = payload.get("lab_name", "the selected lab")
        test_name = payload.get("test_name", "your lab test")
        slot_label = payload.get("slot_label", "the chosen slot")
        price = payload.get("price", 400)
        if lang == "hi":
            return f"आपने {lab_name} में {test_name} जाँच ({slot_label}, ₹{price}) चुनी है। क्या मैं यह लैब स्लॉट बुक कर दूँ?"
        if lang == "ta":
            return f"{lab_name} லேபில் {test_name} பரிசோதனை ({slot_label}, ₹{price}) தேர்ந்தெடுத்துள்ளீர்கள். இதை உறுதி செய்து பதிவு செய்யட்டுமா?"
        if lang == "te":
            return f"{lab_name} లో {test_name} పరీక్ష ({slot_label}, ₹{price}) ఎంచుకున్నారు. దీన్ని బుక్ చేసి రిమైండర్ పెట్టాలా?"
        return f"You selected {lab_name} for {test_name} at {slot_label}, ₹{price}. Should I confirm and book this lab slot?"

    if action == "share_report":
        if lang == "hi":
            return "क्या मैं आपकी एन्क्रिप्टेड लैब रिपोर्ट आपके डॉक्टर के डैशबोर्ड पर साझा कर दूँ?"
        if lang == "ta":
            return "உங்கள் பாதுகாக்கப்பட்ட லேப் அறிக்கையை உங்கள் மருத்துவருடன் பகிரட்டுமா?"
        if lang == "te":
            return "మీ ఎన్‌క్రిప్ట్ చేసిన ల్యాబ్ రిపోర్ట్‌ను మీ డాక్టర్‌తో షేర్ చేయాలా?"
        return "Should I share this encrypted lab report with your doctor?"

    if action == "caregiver_access":
        enabled = payload.get("caregiver_consent_granted", True)
        if lang == "hi":
            return (
                "क्या आप अपने परिवार के केयरगिवर को रिमाइंडर और मदद की अनुमति देना चाहती हैं?"
                if enabled
                else "क्या मैं परिवार के केयरगिवर की अनुमति बंद कर दूँ?"
            )
        if lang == "ta":
            return (
                "உங்கள் குடும்ப பராமரிப்பாளருக்கு நினைவூட்டல் மற்றும் உதவி அனுமதி வழங்கட்டுமா?"
                if enabled
                else "குடும்ப பராமரிப்பாளர் அணுகலை நிறுத்தட்டுமா?"
            )
        if lang == "te":
            return (
                "మీ కుటుంబ సంరక్షకుడికి రిమైండర్లు మరియు సహాయం చేసే అనుమతి ఇవ్వాలా?"
                if enabled
                else "కుటుంబ సంరక్షకుడి అనుమతిని నిలిపివేయాలా?"
            )
        return (
            "Should I allow your family caregiver to receive reminders and help act on your behalf?"
            if enabled
            else "Should I pause family caregiver access for your account?"
        )

    if action == "confirm_medicine":
        prompt_text = payload.get("prompt_text", "your medicine")
        if lang == "hi":
            return f"दवाई की जाँच: {prompt_text} क्या मैं इसे 'ले ली गई' के रूप में दर्ज कर दूँ?"
        if lang == "ta":
            return f"மருந்து நினைவூட்டல்: {prompt_text} இதை எடுத்துக்கொண்டதாக பதிவு செய்யட்டுமா?"
        if lang == "te":
            return f"మందు రిమైండర్: {prompt_text} దీన్ని తీసుకున్నట్లు నమోదు చేయాలా?"
        return f"Medicine check-in: {prompt_text} Should I mark this as taken?"

    raise HTTPException(status_code=400, detail="Unsupported confirmation action_type")


def _localized_resolution_reply(kind: str, lang: str, **kw: Any) -> str:
    lang = lang if lang in {"en", "hi", "ta", "te"} else "en"
    if kind == "unclear":
        return {
            "hi": "मुझे स्पष्ट हाँ या नहीं सुनाई नहीं दिया। कृपया हाँ या नहीं कहें।",
            "ta": "தெளிவான ஆமா அல்லது இல்லை கேட்கவில்லை. தயவுசெய்து ஆமா அல்லது இல்லை என்று சொல்லுங்கள்.",
            "te": "స్పష్టమైన అవును లేదా కాదు వినిపించలేదు. దయచేసి అవును లేదా కాదు అని చెప్పండి.",
            "en": "I didn't catch a clear yes or no. Please say yes to confirm or no to cancel.",
        }[lang]
    if kind == "cancelled":
        return {
            "hi": "ठीक है, मैंने इसे रद्द कर दिया है। कोई बदलाव नहीं किया गया।",
            "ta": "சரி, இதை ரத்து செய்துவிட்டேன். எதுவும் பதிவு செய்யப்படவில்லை.",
            "te": "సరే, దాన్ని రద్దు చేశాను. ఏమీ బుక్ చేయలేదు.",
            "en": "Okay, I cancelled that. Nothing was booked or changed.",
        }[lang]
    if kind == "booked_appointment":
        doc = kw.get("doctor_name", "your doctor")
        when = kw.get("slot_label", "")
        if lang == "hi":
            return f"बुक हो गया! {doc} के साथ आपका समय {when} पक्का हो गया है। मैंने डॉक्टर के लिए एक पन्ने का ब्रीफ़ भी भेज दिया है।"
        if lang == "ta":
            return f"பதிவு முடிந்தது! {doc} உடன் {when} நேரம் உறுதி செய்யப்பட்டது. உங்கள் அறிகுறி சுருக்கத்தையும் மருத்துவருக்கு அனுப்பிவிட்டேன்."
        if lang == "te":
            return f"బుక్ అయింది! {doc} గారితో {when} అపాయింట్‌మెంట్ నిర్ధారించబడింది. మీ వివరాల బ్రీఫ్‌ను డాక్టర్‌కు పంపాను."
        return f"Booked! Your appointment with {doc} for {when} is confirmed, and I sent your one-page brief to the doctor."
    if kind == "booked_lab":
        lab = kw.get("lab_name", "the lab")
        test = kw.get("test_name", "your test")
        when = kw.get("slot_label", "")
        prep = kw.get("prep", "")
        if lang == "hi":
            return f"लैब बुक हो गई! {lab} में {test} ({when}) पक्का हो गया है। तैयारी याद रखें: {prep}"
        if lang == "ta":
            return f"லேப் பதிவு முடிந்தது! {lab} இல் {test} ({when}) உறுதி செய்யப்பட்டது. தயாரிப்பு: {prep}"
        if lang == "te":
            return f"ల్యాబ్ బుక్ అయింది! {lab} లో {test} ({when}) నిర్ధారించబడింది. సిద్ధత: {prep}"
        return f"Booked! {test} at {lab} ({when}) is confirmed. Prep reminder: {prep}"
    if kind == "confirmed_medicine":
        return {
            "hi": "बढ़िया! मैंने आपकी आज की दवाई दर्ज कर ली है।",
            "ta": "நன்று! இன்றைய மருந்து எடுத்துக்கொண்டதாக பதிவு செய்துவிட்டேன்.",
            "te": "చాలా మంచిది! ఈరోజు మందు తీసుకున్నట్లు నమోదు చేశాను.",
            "en": "Great! I marked your medicine as taken today.",
        }[lang]
    if kind == "caregiver_on":
        return {
            "hi": "परिवार के केयरगिवर की अनुमति अब चालू है।",
            "ta": "குடும்ப பராமரிப்பாளர் அணுகல் இப்போது செயல்படுத்தப்பட்டது.",
            "te": "కుటుంబ సంరక్షకుడి అనుమతి ఇప్పుడు అమలులో ఉంది.",
            "en": "Family caregiver access is now active with your consent.",
        }[lang]
    if kind == "caregiver_off":
        return {
            "hi": "परिवार के केयरगिवर की अनुमति बंद कर दी गई है।",
            "ta": "குடும்ப பராமரிப்பாளர் அணுகல் நிறுத்தப்பட்டது.",
            "te": "కుటుంబ సంరక్షకుడి అనుమతి నిలిపివేయబడింది.",
            "en": "Family caregiver access has been turned off.",
        }[lang]
    return {
        "hi": "हो गया! आपकी रिपोर्ट डॉक्टर के साथ साझा कर दी गई है।",
        "ta": "முடிந்தது! உங்கள் லேப் அறிக்கை மருத்துவருடன் பகிரப்பட்டது.",
        "te": "పూర్తయింది! మీ రిపోర్ట్ డాక్టర్‌తో షేర్ చేయబడింది.",
        "en": "Done! Your encrypted lab report has been shared with your doctor.",
    }[lang]


def _update_confirmation_turn_status(db: Session, journey_id: str, confirmation_id: str, new_status: str) -> None:
    turns = db.scalars(
        select(ConversationTurn)
        .where(ConversationTurn.journey_id == journey_id, ConversationTurn.speaker == "assistant")
        .order_by(ConversationTurn.created_at.desc())
    ).all()
    for t in turns[:15]:
        payload = decrypt_json(t.structured_payload_enc, default=None)
        if isinstance(payload, dict) and payload.get("confirmation_id") == confirmation_id:
            payload["status"] = new_status
            t.structured_payload_enc = encrypt_json(payload)
            break


@router.get("/journey")
def get_patient_journey(patient: User = Depends(require_patient), db: Session = Depends(get_db)):
    journey = _get_or_create_journey(db, patient)
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient.id))

    intakes = db.scalars(
        select(SymptomIntake)
        .where(SymptomIntake.patient_id == patient.id)
        .order_by(SymptomIntake.created_at.desc())
    ).all()
    latest_intake = intakes[0] if intakes else None
    latest_summary = decrypt_json(latest_intake.structured_summary_enc, default=None) if latest_intake else None
    specialty = latest_intake.recommended_specialty if latest_intake else "General Medicine"

    four_options = build_four_options(db, patient, specialty, journey.detected_language)

    appts = db.scalars(
        select(Appointment)
        .where(Appointment.patient_id == patient.id)
        .order_by(Appointment.created_at.desc())
    ).all()
    serialized_appts = []
    for a in appts:
        doc_prof = db.get(DoctorProfile, a.doctor_id)
        doc_user = db.get(User, doc_prof.user_id) if doc_prof else None
        slot = db.get(DoctorSlot, a.slot_id)
        slot_display = format_slot_localized(slot.start_time, journey.detected_language)[0] if slot else ""
        serialized_appts.append(
            {
                "id": a.id,
                "doctor_id": a.doctor_id,
                "doctor_name": doc_user.name if doc_user else "Clinic Physician",
                "specialty": doc_prof.specialty if doc_prof else "General Medicine",
                "clinic_name": doc_prof.clinic_name if doc_prof else "",
                "clinic_location": doc_prof.clinic_location if doc_prof else "",
                "slot_time": slot.start_time.isoformat() if slot else None,
                "slot_label": slot_display,
                "option_rank_label": a.option_rank_label,
                "fee": a.fee,
                "status": a.status,
                "pre_visit_brief": decrypt_json(a.pre_visit_brief_enc, default=None),
                "post_visit_notes": decrypt_str(a.post_visit_notes_enc),
                "voice_recap": decrypt_json(a.voice_recap_enc, default=None),
                "acted_by_caregiver": a.acted_by_caregiver,
                "created_at": a.created_at.isoformat(),
            }
        )

    orders = db.scalars(
        select(TestOrder)
        .where(TestOrder.patient_id == patient.id)
        .order_by(TestOrder.created_at.desc())
    ).all()
    serialized_orders = []
    for o in orders:
        doc_prof = db.get(DoctorProfile, o.doctor_id)
        doc_user = db.get(User, doc_prof.user_id) if doc_prof else None
        booking = db.scalar(select(LabBooking).where(LabBooking.test_order_id == o.id))
        lab = db.get(Lab, booking.lab_id) if booking else None
        serialized_orders.append(
            {
                "id": o.id,
                "test_name": o.test_name,
                "urgency": o.urgency,
                "prep_instructions": o.prep_instructions,
                "plain_explanation": decrypt_json(o.plain_explanation_enc, default={}),
                "status": o.status,
                "ordered_by": doc_user.name if doc_user else "Your doctor",
                "created_at": o.created_at.isoformat(),
                "lab_booking": {
                    "id": booking.id,
                    "lab_name": lab.name if lab else "",
                    "lab_location": lab.location if lab else "",
                    "slot_label": booking.slot_label,
                    "price": booking.price,
                    "prep_reminder": booking.prep_reminder,
                    "acted_by_caregiver": booking.acted_by_caregiver,
                }
                if booking
                else None,
            }
        )

    reports = db.scalars(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.created_at.desc())
    ).all()
    serialized_reports = []
    for r in reports:
        card_meta = report_insights.report_list_card(db, r)
        serialized_reports.append(
            {
                **card_meta,
                "extracted": decrypt_json(r.extracted_values_enc, default={}),
                "voice_explanation": decrypt_str(r.voice_explanation_enc) or "",
                "questions_for_doctor": decrypt_json(r.questions_for_doctor_enc, default=[]),
                "critical_acknowledged_by_doctor": r.critical_acknowledged_by_doctor,
                "shared_with_doctor": r.shared_with_doctor,
                "uploaded_by_caregiver": r.uploaded_by_caregiver,
                "created_at": r.created_at.isoformat(),
            }
        )
    patient_key_trends = report_insights.key_trends(db, patient.id)

    tasks = db.scalars(
        select(FollowUpTask)
        .where(FollowUpTask.patient_id == patient.id)
        .order_by(FollowUpTask.created_at.desc())
    ).all()

    pending_confirms = db.scalars(
        select(PendingConfirmation)
        .where(PendingConfirmation.patient_id == patient.id, PendingConfirmation.status == "pending")
        .order_by(PendingConfirmation.created_at.desc())
    ).all()

    turns = db.scalars(
        select(ConversationTurn)
        .where(ConversationTurn.journey_id == journey.id)
        .order_by(ConversationTurn.created_at.asc())
    ).all()

    labs = db.scalars(select(Lab).order_by(Lab.distance_km.asc())).all()

    db.commit()
    return {
        "journey": {
            "id": journey.id,
            "stage": journey.stage,
            "detected_language": journey.detected_language,
            "has_red_flag": journey.has_red_flag,
        },
        "profile": {
            "name": patient.name,
            "phone": patient.phone,
            "preferred_language": patient.preferred_language,
            "age": profile.age if profile else None,
            "area_name": profile.area_name if profile else "",
            "caregiver_name": profile.caregiver_name if profile else None,
            "caregiver_phone": profile.caregiver_phone if profile else None,
            "caregiver_consent_granted": profile.caregiver_consent_granted if profile else False,
            "medical_history": decrypt_str(profile.medical_history_enc) if profile else "",
            "medications": decrypt_str(profile.medications_enc) if profile else "",
        },
        "latest_intake": {
            "id": latest_intake.id,
            "summary": latest_summary,
            "recommended_specialty": latest_intake.recommended_specialty,
            "red_flags": latest_intake.red_flags,
            "emergency_escalated": latest_intake.emergency_escalated,
            "caregiver_notified": latest_intake.caregiver_notified,
            "created_at": latest_intake.created_at.isoformat(),
        }
        if latest_intake
        else None,
        "intakes_history": [
            {
                "id": it.id,
                "summary": decrypt_json(it.structured_summary_enc, default={}),
                "recommended_specialty": it.recommended_specialty,
                "red_flags": it.red_flags,
                "created_at": it.created_at.isoformat(),
            }
            for it in intakes[:10]
        ],
        "four_options": four_options,
        "appointments": serialized_appts,
        "test_orders": serialized_orders,
        "labs": [
            {
                "id": l.id,
                "name": l.name,
                "location": l.location,
                "distance_km": l.distance_km,
                "home_collection": l.home_collection,
                "prices": l.prices_json,
                "available_slots": l.available_slots_json,
            }
            for l in labs
        ],
        "reports": serialized_reports,
        "key_trends": patient_key_trends,
        "followups": [serialize_task(db, t) for t in tasks],
        "pending_confirmations": [
            {
                "id": c.id,
                "action_type": c.action_type,
                "summary_text": c.summary_text,
                "payload": c.payload_json,
                "acted_by_caregiver": c.acted_by_caregiver,
            }
            for c in pending_confirms
        ],
        "transcript": [
            {
                "id": t.id,
                "speaker": t.speaker,
                "acted_by_caregiver": t.acted_by_caregiver,
                "detected_language": t.detected_language,
                "content": decrypt_str(t.content_enc) or "",
                "card": decrypt_json(t.structured_payload_enc, default=None),
                "created_at": t.created_at.isoformat(),
            }
            for t in turns[-60:]
        ],
        "safety": {
            "emergency_number": settings.emergency_number,
            "clinic_helpline": settings.clinic_helpline,
        },
    }


@router.post("/symptoms")
def submit_symptom_intake(
    body: SymptomIntakeRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    journey = _get_or_create_journey(db, patient)
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient.id))
    history_text = decrypt_str(profile.medical_history_enc) if profile else ""

    # Detect language strictly from THIS patient utterance (preferred_language is fallback only)
    fallback_lang = body.preferred_language if body.preferred_language in {"en", "hi", "ta", "te"} else "en"
    analysis = analyze_symptoms(
        transcript=body.transcript.strip(),
        preferred_language=fallback_lang,
        history_text=history_text or "",
    )

    lang = analysis.get("detected_language")
    if lang not in {"en", "hi", "ta", "te"}:
        lang = detect_language_heuristic(body.transcript.strip(), fallback_lang)

    is_emergency = bool(analysis.get("is_emergency") or analysis.get("red_flags"))

    intake = SymptomIntake(
        journey_id=journey.id,
        patient_id=patient.id,
        structured_summary_enc=encrypt_json(analysis) or "",
        recommended_specialty=analysis.get("recommended_specialty", "General Medicine"),
        red_flags=analysis.get("red_flags", []),
        emergency_escalated=is_emergency,
    )
    db.add(intake)

    journey.detected_language = lang
    journey.has_red_flag = journey.has_red_flag or is_emergency
    journey.last_activity_at = datetime.now(timezone.utc)

    four_options = build_four_options(db, patient, intake.recommended_specialty, lang)
    emergency_advice = (
        {
            "emergency_number": settings.emergency_number,
            "clinic_helpline": settings.clinic_helpline,
            "red_flags": analysis.get("red_flags", []),
            "steps": [
                "Sit or lie down calmly and avoid exertion.",
                f"Call emergency services ({settings.emergency_number} / 108) or go to the nearest emergency hospital immediately.",
                "Alert your family caregiver so someone is with you.",
            ],
            "caregiver_phone": profile.caregiver_phone if profile else None,
            "caregiver_name": profile.caregiver_name if profile else None,
        }
        if is_emergency
        else None
    )

    rich_card = {
        "type": "symptom_and_options",
        "intake_id": intake.id,
        "summary": analysis,
        "recommended_specialty": intake.recommended_specialty,
        "is_emergency": is_emergency,
        "emergency_advice": emergency_advice,
        "four_options": four_options,
        "fewer_than_four_note": (
            f"Only {len(four_options)} distinct clinic options are currently open."
            if 0 < len(four_options) < 4
            else None
        ),
    }

    p_turn = ConversationTurn(
        journey_id=journey.id,
        speaker="caregiver" if body.acted_by_caregiver else "patient",
        acted_by_caregiver=body.acted_by_caregiver,
        detected_language=lang,
        content_enc=encrypt_str(body.transcript.strip()) or "",
    )
    a_turn = ConversationTurn(
        journey_id=journey.id,
        speaker="assistant",
        acted_by_caregiver=False,
        detected_language=lang,
        content_enc=encrypt_str(analysis.get("spoken_reply", "")) or "",
        structured_payload_enc=encrypt_json(rich_card),
    )
    db.add(p_turn)
    db.add(a_turn)
    db.commit()
    db.refresh(intake)
    db.refresh(a_turn)

    return {
        "intake_id": intake.id,
        "assistant_turn_id": a_turn.id,
        "detected_language": lang,
        "summary": analysis,
        "is_emergency": is_emergency,
        "emergency_advice": emergency_advice,
        "four_options": four_options,
        "card": rich_card,
    }


@router.post("/emergency/notify-caregiver")
def notify_caregiver_emergency(
    body: CaregiverEmergencyRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient.id))
    if body.intake_id:
        intake = db.get(SymptomIntake, body.intake_id)
        if intake and intake.patient_id == patient.id:
            intake.caregiver_notified = True
            db.commit()
    return {
        "notified": True,
        "caregiver_name": profile.caregiver_name if profile else "Family Caregiver",
        "caregiver_phone": profile.caregiver_phone if profile else "Not configured",
        "message": "Urgent caregiver alert dispatched (stubbed SMS/WhatsApp + in-app alert).",
    }


@router.get("/options")
def get_four_doctor_options(
    specialty: str = "General Medicine",
    language: str | None = None,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    journey = _get_or_create_journey(db, patient)
    lang = language if language in {"en", "hi", "ta", "te"} else journey.detected_language
    return {
        "specialty": specialty,
        "language": lang,
        "options": build_four_options(db, patient, specialty, lang),
    }


@router.post("/followup-options")
def post_followup_options_in_chat(
    body: FollowUpOptionsRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Insert 4 clinic-hours follow-up options directly into the patient's single chat thread."""
    journey = _get_or_create_journey(db, patient)
    lang = body.language if body.language in {"en", "hi", "ta", "te"} else journey.detected_language or patient.preferred_language or "en"
    four_options = build_four_options(db, patient, body.specialty, lang)
    intro_map = {
        "hi": "आपकी रिपोर्ट की समीक्षा के लिए यहाँ चार अपॉइंटमेंट विकल्प हैं। कोई विकल्प चुनें या नंबर बोलें।",
        "ta": "உங்கள் அறிக்கையை மருத்துவருடன் பார்க்க நான்கு நேர விருப்பங்கள் இங்கே உள்ளன. ஒன்றைத் தேர்ந்தெடுக்கவும் அல்லது எண்ணைச் சொல்லவும்.",
        "te": "మీ రిపోర్ట్ గురించి డాక్టర్‌తో మాట్లాడటానికి నాలుగు అపాయింట్‌మెంట్ ఎంపికలు ఇక్కడ ఉన్నాయి. ఒకదాన్ని ఎంచుకోండి లేదా నంబర్ చెప్పండి.",
        "en": "Here are four follow-up appointment options to review your report with a doctor. Say the option number or tap Choose.",
    }
    spoken_reply = intro_map.get(lang, intro_map["en"])
    card = {
        "type": "doctor_options",
        "specialty": body.specialty,
        "reason": body.reason or "Follow-up lab report review",
        "four_options": four_options,
    }
    a_turn = ConversationTurn(
        journey_id=journey.id,
        speaker="assistant",
        acted_by_caregiver=False,
        detected_language=lang,
        content_enc=encrypt_str(spoken_reply) or "",
        structured_payload_enc=encrypt_json(card),
    )
    db.add(a_turn)
    journey.last_activity_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(a_turn)
    return {
        "turn_id": a_turn.id,
        "detected_language": lang,
        "spoken_reply": spoken_reply,
        "four_options": four_options,
        "card": card,
    }


@router.post("/confirmations")
def create_pending_confirmation(
    body: CreateConfirmationRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Trust Layer: posts an in-thread localized Yes/No confirmation message."""
    journey = _get_or_create_journey(db, patient)
    lang = body.language if body.language in {"en", "hi", "ta", "te"} else journey.detected_language
    action = body.action_type
    payload = dict(body.payload or {})
    payload["_language"] = lang

    summary = _localized_confirmation_question(action, payload, lang)

    stale = db.scalars(
        select(PendingConfirmation).where(
            PendingConfirmation.patient_id == patient.id,
            PendingConfirmation.status == "pending",
        )
    ).all()
    for s in stale:
        s.status = "rejected"
        _update_confirmation_turn_status(db, journey.id, s.id, "rejected")

    conf = PendingConfirmation(
        patient_id=patient.id,
        action_type=action,
        summary_text=summary,
        payload_json=payload,
        status="pending",
        acted_by_caregiver=body.acted_by_caregiver,
    )
    db.add(conf)
    db.flush()

    card = {
        "type": "confirmation",
        "confirmation_id": conf.id,
        "action_type": conf.action_type,
        "status": "pending",
        "payload": payload,
    }
    a_turn = ConversationTurn(
        journey_id=journey.id,
        speaker="assistant",
        acted_by_caregiver=False,
        detected_language=lang,
        content_enc=encrypt_str(summary) or "",
        structured_payload_enc=encrypt_json(card),
    )
    db.add(a_turn)
    db.commit()
    db.refresh(conf)
    db.refresh(a_turn)

    return {
        "confirmation_id": conf.id,
        "turn_id": a_turn.id,
        "action_type": conf.action_type,
        "detected_language": lang,
        "readback_text": conf.summary_text,
        "payload": conf.payload_json,
        "card": card,
    }


@router.post("/confirmations/{confirmation_id}/resolve")
def resolve_pending_confirmation(
    confirmation_id: str,
    body: ResolveConfirmationRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    conf = db.get(PendingConfirmation, confirmation_id)
    if not conf or conf.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Pending confirmation not found.")
    if conf.status != "pending":
        raise HTTPException(status_code=400, detail="This confirmation was already handled.")

    journey = _get_or_create_journey(db, patient)
    payload = conf.payload_json or {}
    lang = (
        body.language
        if body.language in {"en", "hi", "ta", "te"}
        else payload.get("_language") or journey.detected_language or "en"
    )
    if body.spoken_text:
        spoken_lang = detect_language_heuristic(body.spoken_text, lang)
        if spoken_lang in {"en", "hi", "ta", "te"}:
            lang = spoken_lang

    decision = body.decision
    if not decision and body.spoken_text:
        decision = parse_spoken_confirmation(body.spoken_text)

    if decision not in {"yes", "no"}:
        unclear_msg = _localized_resolution_reply("unclear", lang)
        return {
            "resolved": False,
            "status": "pending",
            "detected_language": lang,
            "spoken_reply": unclear_msg,
        }

    # Record patient's spoken or tapped reply bubble in the single thread
    patient_bubble_text = (
        body.spoken_text.strip()
        if body.spoken_text and body.spoken_text.strip()
        else (
            {"en": "Yes", "hi": "हाँ", "ta": "ஆமா", "te": "అవును"}[lang]
            if decision == "yes"
            else {"en": "No", "hi": "नहीं", "ta": "இல்லை", "te": "కాదు"}[lang]
        )
    )
    db.add(
        ConversationTurn(
            journey_id=journey.id,
            speaker="caregiver" if conf.acted_by_caregiver else "patient",
            acted_by_caregiver=conf.acted_by_caregiver,
            detected_language=lang,
            content_enc=encrypt_str(patient_bubble_text) or "",
        )
    )

    if decision == "no":
        conf.status = "rejected"
        _update_confirmation_turn_status(db, journey.id, conf.id, "rejected")
        cancel_msg = _localized_resolution_reply("cancelled", lang)
        db.add(
            ConversationTurn(
                journey_id=journey.id,
                speaker="assistant",
                acted_by_caregiver=False,
                detected_language=lang,
                content_enc=encrypt_str(cancel_msg) or "",
            )
        )
        db.commit()
        return {
            "resolved": True,
            "status": "rejected",
            "detected_language": lang,
            "patient_reply_text": patient_bubble_text,
            "spoken_reply": cancel_msg,
        }

    now = datetime.now(timezone.utc)
    result_data: dict[str, Any] = {}
    spoken_reply = ""
    result_card: dict[str, Any] | None = None

    if conf.action_type == "book_appointment":
        slot = db.get(DoctorSlot, payload.get("slot_id"))
        if not slot or slot.is_booked:
            conf.status = "rejected"
            _update_confirmation_turn_status(db, journey.id, conf.id, "rejected")
            db.commit()
            raise HTTPException(status_code=409, detail="That slot was just taken. Please pick another option.")
        doc_prof = db.get(DoctorProfile, slot.doctor_id)
        doc_user = db.get(User, doc_prof.user_id) if doc_prof else None
        profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient.id))
        latest_intake = db.scalar(
            select(SymptomIntake)
            .where(SymptomIntake.patient_id == patient.id)
            .order_by(SymptomIntake.created_at.desc())
        )
        intake_summary = decrypt_json(latest_intake.structured_summary_enc, default={}) if latest_intake else {}
        turns = db.scalars(
            select(ConversationTurn)
            .where(ConversationTurn.journey_id == journey.id, ConversationTurn.speaker != "assistant")
            .order_by(ConversationTurn.created_at.desc())
        ).all()
        recent_texts = [decrypt_str(t.content_enc) or "" for t in turns[:4]]

        brief = generate_pre_visit_brief(
            patient_name=patient.name,
            patient_age=profile.age if profile else None,
            language=lang,
            symptom_summary=intake_summary,
            medical_history=decrypt_str(profile.medical_history_enc) if profile else "",
            medications=decrypt_str(profile.medications_enc) if profile else "",
            recent_turns=recent_texts,
        )
        latest_report = db.scalar(
            select(LabReport)
            .where(LabReport.patient_id == patient.id)
            .order_by(LabReport.created_at.desc())
        )
        if latest_report and latest_report.brief_questions_json:
            ex = decrypt_json(latest_report.extracted_values_enc, default={}) or {}
            vals = report_insights.ensure_enriched(ex.get("values"))
            brief["patient_questions"] = report_insights.brief_question_texts(
                vals, list(latest_report.brief_questions_json)
            )

        slot.is_booked = True
        appt = Appointment(
            journey_id=journey.id,
            patient_id=patient.id,
            doctor_id=slot.doctor_id,
            slot_id=slot.id,
            option_rank_label=payload.get("rank_key", "best_fit"),
            fee=doc_prof.consultation_fee if doc_prof else 500,
            status="confirmed",
            pre_visit_brief_enc=encrypt_json(brief),
            confirmed_by_voice_at=now,
            acted_by_caregiver=conf.acted_by_caregiver,
        )
        db.add(appt)
        db.flush()

        journey.stage = "followup_booked" if journey.stage == "report_uploaded" else "booked"
        journey.detected_language = lang
        journey.last_activity_at = now

        slot_display = format_slot_localized(slot.start_time, lang)[0]
        doc_name = doc_user.name if doc_user else "your doctor"

        rem = FollowUpTask(
            journey_id=journey.id,
            patient_id=patient.id,
            task_type="appointment_reminder",
            prompt_text=f"Reminder: Your appointment with {doc_name} is on {slot_display}.",
            due_at=now + timedelta(hours=1),
            status="pending",
            current_step=1,
            next_escalation_at=now + timedelta(hours=4),
        )
        db.add(rem)
        db.flush()
        db.add(
            EscalationEvent(
                task_id=rem.id,
                patient_id=patient.id,
                step=1,
                channel="in_app_voice",
                status="delivered_in_app",
                provider_reference="APPT_REM_1",
            )
        )

        result_data = {"appointment_id": appt.id, "pre_visit_brief": brief}
        result_card = {
            "type": "booking_confirmed",
            "appointment_id": appt.id,
            "doctor_name": doc_name,
            "specialty": doc_prof.specialty if doc_prof else "",
            "clinic_name": doc_prof.clinic_name if doc_prof else "",
            "slot_label": slot_display,
            "fee": appt.fee,
        }
        spoken_reply = _localized_resolution_reply(
            "booked_appointment", lang, doctor_name=doc_name, slot_label=slot_display
        )

    elif conf.action_type == "book_lab":
        order = db.get(TestOrder, payload.get("test_order_id"))
        lab = db.get(Lab, payload.get("lab_id"))
        if not order or order.patient_id != patient.id or not lab:
            raise HTTPException(status_code=404, detail="Test order or lab not found.")
        price = lab.prices_json.get(order.test_name, lab.prices_json.get("default", 400))
        slot_label = payload.get("slot_label") or (lab.available_slots_json[0] if lab.available_slots_json else "Tomorrow 9:30 AM")

        booking = LabBooking(
            test_order_id=order.id,
            lab_id=lab.id,
            patient_id=patient.id,
            slot_label=slot_label,
            price=price,
            prep_reminder=order.prep_instructions,
            confirmed_by_voice_at=now,
            acted_by_caregiver=conf.acted_by_caregiver,
            status="booked",
        )
        db.add(booking)
        order.status = "lab_booked"
        journey.stage = "lab_booked"
        journey.last_activity_at = now

        prep_task = FollowUpTask(
            journey_id=journey.id,
            patient_id=patient.id,
            task_type="lab_prep",
            prompt_text=f"Lab prep for {order.test_name} at {lab.name} ({slot_label}): {order.prep_instructions}",
            due_at=now,
            status="pending",
            current_step=1,
            next_escalation_at=now + timedelta(hours=4),
        )
        upload_task = FollowUpTask(
            journey_id=journey.id,
            patient_id=patient.id,
            task_type="report_uploaded",
            prompt_text=f"Did you complete and upload your {order.test_name} report from {lab.name}?",
            due_at=now + timedelta(hours=12),
            status="pending",
            current_step=1,
            next_escalation_at=now + timedelta(hours=18),
        )
        db.add(prep_task)
        db.add(upload_task)
        db.flush()
        db.add(
            EscalationEvent(
                task_id=prep_task.id,
                patient_id=patient.id,
                step=1,
                channel="in_app_voice",
                status="delivered_in_app",
                provider_reference="LAB_PREP_1",
            )
        )

        result_data = {"lab_booking_id": booking.id, "lab_name": lab.name, "slot_label": slot_label, "price": price}
        result_card = {
            "type": "lab_booked",
            "lab_name": lab.name,
            "test_name": order.test_name,
            "slot_label": slot_label,
            "price": price,
            "prep_reminder": order.prep_instructions,
        }
        spoken_reply = _localized_resolution_reply(
            "booked_lab",
            lang,
            lab_name=lab.name,
            test_name=order.test_name,
            slot_label=slot_label,
            prep=order.prep_instructions,
        )

    elif conf.action_type == "share_report":
        report = db.get(LabReport, payload.get("report_id"))
        if report and report.patient_id == patient.id:
            report.shared_with_doctor = bool(payload.get("shared", True))
        spoken_reply = _localized_resolution_reply("shared_report", lang)

    elif conf.action_type == "caregiver_access":
        profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient.id))
        if profile:
            profile.caregiver_consent_granted = bool(payload.get("caregiver_consent_granted", True))
            spoken_reply = _localized_resolution_reply(
                "caregiver_on" if profile.caregiver_consent_granted else "caregiver_off", lang
            )

    elif conf.action_type == "confirm_medicine":
        task = db.get(FollowUpTask, payload.get("task_id"))
        if task and task.patient_id == patient.id:
            task.status = "completed"
            task.acted_by_caregiver = conf.acted_by_caregiver
        spoken_reply = _localized_resolution_reply("confirmed_medicine", lang)

    conf.status = "confirmed"
    _update_confirmation_turn_status(db, journey.id, conf.id, "confirmed")
    db.add(
        ConversationTurn(
            journey_id=journey.id,
            speaker="assistant",
            acted_by_caregiver=False,
            detected_language=lang,
            content_enc=encrypt_str(spoken_reply) or "",
            structured_payload_enc=encrypt_json(result_card) if result_card else None,
        )
    )
    db.commit()

    return {
        "resolved": True,
        "status": "confirmed",
        "detected_language": lang,
        "patient_reply_text": patient_bubble_text,
        "spoken_reply": spoken_reply,
        "card": result_card,
        "result": result_data,
    }


@router.post("/human-handoff")
def request_human_handoff(
    body: HumanHandoffRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    handoff = HumanHandoff(patient_id=patient.id, reason=body.reason[:200], status="requested")
    db.add(handoff)
    db.commit()
    db.refresh(handoff)
    return {
        "handoff_id": handoff.id,
        "status": "requested",
        "clinic_helpline": settings.clinic_helpline,
        "spoken_reply": f"A clinic care coordinator has been notified and will call you back shortly. You can also call the front desk directly at {settings.clinic_helpline}.",
    }
