import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import require_patient
from ..models import (
    ConversationTurn,
    EscalationEvent,
    FollowUpTask,
    Journey,
    LabReport,
    TestOrder,
    User,
)
from ..security import decrypt_json, encrypt_bytes, encrypt_json, encrypt_str
from ..services import report_insights
from ..services.gemini_llm import answer_report_question, extract_and_explain_report
from ..services.seed_helpers import get_sample_report_bytes

router = APIRouter(prefix="/api/reports", tags=["reports"])

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
}


class ReportAskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1000)
    preferred_language: str | None = None


class SampleReportRequest(BaseModel):
    variant: str = "normal"  # normal | critical
    test_order_id: str | None = None
    acted_by_caregiver: bool = False


class BriefQuestionToggleRequest(BaseModel):
    question_id: str = Field(min_length=1, max_length=120)
    added: bool = True


def _process_encrypted_report(
    db: Session,
    patient: User,
    raw_bytes: bytes,
    filename: str,
    mime_type: str,
    test_order_id: str | None = None,
    acted_by_caregiver: bool = False,
):
    journey = db.scalar(
        select(Journey)
        .where(Journey.patient_id == patient.id)
        .order_by(Journey.created_at.desc())
    )
    if not journey:
        journey = Journey(patient_id=patient.id, stage="intake", detected_language=patient.preferred_language)
        db.add(journey)
        db.flush()

    # 1. Encrypt uploaded report bytes at rest (never store raw medical document unencrypted)
    file_id = uuid.uuid4().hex
    enc_path = settings.upload_dir / f"{file_id}.enc"
    enc_path.write_bytes(encrypt_bytes(raw_bytes))

    lang = journey.detected_language or patient.preferred_language or "en"

    # 2. Extract values + plain-language voice explanation via Gemini multimodal
    extracted = extract_and_explain_report(
        file_bytes=raw_bytes,
        mime_type=mime_type,
        filename=filename,
        language=lang,
    )
    enriched_values = report_insights.enrich_values(extracted.get("values"))
    if enriched_values:
        extracted["values"] = enriched_values

    has_critical = any(v["status"] == "critical" for v in enriched_values) or bool(extracted.get("has_critical_values"))
    extracted["has_critical_values"] = has_critical
    spoken_explanation = (
        extracted.get("spoken_explanation")
        or report_insights.build_summary(enriched_values, lang)
    )
    questions = extracted.get("questions_for_doctor") or [
        q["text"] for q in report_insights.build_questions(enriched_values, lang)
    ]

    report = LabReport(
        journey_id=journey.id,
        patient_id=patient.id,
        test_order_id=test_order_id,
        original_filename=filename,
        mime_type=mime_type,
        encrypted_file_path=str(enc_path),
        extracted_values_enc=encrypt_json(extracted) or "",
        voice_explanation_enc=encrypt_str(spoken_explanation) or "",
        questions_for_doctor_enc=encrypt_json(questions) or "",
        brief_questions_json=[],
        has_critical_values=has_critical,
        critical_acknowledged_by_doctor=False,
        shared_with_doctor=True,
        uploaded_by_caregiver=acted_by_caregiver,
    )
    db.add(report)
    db.flush()

    if test_order_id:
        order = db.get(TestOrder, test_order_id)
        if order and order.patient_id == patient.id:
            order.status = "completed"

    # Mark pending report_uploaded follow-up as done
    pending_upload_tasks = db.scalars(
        select(FollowUpTask).where(
            FollowUpTask.patient_id == patient.id,
            FollowUpTask.task_type == "report_uploaded",
            FollowUpTask.status == "pending",
        )
    ).all()
    for t in pending_upload_tasks:
        t.status = "completed"

    now = datetime.now(timezone.utc)
    journey.stage = "report_uploaded"
    journey.has_red_flag = journey.has_red_flag or has_critical
    journey.last_activity_at = now

    # Schedule follow-up booking prompt
    followup_task = FollowUpTask(
        journey_id=journey.id,
        patient_id=patient.id,
        task_type="appointment_reminder",
        prompt_text=(
            "Urgent: Your lab report has a critical value. Please contact your doctor or book an urgent review right away."
            if has_critical
            else "Your report is ready. Would you like to hear four appointment options to review it with your doctor?"
        ),
        due_at=now,
        status="pending",
        current_step=1,
        next_escalation_at=now + timedelta(hours=2 if has_critical else 8),
    )
    db.add(followup_task)
    db.flush()
    db.add(
        EscalationEvent(
            task_id=followup_task.id,
            patient_id=patient.id,
            step=1,
            channel="in_app_voice",
            status="delivered_in_app",
            provider_reference=f"REPORT_{report.id[:8]}",
        )
    )

    meta = report_insights.report_meta(db, report, extracted)
    counts = report_insights.build_counts(enriched_values)
    overall = report_insights.overall_status(enriched_values)
    counts_line = report_insights.counts_text(counts, lang)
    summary_text = report_insights.build_summary(enriched_values, lang) or spoken_explanation

    report_card = {
        "type": "report_ready",
        "report_id": report.id,
        "report_name": meta["report_name"],
        "filename": report.original_filename,
        "date_label": meta["date_label"],
        "lab": meta["lab"],
        "ordered_by": meta["ordered_by"],
        "overall_status": overall,
        "status_label": report_insights.overall_label(overall),
        "counts": counts,
        "counts_text": counts_line,
        "summary": summary_text,
        "extracted": extracted,
        "questions_for_doctor": questions,
        "has_critical_values": has_critical,
        "critical_escalation": {
            "doctor_notified": True,
            "emergency_number": settings.emergency_number,
            "clinic_helpline": settings.clinic_helpline,
            "reason": extracted.get("critical_alert_reason", "Critical lab value detected."),
        }
        if has_critical
        else None,
    }
    db.add(
        ConversationTurn(
            journey_id=journey.id,
            speaker="assistant",
            acted_by_caregiver=False,
            detected_language=lang,
            content_enc=encrypt_str(summary_text) or "",
            structured_payload_enc=encrypt_json(report_card),
        )
    )
    db.commit()
    db.refresh(report)

    return {
        "id": report.id,
        "report_name": meta["report_name"],
        "filename": report.original_filename,
        "date_label": meta["date_label"],
        "lab": meta["lab"],
        "ordered_by": meta["ordered_by"],
        "overall_status": overall,
        "status_label": report_insights.overall_label(overall),
        "counts": counts,
        "counts_text": counts_line,
        "encrypted_at_rest": True,
        "detected_language": lang,
        "extracted": extracted,
        "voice_explanation": summary_text,
        "questions_for_doctor": questions,
        "has_critical_values": has_critical,
        "card": report_card,
        "critical_escalation": report_card["critical_escalation"],
        "created_at": report.created_at.isoformat(),
    }


@router.get("")
def list_patient_reports(
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(LabReport)
        .where(LabReport.patient_id == patient.id)
        .order_by(LabReport.created_at.desc())
    ).all()
    return {
        "reports": [report_insights.report_list_card(db, r) for r in rows],
        "key_trends": report_insights.key_trends(db, patient.id),
    }


@router.get("/{report_id}/dashboard")
def get_report_dashboard(
    report_id: str,
    lang: str | None = None,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report or report.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Lab report not found.")
    journey = db.get(Journey, report.journey_id)
    use_lang = lang or (journey.detected_language if journey else None) or patient.preferred_language or "en"
    return report_insights.build_dashboard(
        db=db,
        report=report,
        lang=use_lang,
        viewer="patient",
        clinic_helpline=settings.clinic_helpline,
        emergency_number=settings.emergency_number,
    )


@router.post("/{report_id}/brief-questions")
def toggle_brief_question(
    report_id: str,
    body: BriefQuestionToggleRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report or report.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Lab report not found.")

    current_ids = list(report.brief_questions_json or [])
    if body.added:
        if body.question_id not in current_ids:
            current_ids.append(body.question_id)
    else:
        current_ids = [qid for qid in current_ids if qid != body.question_id]
    report.brief_questions_json = current_ids

    extracted = decrypt_json(report.extracted_values_enc, default={}) or {}
    values = report_insights.ensure_enriched(extracted.get("values"))
    added_texts = report_insights.brief_question_texts(values, current_ids)

    # Sync immediately to the patient's latest confirmed appointment pre-visit brief so doctor sees it right away
    appt = report_insights.upcoming_appointment(db, patient.id)
    if appt and appt.pre_visit_brief_enc:
        brief = decrypt_json(appt.pre_visit_brief_enc, default={}) or {}
        brief["patient_questions"] = added_texts
        appt.pre_visit_brief_enc = encrypt_json(brief)

    db.commit()
    return {
        "report_id": report.id,
        "brief_question_ids": current_ids,
        "patient_added_questions": added_texts,
        "synced_to_appointment": bool(appt),
    }


@router.get("/{report_id}/pdf")
def download_report_pdf(
    report_id: str,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report or report.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Lab report not found.")
    dash = report_insights.build_dashboard(
        db=db,
        report=report,
        lang="en",
        viewer="patient",
        clinic_helpline=settings.clinic_helpline,
        emergency_number=settings.emergency_number,
    )
    pdf_bytes = report_insights.build_report_pdf(dash, patient_name=patient.name)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="carebridge-report-{report.id[:8]}.pdf"'},
    )


@router.post("/upload")
async def upload_lab_report(
    file: UploadFile = File(...),
    test_order_id: str | None = Form(default=None),
    acted_by_caregiver: bool = Form(default=False),
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    mime = (file.content_type or "application/pdf").lower()
    if mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Please upload a PDF or image (JPG, PNG, WebP) of your lab report.")
    raw_bytes = await file.read()
    if not raw_bytes or len(raw_bytes) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Report file must be between 1 byte and 15 MB.")
    return _process_encrypted_report(
        db=db,
        patient=patient,
        raw_bytes=raw_bytes,
        filename=file.filename or "lab_report.pdf",
        mime_type=mime,
        test_order_id=test_order_id,
        acted_by_caregiver=acted_by_caregiver,
    )


@router.post("/use-sample")
def upload_sample_report(
    body: SampleReportRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    raw_bytes, filename, mime = get_sample_report_bytes(body.variant)
    return _process_encrypted_report(
        db=db,
        patient=patient,
        raw_bytes=raw_bytes,
        filename=filename,
        mime_type=mime,
        test_order_id=body.test_order_id,
        acted_by_caregiver=body.acted_by_caregiver,
    )


@router.post("/{report_id}/ask")
def ask_about_report(
    report_id: str,
    body: ReportAskRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    report = db.get(LabReport, report_id)
    if not report or report.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Lab report not found.")
    extracted = decrypt_json(report.extracted_values_enc, default={}) or {}
    values = report_insights.ensure_enriched(extracted.get("values"))
    if values:
        extracted = {**extracted, "values": values}
    meta = report_insights.report_meta(db, report, extracted)

    result = answer_report_question(
        question=body.question.strip(),
        extracted_report=extracted,
        preferred_language=body.preferred_language or patient.preferred_language,
    )
    det_lang = result["detected_language"]
    p_turn = ConversationTurn(
        journey_id=report.journey_id,
        speaker="patient",
        acted_by_caregiver=False,
        detected_language=det_lang,
        content_enc=encrypt_str(body.question.strip()) or "",
    )
    a_turn = ConversationTurn(
        journey_id=report.journey_id,
        speaker="assistant",
        acted_by_caregiver=False,
        detected_language=det_lang,
        content_enc=encrypt_str(result["answer"]) or "",
        structured_payload_enc=encrypt_json(
            {
                "type": "report_qa",
                "report_id": report.id,
                "report_name": meta["report_name"],
            }
        ),
    )
    db.add(p_turn)
    db.add(a_turn)
    db.commit()
    db.refresh(a_turn)
    return {
        "report_id": report.id,
        "report_name": meta["report_name"],
        "turn_id": a_turn.id,
        "detected_language": det_lang,
        "answer": result["answer"],
        "grounded_only_in_report": True,
    }
