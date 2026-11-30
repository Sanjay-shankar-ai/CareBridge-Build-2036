"""Follow-Up Scheduler & 4-Step Escalation Ladder with clean Twilio Voice/WhatsApp stubs.

Escalation ladder on non-response:
  Step 1 -> In-app voice prompt
  Step 2 -> Outbound voice call (Twilio Voice stub)
  Step 3 -> WhatsApp / SMS reminder (Twilio WhatsApp/SMS stub)
  Step 4 -> Caregiver alert (notifies consented caregiver)

PRIVACY: Never logs patient health content in plain text — only opaque IDs and step numbers.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..models import EscalationEvent, FollowUpTask, PatientProfile, User

logger = logging.getLogger("carebridge.escalation")

STEP_CHANNELS = {
    1: "in_app_voice",
    2: "voice_call_stub",
    3: "whatsapp_sms_stub",
    4: "caregiver_alert",
}

STEP_LABELS = {
    1: "In-app voice prompt",
    2: "Automated voice call (Twilio stub)",
    3: "WhatsApp / SMS reminder (Twilio stub)",
    4: "Family caregiver alert",
}


def dispatch_twilio_voice_call_stub(patient_id: str, task_id: str) -> dict[str, Any]:
    """Clean stub for Twilio Programmable Voice outbound reminder call."""
    configured = bool(settings.twilio_account_sid and settings.twilio_auth_token and settings.twilio_phone_number)
    ref = f"TWILIO_VOICE_{'LIVE_READY' if configured else 'STUB'}_{uuid.uuid4().hex[:8]}"
    logger.info("Escalation step=2 channel=voice_call patient_id=%s task_id=%s ref=%s", patient_id, task_id, ref)
    return {
        "channel": "voice_call_stub",
        "status": "queued_stub" if not configured else "ready_for_twilio_api",
        "provider_reference": ref,
    }


def dispatch_twilio_whatsapp_stub(patient_id: str, task_id: str) -> dict[str, Any]:
    """Clean stub for Twilio WhatsApp / SMS reminder message."""
    configured = bool(settings.twilio_account_sid and settings.twilio_auth_token and settings.twilio_whatsapp_number)
    ref = f"TWILIO_WA_{'LIVE_READY' if configured else 'STUB'}_{uuid.uuid4().hex[:8]}"
    logger.info("Escalation step=3 channel=whatsapp_sms patient_id=%s task_id=%s ref=%s", patient_id, task_id, ref)
    return {
        "channel": "whatsapp_sms_stub",
        "status": "queued_stub" if not configured else "ready_for_twilio_api",
        "provider_reference": ref,
    }


def dispatch_caregiver_alert(db: Session, patient_id: str, task_id: str) -> dict[str, Any]:
    """Alert linked caregiver when patient has not responded after Step 3."""
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    has_caregiver = bool(profile and profile.caregiver_phone)
    ref = f"CAREGIVER_ALERT_{uuid.uuid4().hex[:8]}"
    logger.info(
        "Escalation step=4 channel=caregiver_alert patient_id=%s task_id=%s has_caregiver=%s ref=%s",
        patient_id,
        task_id,
        has_caregiver,
        ref,
    )
    return {
        "channel": "caregiver_alert",
        "status": "alerted_caregiver" if has_caregiver else "no_caregiver_linked",
        "provider_reference": ref,
    }


def trigger_escalation_step(db: Session, task: FollowUpTask, force_advance: bool = False) -> EscalationEvent:
    """Execute current or next escalation step (1 -> 2 -> 3 -> 4) for a pending follow-up."""
    if force_advance and task.current_step < 4:
        existing_for_current = db.scalar(
            select(EscalationEvent).where(
                EscalationEvent.task_id == task.id,
                EscalationEvent.step == task.current_step,
            )
        )
        if existing_for_current:
            task.current_step += 1

    step = max(1, min(4, task.current_step))
    if step == 1:
        dispatch = {
            "channel": "in_app_voice",
            "status": "delivered_in_app",
            "provider_reference": f"INAPP_{uuid.uuid4().hex[:8]}",
        }
    elif step == 2:
        dispatch = dispatch_twilio_voice_call_stub(task.patient_id, task.id)
    elif step == 3:
        dispatch = dispatch_twilio_whatsapp_stub(task.patient_id, task.id)
    else:
        dispatch = dispatch_caregiver_alert(db, task.patient_id, task.id)

    event = EscalationEvent(
        task_id=task.id,
        patient_id=task.patient_id,
        step=step,
        channel=dispatch["channel"],
        status=dispatch["status"],
        provider_reference=dispatch["provider_reference"],
    )
    db.add(event)

    now = datetime.now(timezone.utc)
    if step >= 4:
        task.status = "escalated"
        task.next_escalation_at = None
    else:
        task.next_escalation_at = now + timedelta(hours=6)

    db.commit()
    db.refresh(event)
    return event


def run_due_escalations(db: Session) -> int:
    """Periodic background scheduler tick: escalates overdue pending follow-ups."""
    now = datetime.now(timezone.utc)
    tasks = db.scalars(
        select(FollowUpTask).where(
            FollowUpTask.status == "pending",
            FollowUpTask.next_escalation_at.is_not(None),
            FollowUpTask.next_escalation_at <= now,
        )
    ).all()
    count = 0
    for task in tasks:
        if task.current_step < 4:
            task.current_step += 1
            trigger_escalation_step(db, task, force_advance=False)
            count += 1
    return count


def serialize_task(db: Session, task: FollowUpTask) -> dict[str, Any]:
    events = db.scalars(
        select(EscalationEvent)
        .where(EscalationEvent.task_id == task.id)
        .order_by(EscalationEvent.created_at.asc())
    ).all()
    patient = db.get(User, task.patient_id)
    return {
        "id": task.id,
        "journey_id": task.journey_id,
        "patient_id": task.patient_id,
        "patient_name": patient.name if patient else "Patient",
        "task_type": task.task_type,
        "prompt_text": task.prompt_text,
        "status": task.status,
        "current_step": task.current_step,
        "current_step_label": STEP_LABELS.get(task.current_step, "In-app voice prompt"),
        "due_at": task.due_at.isoformat() if task.due_at else None,
        "next_escalation_at": task.next_escalation_at.isoformat() if task.next_escalation_at else None,
        "acted_by_caregiver": task.acted_by_caregiver,
        "events": [
            {
                "id": e.id,
                "step": e.step,
                "channel": e.channel,
                "channel_label": STEP_LABELS.get(e.step, e.channel),
                "status": e.status,
                "provider_reference": e.provider_reference,
                "created_at": e.created_at.isoformat(),
            }
            for e in events
        ],
    }
