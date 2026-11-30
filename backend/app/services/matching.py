"""Smart Doctor Matching & Distinct 4-Option Voice Booking Engine.

Rules:
- Strictly clinic hours: 9:00 AM to 7:00 PM IST (UTC+05:30), Mon-Sat only (never night/Sunday).
- Ranks up to 4 DISTINCT options (deduplicated by BOTH doctor_id and slot_id):
  1. Earliest
  2. Best fit (specialty + language + distance)
  3. Lowest cost
  4. Same doctor (from patient's previous visit when available)
- Formats weekday + natural clinic time and spoken card readout in the patient's language (en/hi/ta/te).
"""

from __future__ import annotations

import math
import re
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Appointment, DoctorProfile, DoctorSlot, PatientProfile, User

IST = timezone(timedelta(hours=5, minutes=30))

WEEKDAYS_LOCAL = {
    "en": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    "hi": ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"],
    "ta": ["திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி", "ஞாயிறு"],
    "te": ["సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం", "ఆదివారం"],
}

RANK_LABELS_LOCAL = {
    "en": {
        "earliest": "Earliest",
        "best_fit": "Best fit",
        "lowest_cost": "Lowest cost",
        "same_doctor": "Same doctor",
    },
    "hi": {
        "earliest": "सबसे पहला समय",
        "best_fit": "सबसे सही मिलान",
        "lowest_cost": "सबसे कम फीस",
        "same_doctor": "आपके पुराने डॉक्टर",
    },
    "ta": {
        "earliest": "மிக விரைவான நேரம்",
        "best_fit": "சிறந்த பொருத்தம்",
        "lowest_cost": "குறைந்த கட்டணம்",
        "same_doctor": "உங்கள் பழைய மருத்துவர்",
    },
    "te": {
        "earliest": "త్వరగా లభించే స్లాట్",
        "best_fit": "ఉత్తమ ఎంపిక",
        "lowest_cost": "తక్కువ ఫీజు",
        "same_doctor": "మీ మునుపటి డాక్టర్",
    },
}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def is_clinic_hours_ist(dt: datetime) -> bool:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt_ist = dt.astimezone(IST)
    # Mon (0) through Sat (5), 9:00 AM through 6:59 PM IST (clinic closes at 7 PM)
    return dt_ist.weekday() < 6 and 9 <= dt_ist.hour < 19


def format_slot_localized(dt: datetime, lang: str = "en") -> tuple[str, str]:
    """Return (display_label, spoken_label) with weekday + natural time in the patient's language."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt_ist = dt.astimezone(IST)
    lang_code = lang if lang in WEEKDAYS_LOCAL else "en"
    weekday = WEEKDAYS_LOCAL[lang_code][dt_ist.weekday()]

    hour24 = dt_ist.hour
    minute = dt_ist.minute
    hour12 = hour24 % 12 or 12
    time_digits = f"{hour12}:{minute:02d}" if minute else f"{hour12}"
    ampm_en = "AM" if hour24 < 12 else "PM"

    if lang_code == "hi":
        period = "सुबह" if hour24 < 12 else ("दोपहर" if hour24 < 16 else "शाम")
        label = f"{weekday}, {period} {time_digits} बजे"
        return label, label
    if lang_code == "ta":
        period = "காலை" if hour24 < 12 else ("மதியம்" if hour24 < 16 else "மாலை")
        label = f"{weekday}, {period} {time_digits} மணி"
        return label, label
    if lang_code == "te":
        period = "ఉదయం" if hour24 < 12 else ("మధ్యాహ్నం" if hour24 < 16 else "సాయంత్రం")
        label = f"{weekday}, {period} {time_digits} గంటలకు"
        return label, label

    label = f"{weekday}, {time_digits} {ampm_en}"
    return label, label


def build_spoken_option_line(opt: dict[str, Any], lang: str = "en") -> str:
    n = opt["option_number"]
    rank_loc = opt.get("rank_label_local") or opt["rank_label"]
    doc = opt["doctor_name"]
    when = opt["spoken_slot"]
    fee = opt["fee"]

    if lang == "hi":
        return f"विकल्प {n}, {rank_loc}: {doc}, {when}, फीस {fee} रुपये।"
    if lang == "ta":
        return f"விருப்பம் {n}, {rank_loc}: {doc}, {when}, கட்டணம் {fee} ரூபாய்."
    if lang == "te":
        return f"ఎంపిక {n}, {rank_loc}: {doc}, {when}, ఫీజు {fee} రూపాయలు."
    return f"Option {n}, {rank_loc}: {doc}, {when}, fee {fee} rupees."


def build_four_options(
    db: Session,
    patient_user: User,
    recommended_specialty: str = "General Medicine",
    preferred_language: str | None = None,
) -> list[dict[str, Any]]:
    lang = preferred_language if preferred_language in WEEKDAYS_LOCAL else (patient_user.preferred_language or "en")
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_user.id))
    p_lat = profile.lat if profile else 12.9784
    p_lng = profile.lng if profile else 77.6408

    # Patient's previous completed/confirmed doctor for genuine "Same doctor"
    last_appt = db.scalar(
        select(Appointment)
        .where(Appointment.patient_id == patient_user.id)
        .order_by(Appointment.created_at.desc())
    )
    prev_doctor_id = last_appt.doctor_id if last_appt else None

    doctors = db.scalars(select(DoctorProfile)).all()
    if not doctors:
        return []

    now_utc = datetime.now(timezone.utc)
    candidates: list[dict[str, Any]] = []

    for doc in doctors:
        doc_user = db.get(User, doc.user_id)
        if not doc_user:
            continue
        slots = db.scalars(
            select(DoctorSlot)
            .where(DoctorSlot.doctor_id == doc.id, DoctorSlot.is_booked.is_(False))
            .order_by(DoctorSlot.start_time.asc())
        ).all()
        if not slots:
            continue

        dist = haversine_km(p_lat, p_lng, doc.lat, doc.lng)
        speaks_lang = lang in (doc.languages or [])
        spec_match = (
            recommended_specialty.lower() in doc.specialty.lower()
            or doc.specialty.lower() in recommended_specialty.lower()
        )

        for slot in slots:
            start_dt = slot.start_time
            if start_dt.tzinfo is None:
                start_dt = start_dt.replace(tzinfo=timezone.utc)
            # Strictly future & Mon-Sat 9 AM - 7 PM IST clinic hours
            if start_dt <= now_utc or not is_clinic_hours_ist(start_dt):
                continue

            hours_away = max(0.0, (start_dt - now_utc).total_seconds() / 3600.0)
            fit_score = (
                (50 if spec_match else 12)
                + (38 if speaks_lang else 4)
                + max(0, 22 - dist * 2.4)
                + max(0, 10 - (doc.consultation_fee - 300) / 70.0)
                - min(10, hours_away * 0.12)
            )
            display_slot, spoken_slot = format_slot_localized(start_dt, lang)
            candidates.append(
                {
                    "slot_id": slot.id,
                    "doctor_id": doc.id,
                    "doctor_name": doc_user.name,
                    "specialty": doc.specialty,
                    "clinic_name": doc.clinic_name,
                    "clinic_location": doc.clinic_location,
                    "languages": doc.languages or ["en"],
                    "speaks_patient_language": speaks_lang,
                    "spec_match": spec_match,
                    "distance_km": dist,
                    "fee": doc.consultation_fee,
                    "start_time": start_dt.isoformat(),
                    "slot_label": display_slot,
                    "spoken_slot": spoken_slot,
                    "fit_score": round(fit_score, 1),
                    "is_same_doctor": doc.id == prev_doctor_id,
                    "_start_dt": start_dt,
                }
            )

    if not candidates:
        return []

    # Prefer doctors in the matched specialty for Earliest/Best fit/Lowest cost when >= 3 exist
    spec_candidates = [c for c in candidates if c["spec_match"]]
    primary_pool = spec_candidates if len({c["doctor_id"] for c in spec_candidates}) >= 3 else candidates

    used_doctor_ids: set[str] = set()
    used_slot_ids: set[str] = set()

    def pick_distinct(sorted_list: list[dict[str, Any]], allow_same_doctor_diff_slot: bool = False) -> dict[str, Any] | None:
        # First pass: strictly distinct doctor_id AND slot_id
        for item in sorted_list:
            if item["doctor_id"] not in used_doctor_ids and item["slot_id"] not in used_slot_ids:
                used_doctor_ids.add(item["doctor_id"])
                used_slot_ids.add(item["slot_id"])
                return dict(item)
        # Optional second pass only if fewer than 4 distinct doctors exist in the entire clinic
        if allow_same_doctor_diff_slot:
            for item in sorted_list:
                if item["slot_id"] not in used_slot_ids:
                    used_slot_ids.add(item["slot_id"])
                    return dict(item)
        return None

    # Reserve Same Doctor first ONLY for checking its identity, OR pick in priority order so
    # "Same doctor" genuinely gets the patient's prior physician whenever they have an open slot!
    same_doc_candidates = sorted(
        [c for c in candidates if c["is_same_doctor"]],
        key=lambda c: c["_start_dt"],
    )
    reserved_same_doc_id = same_doc_candidates[0]["doctor_id"] if same_doc_candidates else None

    def exclude_reserved(pool: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not reserved_same_doc_id:
            return pool
        without = [c for c in pool if c["doctor_id"] != reserved_same_doc_id]
        return without if len({c["doctor_id"] for c in without}) >= 3 else pool

    rank_pool = exclude_reserved(primary_pool)
    fallback_pool = exclude_reserved(candidates)

    chosen: list[dict[str, Any]] = []
    local_ranks = RANK_LABELS_LOCAL.get(lang, RANK_LABELS_LOCAL["en"])

    # 1. Earliest slot
    earliest = pick_distinct(sorted(rank_pool, key=lambda c: (c["_start_dt"], c["distance_km"]))) or pick_distinct(
        sorted(fallback_pool, key=lambda c: c["_start_dt"])
    )
    if earliest:
        earliest["rank_key"] = "earliest"
        earliest["rank_label"] = "Earliest"
        earliest["rank_label_local"] = local_ranks["earliest"]
        earliest["reason"] = f"{earliest['slot_label']} · {earliest['distance_km']} km"
        chosen.append(earliest)

    # 2. Best fit (specialty + language + distance)
    best_fit = pick_distinct(sorted(rank_pool, key=lambda c: (-c["fit_score"], c["_start_dt"]))) or pick_distinct(
        sorted(fallback_pool, key=lambda c: (-c["fit_score"], c["_start_dt"]))
    )
    if best_fit:
        best_fit["rank_key"] = "best_fit"
        best_fit["rank_label"] = "Best fit"
        best_fit["rank_label_local"] = local_ranks["best_fit"]
        best_fit["reason"] = (
            f"{best_fit['specialty']} · speaks your language · {best_fit['distance_km']} km"
            if best_fit["speaks_patient_language"]
            else f"{best_fit['specialty']} · {best_fit['distance_km']} km"
        )
        chosen.append(best_fit)

    # 3. Lowest cost
    lowest_cost = pick_distinct(
        sorted(rank_pool, key=lambda c: (c["fee"], c["distance_km"], c["_start_dt"]))
    ) or pick_distinct(sorted(fallback_pool, key=lambda c: (c["fee"], c["distance_km"], c["_start_dt"])))
    if lowest_cost:
        lowest_cost["rank_key"] = "lowest_cost"
        lowest_cost["rank_label"] = "Lowest cost"
        lowest_cost["rank_label_local"] = local_ranks["lowest_cost"]
        lowest_cost["reason"] = f"₹{lowest_cost['fee']} · {lowest_cost['distance_km']} km"
        chosen.append(lowest_cost)

    # 4. Same doctor (previous visit physician, or distinct nearby continuity doctor)
    same_doc = None
    if same_doc_candidates:
        same_doc = pick_distinct(same_doc_candidates, allow_same_doctor_diff_slot=False)
    if not same_doc:
        continuity_pool = sorted(
            candidates,
            key=lambda c: (
                0 if c["is_same_doctor"] else 1,
                0 if c["spec_match"] else 1,
                0 if c["speaks_patient_language"] else 1,
                c["distance_km"],
                c["_start_dt"],
            ),
        )
        same_doc = pick_distinct(continuity_pool, allow_same_doctor_diff_slot=False)
    if same_doc:
        same_doc["rank_key"] = "same_doctor"
        same_doc["rank_label"] = "Same doctor"
        same_doc["rank_label_local"] = local_ranks["same_doctor"]
        same_doc["reason"] = (
            f"Your previous doctor · {same_doc['distance_km']} km"
            if same_doc["is_same_doctor"]
            else f"Nearby continuity doctor · {same_doc['distance_km']} km"
        )
        chosen.append(same_doc)

    for idx, opt in enumerate(chosen, start=1):
        opt["option_number"] = idx
        opt["spoken_line"] = build_spoken_option_line(opt, lang)
        opt.pop("_start_dt", None)
        opt.pop("spec_match", None)

    return chosen


def _clean_spoken(text: str) -> str:
    """Strip punctuation & trailing full stops that Wispr Flow desktop dictation appends."""
    cleaned = re.sub(r"[.,!?;:।\"'()\[\]{}]+", " ", (text or "").lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def parse_spoken_option_index(text: str) -> int | None:
    """Parse spoken option choice ('the second one', 'option 2', 'dusra', 'rendavathu', 'randavadi') -> 1..4."""
    low = _clean_spoken(text)
    # Check 2, 3, 4 before 1 so "the second one" / "the third one" / "the fourth one" never match "one" -> 1
    patterns = [
        (2, r"\b(2|second|two|best\s*fit|option\s*2|doosra|dusra|rendavadhu|irandavadhu|rendavathu|randavadi|randavathu|randavadhu|rendava)\b|दूसरा|இரண்டாவது|ரெண்டாவது|రెండవ"),
        (3, r"\b(3|third|three|lowest|cheapest|option\s*3|teesra|tisra|moondravadhu|moonavadhu|moonavathu|moodava)\b|तीसरा|மூன்றாவது|మూడవ"),
        (4, r"\b(4|fourth|four|same\s*doctor|option\s*4|chautha|naangavadhu|naalavadhu|naalavathu|naalugava)\b|चौथा|நான்காவது|నాలుగవ"),
        (1, r"\b(1|first|earliest|option\s*1|number\s*one|pehla|pehle|mudhal|muthal|modati)\b|^one$|पहला|முதல்|ஒன்றாவது|మొదటి"),
    ]
    for idx, pat in patterns:
        if re.search(pat, low, flags=re.IGNORECASE):
            return idx
    return None


def parse_spoken_confirmation(text: str) -> str | None:
    """Return 'yes', 'no', or None across English, Hindi, Tamil, and Telugu (punctuation-tolerant)."""
    low = _clean_spoken(text)
    if re.search(
        r"\b(no|nope|nah|cancel|stop|don'?t|wrong|nahi|nahin|na|mat|illai|illa|vendam|venda|kadu|kaadu|vaddu|oddu)\b|नहीं|मत|இல்லை|வேண்டாம்|కాదు|వద్దు",
        low,
        flags=re.IGNORECASE,
    ):
        return "no"
    if re.search(
        r"\b(yes|yeah|yep|yup|confirm|book\s*it|go\s*ahead|sure|okay|ok|please\s*do|haan|ha|han|ji|hanji|theek\s*hai|pakka|kar\s*do|aama|aamaam|ama|sari|seri|avunu|aunu|sare)\b|हाँ|हां|जी|ठीक है|ஆமா|ஆமாம்|சரி|అవును|సరే",
        low,
        flags=re.IGNORECASE,
    ):
        return "yes"
    return None
