import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    role: Mapped[str] = mapped_column(String(20), nullable=False, index=True)  # patient | doctor
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(12), default="en", nullable=False)
    consent_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    patient_profile: Mapped["PatientProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    doctor_profile: Mapped["DoctorProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    area_name: Mapped[str] = mapped_column(String(120), default="Indiranagar, Bengaluru")
    lat: Mapped[float] = mapped_column(Float, default=12.9784)
    lng: Mapped[float] = mapped_column(Float, default=77.6408)
    caregiver_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    caregiver_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    caregiver_consent_granted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    medical_history_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    medications_enc: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(back_populates="patient_profile")


class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    specialty: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    languages: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    clinic_name: Mapped[str] = mapped_column(String(160), default="CareBridge Neighborhood Clinic")
    clinic_location: Mapped[str] = mapped_column(String(200), nullable=False)
    lat: Mapped[float] = mapped_column(Float, default=12.9716)
    lng: Mapped[float] = mapped_column(Float, default=77.5946)
    consultation_fee: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    registration_number: Mapped[str] = mapped_column(String(80), nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="")

    user: Mapped["User"] = relationship(back_populates="doctor_profile")
    slots: Mapped[list["DoctorSlot"]] = relationship(back_populates="doctor", cascade="all, delete-orphan")


class DoctorSlot(Base):
    __tablename__ = "doctor_slots"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    doctor_id: Mapped[str] = mapped_column(String(36), ForeignKey("doctor_profiles.id", ondelete="CASCADE"), index=True)
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_booked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    doctor: Mapped["DoctorProfile"] = relationship(back_populates="slots")


class Journey(Base):
    __tablename__ = "journeys"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # intake | booked | tests_ordered | lab_booked | report_uploaded | followup_booked | completed
    stage: Mapped[str] = mapped_column(String(32), default="intake", nullable=False, index=True)
    detected_language: Mapped[str] = mapped_column(String(12), default="en", nullable=False)
    has_red_flag: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_activity_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class ConversationTurn(Base):
    __tablename__ = "conversation_turns"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    speaker: Mapped[str] = mapped_column(String(20), nullable=False)  # patient | assistant | caregiver
    acted_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    detected_language: Mapped[str] = mapped_column(String(12), default="en", nullable=False)
    content_enc: Mapped[str] = mapped_column(Text, nullable=False)
    structured_payload_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class SymptomIntake(Base):
    __tablename__ = "symptom_intakes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    structured_summary_enc: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_specialty: Mapped[str] = mapped_column(String(100), default="General Medicine", nullable=False)
    red_flags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    emergency_escalated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    caregiver_notified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    doctor_id: Mapped[str] = mapped_column(String(36), ForeignKey("doctor_profiles.id", ondelete="CASCADE"), index=True)
    slot_id: Mapped[str] = mapped_column(String(36), ForeignKey("doctor_slots.id", ondelete="CASCADE"), index=True)
    option_rank_label: Mapped[str] = mapped_column(String(32), default="best_fit", nullable=False)
    fee: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="confirmed", nullable=False, index=True)
    pre_visit_brief_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    post_visit_notes_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    voice_recap_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    confirmed_by_voice_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    acted_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class TestOrder(Base):
    __tablename__ = "test_orders"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    appointment_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True)
    doctor_id: Mapped[str] = mapped_column(String(36), ForeignKey("doctor_profiles.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    test_name: Mapped[str] = mapped_column(String(160), nullable=False)
    urgency: Mapped[str] = mapped_column(String(20), default="routine", nullable=False)  # routine | soon | urgent
    prep_instructions: Mapped[str] = mapped_column(Text, default="No special preparation required.")
    plain_explanation_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(24), default="ordered", nullable=False, index=True)  # ordered | lab_booked | completed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Lab(Base):
    __tablename__ = "labs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    location: Mapped[str] = mapped_column(String(200), nullable=False)
    distance_km: Mapped[float] = mapped_column(Float, default=1.5, nullable=False)
    home_collection: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    prices_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    available_slots_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class LabBooking(Base):
    __tablename__ = "lab_bookings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    test_order_id: Mapped[str] = mapped_column(String(36), ForeignKey("test_orders.id", ondelete="CASCADE"), index=True)
    lab_id: Mapped[str] = mapped_column(String(36), ForeignKey("labs.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    slot_label: Mapped[str] = mapped_column(String(80), nullable=False)
    price: Mapped[int] = mapped_column(Integer, default=400, nullable=False)
    prep_reminder: Mapped[str] = mapped_column(Text, default="")
    confirmed_by_voice_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    acted_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="booked", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class LabReport(Base):
    __tablename__ = "lab_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    test_order_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("test_orders.id", ondelete="SET NULL"), nullable=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(80), nullable=False)
    encrypted_file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    extracted_values_enc: Mapped[str] = mapped_column(Text, nullable=False)
    voice_explanation_enc: Mapped[str] = mapped_column(Text, nullable=False)
    questions_for_doctor_enc: Mapped[str] = mapped_column(Text, nullable=False)
    has_critical_values: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    critical_acknowledged_by_doctor: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    shared_with_doctor: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    uploaded_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    brief_questions_json: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    doctor_advice_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class FollowUpTask(Base):
    __tablename__ = "follow_up_tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("journeys.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # test_done | report_uploaded | medicine_taken | appointment_reminder | lab_prep
    task_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    prompt_text: Mapped[str] = mapped_column(Text, nullable=False)
    due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False, index=True)  # pending | completed | escalated
    current_step: Mapped[int] = mapped_column(Integer, default=1, nullable=False)  # 1..4
    next_escalation_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    acted_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class EscalationEvent(Base):
    __tablename__ = "escalation_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    task_id: Mapped[str] = mapped_column(String(36), ForeignKey("follow_up_tasks.id", ondelete="CASCADE"), index=True)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    step: Mapped[int] = mapped_column(Integer, nullable=False)  # 1, 2, 3, 4
    channel: Mapped[str] = mapped_column(String(40), nullable=False)  # in_app_voice | voice_call_stub | whatsapp_sms_stub | caregiver_alert
    status: Mapped[str] = mapped_column(String(32), default="sent", nullable=False)
    provider_reference: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class PendingConfirmation(Base):
    """Trust layer ledger: stores sensitive actions until explicit spoken confirmation."""

    __tablename__ = "pending_confirmations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    action_type: Mapped[str] = mapped_column(String(40), nullable=False)  # book_appointment | book_lab | share_report | caregiver_access | confirm_medicine
    summary_text: Mapped[str] = mapped_column(Text, nullable=False)
    payload_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False, index=True)  # pending | confirmed | rejected
    acted_by_caregiver: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class HumanHandoff(Base):
    __tablename__ = "human_handoffs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    reason: Mapped[str] = mapped_column(String(200), default="Patient requested human clinic coordinator")
    status: Mapped[str] = mapped_column(String(24), default="requested", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
