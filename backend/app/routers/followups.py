from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, require_patient
from ..models import FollowUpTask, Journey, User
from ..services.notifications import run_due_escalations, serialize_task, trigger_escalation_step

router = APIRouter(prefix="/api/followups", tags=["followups"])


class CreateFollowUpRequest(BaseModel):
    task_type: str = Field(default="medicine_taken")  # test_done | report_uploaded | medicine_taken | appointment_reminder | lab_prep
    prompt_text: str = Field(min_length=3, max_length=500)


class RespondFollowUpRequest(BaseModel):
    response_text: str = "Yes, completed"
    completed: bool = True
    acted_by_caregiver: bool = False


@router.get("")
def list_followups(patient: User = Depends(require_patient), db: Session = Depends(get_db)):
    tasks = db.scalars(
        select(FollowUpTask)
        .where(FollowUpTask.patient_id == patient.id)
        .order_by(FollowUpTask.created_at.desc())
    ).all()
    return {"tasks": [serialize_task(db, t) for t in tasks]}


@router.post("")
def create_followup(
    body: CreateFollowUpRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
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

    now = datetime.now(timezone.utc)
    task = FollowUpTask(
        journey_id=journey.id,
        patient_id=patient.id,
        task_type=body.task_type,
        prompt_text=body.prompt_text.strip(),
        due_at=now,
        status="pending",
        current_step=1,
        next_escalation_at=now + timedelta(hours=4),
    )
    db.add(task)
    db.flush()
    trigger_escalation_step(db, task, force_advance=False)
    return {"task": serialize_task(db, task)}


@router.post("/{task_id}/respond")
def respond_to_followup(
    task_id: str,
    body: RespondFollowUpRequest,
    patient: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    task = db.get(FollowUpTask, task_id)
    if not task or task.patient_id != patient.id:
        raise HTTPException(status_code=404, detail="Follow-up reminder not found.")
    task.status = "completed" if body.completed else "pending"
    task.acted_by_caregiver = body.acted_by_caregiver
    task.next_escalation_at = None if body.completed else datetime.now(timezone.utc) + timedelta(hours=4)
    db.commit()
    return {
        "task": serialize_task(db, task),
        "spoken_reply": "Thank you! I have recorded that check-in on your care timeline.",
    }


@router.post("/{task_id}/escalate-next")
def escalate_task_next_step(
    task_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Deterministically advance the escalation ladder on non-response (Step 1 -> 2 -> 3 -> 4)."""
    task = db.get(FollowUpTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Follow-up task not found.")
    if user.role == "patient" and task.patient_id != user.id:
        raise HTTPException(status_code=403, detail="Not permitted.")
    if task.status == "completed":
        raise HTTPException(status_code=400, detail="This follow-up is already completed.")
    event = trigger_escalation_step(db, task, force_advance=True)
    return {
        "event": {
            "id": event.id,
            "step": event.step,
            "channel": event.channel,
            "status": event.status,
            "provider_reference": event.provider_reference,
        },
        "task": serialize_task(db, task),
    }


@router.post("/tick")
def trigger_scheduler_tick(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    escalated_count = run_due_escalations(db)
    return {"escalated_count": escalated_count}
