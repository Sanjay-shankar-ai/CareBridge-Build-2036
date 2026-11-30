from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import DoctorProfile, Journey, PatientProfile, User
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


class PatientRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=32)
    password: str = Field(min_length=4, max_length=128)
    preferred_language: str = Field(default="en")
    caregiver_phone: str | None = None
    caregiver_name: str | None = None


class DoctorRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=32)
    password: str = Field(min_length=4, max_length=128)
    specialty: str = Field(min_length=2, max_length=100)
    languages: list[str] = Field(default_factory=lambda: ["en"])
    clinic_location: str = Field(min_length=2, max_length=200)
    consultation_fee: int = Field(default=500, ge=50, le=20000)
    registration_number: str = Field(min_length=2, max_length=80)


class LoginRequest(BaseModel):
    phone: str
    password: str
    role: str | None = None


class ConsentRequest(BaseModel):
    accepted: bool = True
    caregiver_consent: bool = False


class CaregiverUpdateRequest(BaseModel):
    caregiver_name: str | None = None
    caregiver_phone: str | None = None
    caregiver_consent_granted: bool = False


def serialize_user(db: Session, user: User) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": user.id,
        "role": user.role,
        "name": user.name,
        "phone": user.phone,
        "preferred_language": user.preferred_language,
        "consent_accepted_at": user.consent_accepted_at.isoformat() if user.consent_accepted_at else None,
    }
    if user.role == "patient":
        prof = db.scalar(select(PatientProfile).where(PatientProfile.user_id == user.id))
        if prof:
            data.update(
                {
                    "age": prof.age,
                    "area_name": prof.area_name,
                    "caregiver_name": prof.caregiver_name,
                    "caregiver_phone": prof.caregiver_phone,
                    "caregiver_consent_granted": prof.caregiver_consent_granted,
                }
            )
    elif user.role == "doctor":
        doc = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == user.id))
        if doc:
            data.update(
                {
                    "doctor_profile_id": doc.id,
                    "specialty": doc.specialty,
                    "languages": doc.languages,
                    "clinic_name": doc.clinic_name,
                    "clinic_location": doc.clinic_location,
                    "consultation_fee": doc.consultation_fee,
                    "registration_number": doc.registration_number,
                }
            )
    return data


@router.post("/register/patient")
def register_patient(body: PatientRegisterRequest, db: Session = Depends(get_db)):
    phone = body.phone.strip()
    if db.scalar(select(User).where(User.phone == phone)):
        raise HTTPException(status_code=400, detail="An account with this phone number already exists.")

    lang = body.preferred_language if body.preferred_language in {"en", "hi", "ta", "te"} else "en"
    user = User(
        role="patient",
        name=body.name.strip(),
        phone=phone,
        password_hash=hash_password(body.password),
        preferred_language=lang,
        consent_accepted_at=None,
    )
    db.add(user)
    db.flush()

    db.add(
        PatientProfile(
            user_id=user.id,
            caregiver_phone=body.caregiver_phone.strip() if body.caregiver_phone else None,
            caregiver_name=body.caregiver_name.strip() if body.caregiver_name else None,
            caregiver_consent_granted=False,
        )
    )
    db.add(Journey(patient_id=user.id, stage="intake", detected_language=lang))
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post("/register/doctor")
def register_doctor(body: DoctorRegisterRequest, db: Session = Depends(get_db)):
    phone = body.phone.strip()
    if db.scalar(select(User).where(User.phone == phone)):
        raise HTTPException(status_code=400, detail="An account with this phone number already exists.")

    langs = [l for l in body.languages if l in {"en", "hi", "ta", "te"}] or ["en"]
    user = User(
        role="doctor",
        name=body.name.strip(),
        phone=phone,
        password_hash=hash_password(body.password),
        preferred_language=langs[0],
        consent_accepted_at=None,
    )
    db.add(user)
    db.flush()

    db.add(
        DoctorProfile(
            user_id=user.id,
            specialty=body.specialty.strip(),
            languages=langs,
            clinic_name=f"{body.name.strip()} Clinic",
            clinic_location=body.clinic_location.strip(),
            consultation_fee=body.consultation_fee,
            registration_number=body.registration_number.strip(),
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.phone == body.phone.strip()))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid phone number or password.")
    if body.role and user.role != body.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This phone belongs to a {user.role} account. Switch tabs to sign in.",
        )
    token = create_access_token(user.id, user.role)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user(db, user)


@router.post("/consent")
def accept_consent(
    body: ConsentRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.accepted:
        raise HTTPException(status_code=400, detail="Consent is required to use CareBridge.")
    user.consent_accepted_at = datetime.now(timezone.utc)
    if user.role == "patient":
        prof = db.scalar(select(PatientProfile).where(PatientProfile.user_id == user.id))
        if prof:
            prof.caregiver_consent_granted = bool(body.caregiver_consent)
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(db, user)}


@router.post("/caregiver-settings")
def update_caregiver_settings(
    body: CaregiverUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patient accounts can update caregiver consent.")
    prof = db.scalar(select(PatientProfile).where(PatientProfile.user_id == user.id))
    if not prof:
        prof = PatientProfile(user_id=user.id)
        db.add(prof)
    if body.caregiver_name is not None:
        prof.caregiver_name = body.caregiver_name.strip() or None
    if body.caregiver_phone is not None:
        prof.caregiver_phone = body.caregiver_phone.strip() or None
    prof.caregiver_consent_granted = bool(body.caregiver_consent_granted)
    db.commit()
    return {"user": serialize_user(db, user)}
