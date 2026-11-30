from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import require_doctor
from ..models import (
    Appointment,
    ConversationTurn,
    DoctorProfile,
    DoctorSlot,
    FollowUpTask,
    HumanHandoff,
    Journey,
    LabBooking,
    LabReport,
    PatientProfile,
    TestOrder,
    User,
)
from ..security import decrypt_json, decrypt_str, encrypt_json, encrypt_str
from ..services import report_insights
from ..services.gemini_llm import explain_test_order, generate_post_visit_recap
from ..services.notifications import (
    dispatch_twilio_voice_call_stub,
    serialize_task,
    trigger_escalation_step,
)

router = APIRouter(prefix="/api/doctor", tags=["doctor"])


class CreateTestOrderRequest(BaseModel):
    patient_id: str
    appointment_id: str | None = None
    test_name: str = Field(min_length=2, max_length=160)
    urgency: str = Field(default="routine")  # routine | soon | urgent
    prep_instructions: str = Field(default="Fast for 8 to 10 hours overnight; plain water is okay.")


class PostVisitNoteRequest(BaseModel):
    notes: str = Field(min_length=5, max_length=4000)


class FunnelActionRequest(BaseModel):
    patient_id: str
    action: str = "nudge"  # nudge | callback
    reason: str = "Pending care step"


class ReportAdviceRequest(BaseModel):
    advice: str = Field(min_length=3, max_length=4000)


@router.get("/dashboard")
def get_doctor_dashboard(doctor_user: User = Depends(require_doctor), db: Session = Depends(get_db)):
    doc_prof = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == doctor_user.id))
    if not doc_prof:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    # 1. Appointments (include clinic appointments + this doctor's appointments, prioritized for this doctor)
    appts = db.scalars(
        select(Appointment).order_by(Appointment.created_at.desc())
    ).all()
    all_reports_rows = db.scalars(
        select(LabReport).where(LabReport.shared_with_doctor.is_(True)).order_by(LabReport.created_at.desc())
    ).all()
    latest_patient_questions: dict[str, list[str]] = {}
    for r in all_reports_rows:
        if r.patient_id not in latest_patient_questions and r.brief_questions_json:
            ex = decrypt_json(r.extracted_values_enc, default={}) or {}
            vals = report_insights.ensure_enriched(ex.get("values"))
            latest_patient_questions[r.patient_id] = report_insights.brief_question_texts(
                vals, list(r.brief_questions_json)
            )

    today_appointments: list[dict[str, Any]] = []
    for a in appts:
        patient = db.get(User, a.patient_id)
        prof = db.scalar(select(PatientProfile).where(PatientProfile.user_id == a.patient_id))
        slot = db.get(DoctorSlot, a.slot_id)
        a_doc = db.get(DoctorProfile, a.doctor_id)
        a_doc_user = db.get(User, a_doc.user_id) if a_doc else None
        brief = decrypt_json(a.pre_visit_brief_enc, default=None)
        if isinstance(brief, dict) and not brief.get("patient_questions") and a.patient_id in latest_patient_questions:
            brief = {**brief, "patient_questions": latest_patient_questions[a.patient_id]}
        today_appointments.append(
            {
                "id": a.id,
                "journey_id": a.journey_id,
                "patient_id": a.patient_id,
                "patient_name": patient.name if patient else "Patient",
                "patient_phone": patient.phone if patient else "",
                "patient_language": patient.preferred_language if patient else "en",
                "patient_age": prof.age if prof else None,
                "caregiver_name": prof.caregiver_name if prof else None,
                "caregiver_phone": prof.caregiver_phone if prof else None,
                "doctor_id": a.doctor_id,
                "doctor_name": a_doc_user.name if a_doc_user else doctor_user.name,
                "is_mine": a.doctor_id == doc_prof.id,
                "slot_time": slot.start_time.isoformat() if slot else None,
                "option_rank_label": a.option_rank_label,
                "fee": a.fee,
                "status": a.status,
                "pre_visit_brief": brief,
                "post_visit_notes": decrypt_str(a.post_visit_notes_enc),
                "voice_recap": decrypt_json(a.voice_recap_enc, default=None),
                "acted_by_caregiver": a.acted_by_caregiver,
            }
        )

    # 2. All shared patient lab reports & flagged critical reports
    patient_reports = []
    for r in all_reports_rows:
        p = db.get(User, r.patient_id)
        card = report_insights.report_list_card(db, r)
        ex = decrypt_json(r.extracted_values_enc, default={}) or {}
        vals = report_insights.ensure_enriched(ex.get("values"))
        patient_reports.append(
            {
                **card,
                "patient_id": r.patient_id,
                "patient_name": p.name if p else "Patient",
                "patient_phone": p.phone if p else "",
                "patient_language": p.preferred_language if p else "en",
                "acknowledged": bool(r.critical_acknowledged_by_doctor),
                "has_advice": bool(r.doctor_advice_enc),
                "patient_added_questions": report_insights.brief_question_texts(
                    vals, list(r.brief_questions_json or [])
                ),
                "created_at": r.created_at.isoformat(),
            }
        )

    # 2. Flagged critical lab reports
    critical_reports_rows = db.scalars(
        select(LabReport)
        .where(LabReport.has_critical_values.is_(True))
        .order_by(LabReport.created_at.desc())
    ).all()
    critical_reports = []
    for r in critical_reports_rows:
        p = db.get(User, r.patient_id)
        critical_reports.append(
            {
                "id": r.id,
                "patient_id": r.patient_id,
                "patient_name": p.name if p else "Patient",
                "patient_phone": p.phone if p else "",
                "filename": r.original_filename,
                "extracted": decrypt_json(r.extracted_values_enc, default={}),
                "voice_explanation": decrypt_str(r.voice_explanation_enc) or "",
                "acknowledged": r.critical_acknowledged_by_doctor,
                "created_at": r.created_at.isoformat(),
            }
        )

    # 3. Active test orders
    order_rows = db.scalars(select(TestOrder).order_by(TestOrder.created_at.desc())).all()
    test_orders = []
    for o in order_rows:
        p = db.get(User, o.patient_id)
        test_orders.append(
            {
                "id": o.id,
                "patient_id": o.patient_id,
                "patient_name": p.name if p else "Patient",
                "test_name": o.test_name,
                "urgency": o.urgency,
                "prep_instructions": o.prep_instructions,
                "status": o.status,
                "created_at": o.created_at.isoformat(),
            }
        )

    # 4. Drop-off tracking funnel across all clinic journeys
    patients = db.scalars(select(User).where(User.role == "patient")).all()
    stage_counts = {
        "intake": 0,
        "booked": 0,
        "tests_ordered": 0,
        "lab_booked": 0,
        "report_uploaded": 0,
        "followup_booked": 0,
    }
    stalled_patients: list[dict[str, Any]] = []

    for p in patients:
        j = db.scalar(
            select(Journey).where(Journey.patient_id == p.id).order_by(Journey.created_at.desc())
        )
        stage = j.stage if j else "intake"
        if stage in stage_counts:
            stage_counts[stage] += 1

        p_orders = db.scalars(select(TestOrder).where(TestOrder.patient_id == p.id)).all()
        p_bookings = db.scalars(select(LabBooking).where(LabBooking.patient_id == p.id)).all()
        p_reports = db.scalars(select(LabReport).where(LabReport.patient_id == p.id)).all()
        p_appts = db.scalars(select(Appointment).where(Appointment.patient_id == p.id)).all()
        p_tasks = db.scalars(
            select(FollowUpTask)
            .where(FollowUpTask.patient_id == p.id)
            .order_by(FollowUpTask.created_at.desc())
        ).all()

        dropoff_reason = None
        dropoff_code = None
        if any(o.status == "ordered" for o in p_orders):
            dropoff_code = "test_not_done"
            dropoff_reason = "Test ordered — lab slot not booked yet"
        elif p_bookings and not p_reports:
            dropoff_code = "report_not_uploaded"
            dropoff_reason = "Lab booked — report not uploaded yet"
        elif p_reports and stage == "report_uploaded":
            dropoff_code = "appointment_not_booked"
            dropoff_reason = "Report uploaded — follow-up visit not booked yet"
        elif not p_appts:
            dropoff_code = "appointment_not_booked"
            dropoff_reason = "Symptoms shared — initial visit not booked yet"

        if dropoff_code:
            prof = db.scalar(select(PatientProfile).where(PatientProfile.user_id == p.id))
            stalled_patients.append(
                {
                    "patient_id": p.id,
                    "patient_name": p.name,
                    "phone": p.phone,
                    "preferred_language": p.preferred_language,
                    "caregiver_name": prof.caregiver_name if prof else None,
                    "stage": stage,
                    "dropoff_code": dropoff_code,
                    "dropoff_reason": dropoff_reason,
                    "has_critical": any(r.has_critical_values for r in p_reports),
                    "latest_task": serialize_task(db, p_tasks[0]) if p_tasks else None,
                }
            )

    # Cumulative funnel counts
    total_patients = len(patients)
    with_appt = len({a.patient_id for a in appts})
    with_orders = len({o.patient_id for o in order_rows})
    with_labs = len({lb.patient_id for lb in db.scalars(select(LabBooking)).all()})
    with_reports = len({r.patient_id for r in db.scalars(select(LabReport)).all()})
    with_followup = len(
        {
            j.patient_id
            for j in db.scalars(
                select(Journey).where(Journey.stage.in_(["followup_booked", "completed"]))
            ).all()
        }
    )

    funnel_stages = [
        {"key": "intake", "label": "Symptoms shared", "count": total_patients},
        {"key": "booked", "label": "Doctor booked", "count": with_appt},
        {"key": "tests_ordered", "label": "Tests ordered", "count": with_orders},
        {"key": "lab_booked", "label": "Lab booked", "count": with_labs},
        {"key": "report_uploaded", "label": "Report uploaded", "count": with_reports},
        {"key": "followup_booked", "label": "Follow-up booked", "count": with_followup},
    ]

    handoffs = db.scalars(select(HumanHandoff).order_by(HumanHandoff.created_at.desc())).all()
    handoff_list = []
    for h in handoffs[:10]:
        p = db.get(User, h.patient_id)
        handoff_list.append(
            {
                "id": h.id,
                "patient_id": h.patient_id,
                "patient_name": p.name if p else "Patient",
                "patient_phone": p.phone if p else "",
                "reason": h.reason,
                "status": h.status,
                "created_at": h.created_at.isoformat(),
            }
        )

    return {
        "doctor": {
            "id": doc_prof.id,
            "name": doctor_user.name,
            "specialty": doc_prof.specialty,
            "clinic_name": doc_prof.clinic_name,
            "clinic_location": doc_prof.clinic_location,
            "languages": doc_prof.languages,
            "consultation_fee": doc_prof.consultation_fee,
            "registration_number": doc_prof.registration_number,
        },
        "appointments": today_appointments,
        "patients": [
            {
                "id": p.id,
                "name": p.name,
                "phone": p.phone,
                "preferred_language": p.preferred_language,
            }
            for p in patients
        ],
        "test_orders": test_orders,
        "critical_reports": critical_reports,
        "patient_reports": patient_reports,
        "funnel": {
            "stages": funnel_stages,
            "stalled_patients": stalled_patients,
        },
        "human_handoffs": handoff_list,
    }


@router.post("/test-orders")
def order_structured_test(
    body: CreateTestOrderRequest,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    doc_prof = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == doctor_user.id))
    patient = db.get(User, body.patient_id)
    if not doc_prof or not patient or patient.role != "patient":
        raise HTTPException(status_code=404, detail="Patient or doctor profile not found.")

    journey = db.scalar(
        select(Journey).where(Journey.patient_id == patient.id).order_by(Journey.created_at.desc())
    )
    if not journey:
        journey = Journey(patient_id=patient.id, stage="tests_ordered", detected_language=patient.preferred_language)
        db.add(journey)
        db.flush()

    lang = journey.detected_language or patient.preferred_language or "en"
    plain_exp = explain_test_order(
        test_name=body.test_name.strip(),
        urgency=body.urgency,
        prep_instructions=body.prep_instructions.strip(),
        language=lang,
    )

    order = TestOrder(
        journey_id=journey.id,
        appointment_id=body.appointment_id,
        doctor_id=doc_prof.id,
        patient_id=patient.id,
        test_name=body.test_name.strip(),
        urgency=body.urgency,
        prep_instructions=body.prep_instructions.strip(),
        plain_explanation_enc=encrypt_json(plain_exp),
        status="ordered",
    )
    db.add(order)

    now = datetime.now(timezone.utc)
    journey.stage = "tests_ordered"
    journey.last_activity_at = now

    # Automatically schedule "Did you do the test?" follow-up
    task = FollowUpTask(
        journey_id=journey.id,
        patient_id=patient.id,
        task_type="test_done",
        prompt_text=f"Did you book and complete your {body.test_name.strip()} test ordered by {doctor_user.name}?",
        due_at=now + timedelta(hours=12),
        status="pending",
        current_step=1,
        next_escalation_at=now + timedelta(hours=24),
    )
    db.add(task)
    db.flush()
    db.add(
        ConversationTurn(
            journey_id=journey.id,
            speaker="assistant",
            acted_by_caregiver=False,
            detected_language=lang,
            content_enc=encrypt_str(plain_exp.get("spoken_why", f"{doctor_user.name} ordered {order.test_name}.")) or "",
            structured_payload_enc=encrypt_json(
                {
                    "type": "test_order",
                    "order_id": order.id,
                    "test_name": order.test_name,
                    "urgency": order.urgency,
                    "prep_instructions": order.prep_instructions,
                    "ordered_by": doctor_user.name,
                    "plain_explanation": plain_exp,
                }
            ),
        )
    )
    trigger_escalation_step(db, task, force_advance=False)
    db.refresh(order)

    return {
        "order": {
            "id": order.id,
            "patient_id": order.patient_id,
            "test_name": order.test_name,
            "urgency": order.urgency,
            "prep_instructions": order.prep_instructions,
            "plain_explanation": plain_exp,
            "status": order.status,
        }
    }


@router.post("/appointments/{appointment_id}/post-visit-note")
def save_post_visit_note(
    appointment_id: str,
    body: PostVisitNoteRequest,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    appt = db.get(Appointment, appointment_id)
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    patient = db.get(User, appt.patient_id)
    journey = db.get(Journey, appt.journey_id)
    lang = (journey.detected_language if journey else None) or (patient.preferred_language if patient else "en")

    recap = generate_post_visit_recap(
        doctor_notes=body.notes.strip(),
        doctor_name=doctor_user.name,
        language=lang,
    )

    appt.post_visit_notes_enc = encrypt_str(body.notes.strip())
    appt.voice_recap_enc = encrypt_json(recap)
    appt.status = "completed"
    if journey:
        journey.stage = "completed"
        journey.last_activity_at = datetime.now(timezone.utc)
        db.add(
            ConversationTurn(
                journey_id=journey.id,
                speaker="assistant",
                acted_by_caregiver=False,
                detected_language=lang,
                content_enc=encrypt_str(recap.get("spoken_recap", "")) or "",
                structured_payload_enc=encrypt_json(
                    {
                        "type": "post_visit_recap",
                        "appointment_id": appt.id,
                        "doctor_name": doctor_user.name,
                        "voice_recap": recap,
                    }
                ),
            )
        )

    db.commit()
    return {
        "appointment_id": appt.id,
        "status": appt.status,
        "voice_recap": recap,
        "language": lang,
    }


@router.post("/reports/{report_id}/acknowledge")
def acknowledge_critical_report(
    report_id: str,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.critical_acknowledged_by_doctor = True
    db.commit()
    return {"report_id": report.id, "acknowledged": True}


@router.get("/reports/{report_id}/dashboard")
def get_doctor_report_dashboard(
    report_id: str,
    lang: str = "en",
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    patient = db.get(User, report.patient_id)
    prof = (
        db.scalar(select(PatientProfile).where(PatientProfile.user_id == report.patient_id))
        if patient
        else None
    )
    dash = report_insights.build_dashboard(
        db=db,
        report=report,
        lang=lang,
        viewer="doctor",
        clinic_helpline=settings.clinic_helpline,
        emergency_number=settings.emergency_number,
    )
    return {
        **dash,
        "patient_name": patient.name if patient else "Patient",
        "patient_phone": patient.phone if patient else "",
        "patient_language": patient.preferred_language if patient else "en",
        "patient_age": prof.age if prof else None,
        "caregiver_name": prof.caregiver_name if prof else None,
        "caregiver_phone": prof.caregiver_phone if prof else None,
        "medical_history": decrypt_str(prof.medical_history_enc) if prof and prof.medical_history_enc else None,
        "medications": decrypt_str(prof.medications_enc) if prof and prof.medications_enc else None,
    }


@router.post("/reports/{report_id}/advice")
def add_doctor_report_advice(
    report_id: str,
    body: ReportAdviceRequest,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    patient = db.get(User, report.patient_id)
    journey = db.get(Journey, report.journey_id)
    patient_lang = (journey.detected_language if journey else None) or (patient.preferred_language if patient else "en")

    advice_text = body.advice.strip()
    report.doctor_advice_enc = encrypt_str(advice_text)
    if report.has_critical_values:
        report.critical_acknowledged_by_doctor = True

    recap = generate_post_visit_recap(
        doctor_notes=advice_text,
        doctor_name=doctor_user.name,
        language=patient_lang,
    )

    # Also attach the recap to the patient's most recent appointment so it feeds the post-visit recap everywhere
    latest_appt = db.scalar(
        select(Appointment)
        .where(Appointment.patient_id == report.patient_id)
        .order_by(Appointment.created_at.desc())
    )
    if latest_appt:
        latest_appt.post_visit_notes_enc = encrypt_str(advice_text)
        latest_appt.voice_recap_enc = encrypt_json(recap)

    if journey:
        journey.last_activity_at = datetime.now(timezone.utc)
        db.add(
            ConversationTurn(
                journey_id=journey.id,
                speaker="assistant",
                acted_by_caregiver=False,
                detected_language=patient_lang,
                content_enc=encrypt_str(recap.get("spoken_recap", advice_text)) or "",
                structured_payload_enc=encrypt_json(
                    {
                        "type": "post_visit_recap",
                        "report_id": report.id,
                        "appointment_id": latest_appt.id if latest_appt else None,
                        "doctor_name": doctor_user.name,
                        "voice_recap": recap,
                    }
                ),
            )
        )

    db.commit()
    return {
        "report_id": report.id,
        "doctor_advice": advice_text,
        "voice_recap": recap,
        "language": patient_lang,
    }


@router.get("/reports/{report_id}/pdf")
def download_doctor_report_pdf(
    report_id: str,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    patient = db.get(User, report.patient_id)
    dash = report_insights.build_dashboard(
        db=db,
        report=report,
        lang="en",
        viewer="doctor",
        clinic_helpline=settings.clinic_helpline,
        emergency_number=settings.emergency_number,
    )
    pdf_bytes = report_insights.build_report_pdf(dash, patient_name=patient.name if patient else "")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="carebridge-report-{report.id[:8]}.pdf"'},
    )


@router.post("/funnel/nudge")
def nudge_stalled_patient(
    body: FunnelActionRequest,
    doctor_user: User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    patient = db.get(User, body.patient_id)
    if not patient or patient.role != "patient":
        raise HTTPException(status_code=404, detail="Patient not found.")

    journey = db.scalar(
        select(Journey).where(Journey.patient_id == patient.id).order_by(Journey.created_at.desc())
    )
    if not journey:
        journey = Journey(patient_id=patient.id, stage="intake", detected_language=patient.preferred_language)
        db.add(journey)
        db.flush()

    now = datetime.now(timezone.utc)
    if body.action == "callback":
        call_info = dispatch_twilio_voice_call_stub(patient.id, f"funnel_{journey.id[:8]}")
        task = FollowUpTask(
            journey_id=journey.id,
            patient_id=patient.id,
            task_type="appointment_reminder",
            prompt_text=f"Clinic call-back from {doctor_user.name}'s desk regarding: {body.reason}",
            due_at=now,
            status="pending",
            current_step=2,
            next_escalation_at=now + timedelta(hours=6),
        )
        db.add(task)
        db.flush()
        event = trigger_escalation_step(db, task, force_advance=False)
        return {
            "action": "callback",
            "patient_name": patient.name,
            "channel": event.channel,
            "provider_reference": call_info["provider_reference"],
            "message": f"Call-back queued for {patient.name} ({event.provider_reference}).",
        }

    # One-click Nudge: find active pending task and advance escalation ladder, or create fresh reminder
    task = db.scalar(
        select(FollowUpTask)
        .where(FollowUpTask.patient_id == patient.id, FollowUpTask.status == "pending")
        .order_by(FollowUpTask.created_at.desc())
    )
    if not task:
        task = FollowUpTask(
            journey_id=journey.id,
            patient_id=patient.id,
            task_type="test_done" if "test" in body.reason.lower() else "report_uploaded",
            prompt_text=f"Gentle reminder from {doctor_user.name}'s clinic: {body.reason}. Press the mic to update us.",
            due_at=now,
            status="pending",
            current_step=1,
            next_escalation_at=now + timedelta(hours=4),
        )
        db.add(task)
        db.flush()
        event = trigger_escalation_step(db, task, force_advance=False)
    else:
        event = trigger_escalation_step(db, task, force_advance=True)

    return {
        "action": "nudge",
        "patient_name": patient.name,
        "step": event.step,
        "channel": event.channel,
        "provider_reference": event.provider_reference,
        "message": f"Nudge sent to {patient.name} via step {event.step} ({event.channel}).",
    }
