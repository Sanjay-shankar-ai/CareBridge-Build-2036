"""Idempotent seed script & sample lab report generator for CareBridge Voice.

Creates:
- 12 distinct doctors (4 each across General Medicine, Cardiology, Endocrinology)
  with varied fees (₹300–₹900), languages (en/hi/ta/te), and neighborhood distances
- Strictly daytime clinic-hour slots (9:00 AM–7:00 PM IST, Mon–Sat, never night/Sunday)
- 3 nearby labs with transparent test prices & morning/afternoon slots
- 1 primary patient (Lakshmi Devi) with consented caregiver (Arjun Verma) & a prior visit with Dr. Ananya Iyer
- 3 additional clinic patients across drop-off funnel stages for the Doctor Dashboard
- Sample lab report PDFs & PNG in backend/seed_assets/
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageDraw
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .database import Base, SessionLocal, engine
from .models import (
    Appointment,
    DoctorProfile,
    DoctorSlot,
    EscalationEvent,
    FollowUpTask,
    Journey,
    Lab,
    LabBooking,
    LabReport,
    PatientProfile,
    SymptomIntake,
    TestOrder,
    User,
)
from .security import encrypt_bytes, encrypt_json, encrypt_str, hash_password
from .services import report_insights

IST = timezone(timedelta(hours=5, minutes=30))


def _upcoming_clinic_slots_utc(slot_specs: list[tuple[int, int, int]]) -> list[datetime]:
    """Generate future clinic-hour slots strictly within 9:00 AM–6:30 PM IST, Mon–Sat.

    slot_specs: list of (working_day_offset_from_today, hour_ist, minute_ist)
    """
    now_ist = datetime.now(IST)
    # Build ordered list of upcoming Mon–Sat dates starting today (if still clinic hours left) or next working day
    working_days: list[datetime] = []
    cursor = now_ist.replace(hour=9, minute=0, second=0, microsecond=0)
    while len(working_days) < 10:
        if cursor.weekday() < 6:  # Mon..Sat
            working_days.append(cursor)
        cursor += timedelta(days=1)

    result: list[datetime] = []
    for day_idx, hr, mn in slot_specs:
        # Clamp strictly to 9:00..18:30 IST
        hr = max(9, min(18, hr))
        target_day = working_days[min(day_idx, len(working_days) - 1)]
        candidate_ist = target_day.replace(hour=hr, minute=mn, second=0, microsecond=0)
        # If today's time already passed (or within next 30 mins), bump to next working day
        if candidate_ist <= now_ist + timedelta(minutes=30):
            next_idx = min(day_idx + 1, len(working_days) - 1)
            candidate_ist = working_days[next_idx].replace(hour=hr, minute=mn, second=0, microsecond=0)
        result.append(candidate_ist.astimezone(timezone.utc))
    return result


def generate_sample_report_files() -> dict[str, Path]:
    assets_dir = settings.seed_assets_dir
    normal_pdf = assets_dir / "sample_lab_report.pdf"
    critical_pdf = assets_dir / "sample_critical_report.pdf"
    normal_png = assets_dir / "sample_lab_report.png"

    # Always write the full 15-value Complete Health Panel sample PDF so Vision extraction & demos match the dashboard
    c = canvas.Canvas(str(normal_pdf), pagesize=A4)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(50, 795, "PRANA DIAGNOSTICS & PATHOLOGY LAB")
    c.setFont("Helvetica", 9.5)
    c.drawString(50, 780, "Indiranagar 100ft Road, Bengaluru | NABL Accredited | Complete Health Panel")
    c.line(50, 772, 545, 772)

    c.setFont("Helvetica-Bold", 10.5)
    c.drawString(50, 752, "Patient: Lakshmi Devi (68F)    |    Referred by: Dr. Ananya Iyer")
    c.setFont("Helvetica", 9.5)
    c.drawString(50, 736, "Report Title: Complete Health Panel    |    Sample: Fasting Venous Blood    |    Status: Final")

    c.setFont("Helvetica-Bold", 10)
    c.drawString(50, 708, "Test Name")
    c.drawString(265, 708, "Observed Value")
    c.drawString(395, 708, "Reference Range")
    c.line(50, 702, 545, 702)

    enriched_sample = report_insights.enrich_values(
        report_insights.build_panel_values(report_insights.SAMPLE_CURRENT_VALUES)
    )
    y = 682
    c.setFont("Helvetica", 9.5)
    for row in enriched_sample:
        tag = ""
        if row["status"] == "attention":
            tag = "  [LOW - ATTENTION]" if row.get("direction") == "low" else "  [HIGH - ATTENTION]"
        elif row["status"] == "slightly_off":
            tag = "  [SLIGHTLY LOW]" if row.get("direction") == "low" else "  [SLIGHTLY HIGH]"
        else:
            tag = "  [NORMAL]"
        unit_safe = (row.get("unit") or "").replace("µ", "u")
        ref_safe = (row.get("ref_range_text") or "").replace("µ", "u")
        c.drawString(50, y, row["name"])
        c.drawString(265, y, f"{row['value']} {unit_safe}{tag}".strip())
        c.drawString(395, y, ref_safe)
        y -= 28

    c.line(50, y + 10, 545, y + 10)
    c.setFont("Helvetica-Oblique", 9)
    c.drawString(50, y - 8, "Summary: 12 normal, 2 slightly off (Fasting Glucose, LDL), 1 needs attention (Hemoglobin). Discuss with your physician.")
    c.save()

    if not critical_pdf.exists():
        c = canvas.Canvas(str(critical_pdf), pagesize=A4)
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, 780, "PRANA DIAGNOSTICS - URGENT ELECTROLYTE PANEL")
        c.setFont("Helvetica", 10)
        c.drawString(50, 762, "Indiranagar 100ft Road, Bengaluru | CRITICAL VALUE ALERT")
        c.line(50, 752, 540, 752)

        c.setFont("Helvetica-Bold", 11)
        c.drawString(50, 730, "Patient: Lakshmi Devi (68F)    |    Referred by: Dr. Rajeshwar Rao")
        c.drawString(50, 675, "Test Name")
        c.drawString(260, 675, "Observed Value")
        c.drawString(390, 675, "Reference Range")
        c.line(50, 668, 540, 668)

        rows = [
            ("Serum Potassium (K+)", "6.4 mEq/L  [CRITICAL HIGH]", "3.5 - 5.1 mEq/L"),
            ("Hemoglobin (Hb)", "10.8 g/dL  [LOW]", "12.0 - 15.0 g/dL"),
            ("Fasting Blood Glucose", "102 mg/dL  [SLIGHTLY HIGH]", "70 - 100 mg/dL"),
        ]
        y = 645
        c.setFont("Helvetica", 11)
        for name, val, ref in rows:
            c.drawString(50, y, name)
            c.drawString(260, y, val)
            c.drawString(390, y, ref)
            y -= 28

        c.setFont("Helvetica-Bold", 10)
        c.drawString(50, 515, "CRITICAL ALERT: Serum Potassium > 6.0 mEq/L requires immediate physician contact.")
        c.save()

    img = Image.new("RGB", (920, 740), color=(248, 245, 236))
    draw = ImageDraw.Draw(img)
    draw.rectangle([28, 28, 892, 712], outline=(74, 90, 42), width=3)
    lines = [
        "PRANA DIAGNOSTICS — COMPLETE HEALTH PANEL",
        "Patient: Lakshmi Devi (68F) | Doctor: Dr. Ananya Iyer",
        "--------------------------------------------------------------------",
        "Hemoglobin (Hb)          :  10.6 g/dL     (Ref: 12.0 - 15.0)  [ATTENTION]",
        "Fasting Blood Glucose    :  104 mg/dL     (Ref: 70 - 100)     [SLIGHTLY HIGH]",
        "LDL Cholesterol          :  108 mg/dL     (Ref: < 100)        [SLIGHTLY HIGH]",
        "HbA1c                    :  5.5 %         (Ref: 4.0 - 5.6)    [NORMAL]",
        "Total Cholesterol        :  186 mg/dL     (Ref: < 200)        [NORMAL]",
        "HDL Cholesterol          :  52 mg/dL      (Ref: > 40)         [NORMAL]",
        "Triglycerides            :  132 mg/dL     (Ref: < 150)        [NORMAL]",
        "SGPT (ALT) / SGOT (AST)  :  28 / 26 U/L   (Ref: 7 - 40)       [NORMAL]",
        "Serum Creatinine         :  0.9 mg/dL     (Ref: 0.6 - 1.1)    [NORMAL]",
        "TSH (Thyroid)            :  2.6 mIU/L     (Ref: 0.4 - 4.2)    [NORMAL]",
        "--------------------------------------------------------------------",
        "12 normal, 2 slightly off, 1 needs attention. Please review with your doctor.",
    ]
    y = 55
    for line in lines:
        draw.text((58, y), line, fill=(36, 36, 30))
        y += 42
    img.save(str(normal_png))

    return {
        "normal_pdf": normal_pdf,
        "critical_pdf": critical_pdf,
        "normal_png": normal_png,
    }


def seed_database(db: Session | None = None) -> None:
    Base.metadata.create_all(bind=engine)
    assets = generate_sample_report_files()

    own_session = db is None
    if own_session:
        db = SessionLocal()

    try:
        # Check if already seeded
        if db.scalar(select(User).where(User.phone == "9845022222")):
            return

        now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)

        # --- 12 SEEDED DOCTORS (4 per common specialty, ₹300–₹900, varied languages & distances) ---
        doctors_spec = [
            # General Medicine (4 doctors)
            {
                "name": "Dr. Ananya Iyer",
                "phone": "9845022222",
                "specialty": "General Medicine",
                "languages": ["en", "ta", "hi"],
                "clinic_name": "Olive Grove Family Clinic",
                "clinic_location": "Indiranagar 100ft Rd, Bengaluru",
                "lat": 12.9789,
                "lng": 77.6412,
                "fee": 500,
                "reg": "KMC-64219",
                "bio": "14 years caring for seniors and families in general medicine.",
                "slots": [(0, 11, 30), (0, 16, 30), (1, 10, 30), (1, 15, 30), (2, 11, 0), (3, 10, 0)],
            },
            {
                "name": "Dr. Karthik Subramanian",
                "phone": "9845022225",
                "specialty": "General Medicine",
                "languages": ["en", "ta", "te"],
                "clinic_name": "Green Banyan Neighborhood Clinic",
                "clinic_location": "Ulsoor Lake Rd, Bengaluru",
                "lat": 12.9818,
                "lng": 77.6260,
                "fee": 300,
                "reg": "KMC-68112",
                "bio": "Community physician offering affordable primary care in Tamil, Telugu, and English.",
                "slots": [(0, 11, 0), (0, 17, 0), (1, 10, 0), (1, 16, 0), (2, 10, 30), (3, 15, 0)],
            },
            {
                "name": "Dr. Meera Kulkarni",
                "phone": "9845022226",
                "specialty": "General Medicine",
                "languages": ["en", "hi", "ta"],
                "clinic_name": "Courtyard Health Clinic",
                "clinic_location": "Domlur 2nd Stage, Bengaluru",
                "lat": 12.9610,
                "lng": 77.6387,
                "fee": 650,
                "reg": "KMC-60341",
                "bio": "Internal medicine specialist focusing on preventive senior wellness.",
                "slots": [(0, 9, 30), (0, 14, 0), (1, 9, 30), (1, 14, 30), (2, 9, 30), (3, 11, 30)],
            },
            {
                "name": "Dr. Vikramaditya Nair",
                "phone": "9845022227",
                "specialty": "General Medicine",
                "languages": ["en", "hi", "te"],
                "clinic_name": "Residency Care Clinic",
                "clinic_location": "Richmond Town, Bengaluru",
                "lat": 12.9665,
                "lng": 77.6068,
                "fee": 750,
                "reg": "KMC-55910",
                "bio": "Senior internal medicine doctor for complex chronic and multi-symptom care.",
                "slots": [(0, 10, 0), (0, 15, 0), (1, 11, 0), (2, 10, 0), (2, 16, 0), (3, 14, 0)],
            },
            # Cardiology (4 doctors)
            {
                "name": "Dr. Rajeshwar Rao",
                "phone": "9845022223",
                "specialty": "Cardiology",
                "languages": ["en", "te", "hi"],
                "clinic_name": "Banyan Heart & Internal Care",
                "clinic_location": "Koramangala 4th Block, Bengaluru",
                "lat": 12.9352,
                "lng": 77.6245,
                "fee": 800,
                "reg": "KMC-51804",
                "bio": "Senior cardiologist specializing in hypertension and preventive heart health.",
                "slots": [(0, 10, 30), (0, 16, 0), (1, 11, 0), (1, 17, 0), (2, 10, 30), (3, 16, 0)],
            },
            {
                "name": "Dr. Senthil Kumar",
                "phone": "9845022228",
                "specialty": "Cardiology",
                "languages": ["en", "ta", "hi"],
                "clinic_name": "Lotus Heart Clinic",
                "clinic_location": "Indiranagar 12th Main, Bengaluru",
                "lat": 12.9712,
                "lng": 77.6442,
                "fee": 650,
                "reg": "KMC-59401",
                "bio": "Non-invasive cardiologist caring for blood pressure, dizziness, and heart rhythm.",
                "slots": [(0, 9, 30), (0, 15, 0), (1, 10, 0), (1, 15, 30), (2, 11, 0), (3, 10, 0)],
            },
            {
                "name": "Dr. Farhan Ahmed",
                "phone": "9845022229",
                "specialty": "Cardiology",
                "languages": ["en", "hi"],
                "clinic_name": "Community Heart Care",
                "clinic_location": "Frazer Town, Bengaluru",
                "lat": 12.9970,
                "lng": 77.6140,
                "fee": 450,
                "reg": "KMC-66208",
                "bio": "Accessible cardiac care and ECG review for families and elders.",
                "slots": [(0, 11, 30), (0, 17, 30), (1, 10, 30), (1, 16, 30), (2, 14, 0), (3, 11, 0)],
            },
            {
                "name": "Dr. Nandini Murthy",
                "phone": "9845022230",
                "specialty": "Cardiology",
                "languages": ["en", "ta", "te", "hi"],
                "clinic_name": "Sandalwood Cardiac Center",
                "clinic_location": "Malleshwaram, Bengaluru",
                "lat": 13.0031,
                "lng": 77.5643,
                "fee": 900,
                "reg": "KMC-48120",
                "bio": "Consultant cardiologist with 20 years of clinical heart care.",
                "slots": [(0, 14, 30), (1, 9, 30), (1, 14, 0), (2, 9, 30), (2, 15, 30), (3, 10, 30)],
            },
            # Endocrinology (4 doctors)
            {
                "name": "Dr. Kavita Deshmukh",
                "phone": "9845022224",
                "specialty": "Endocrinology",
                "languages": ["en", "hi"],
                "clinic_name": "Saffron Leaf Diabetes & Thyroid Clinic",
                "clinic_location": "HSR Layout, Bengaluru",
                "lat": 12.9116,
                "lng": 77.6389,
                "fee": 650,
                "reg": "KMC-73190",
                "bio": "Patient-centered care for diabetes, thyroid balance, and women's health.",
                "slots": [(0, 10, 0), (0, 16, 0), (1, 11, 0), (1, 16, 30), (2, 10, 0), (3, 15, 0)],
            },
            {
                "name": "Dr. Aravind Swaminathan",
                "phone": "9845022231",
                "specialty": "Endocrinology",
                "languages": ["en", "ta", "hi"],
                "clinic_name": "Peepal Tree Endocrine Care",
                "clinic_location": "Indiranagar CMH Rd, Bengaluru",
                "lat": 12.9805,
                "lng": 77.6355,
                "fee": 550,
                "reg": "KMC-70441",
                "bio": "Diabetes, HbA1c, and thyroid specialist fluent in Tamil, Hindi, and English.",
                "slots": [(0, 9, 30), (0, 14, 30), (1, 9, 30), (1, 15, 0), (2, 11, 0), (3, 9, 30)],
            },
            {
                "name": "Dr. Padmavathi Reddy",
                "phone": "9845022232",
                "specialty": "Endocrinology",
                "languages": ["en", "te", "hi"],
                "clinic_name": "Deccan Sugar & Thyroid Clinic",
                "clinic_location": "Koramangala 6th Block, Bengaluru",
                "lat": 12.9401,
                "lng": 77.6211,
                "fee": 350,
                "reg": "KMC-74815",
                "bio": "Affordable ongoing diabetes & thyroid consultations in Telugu, Hindi, and English.",
                "slots": [(0, 11, 0), (0, 17, 0), (1, 10, 30), (1, 16, 0), (2, 10, 30), (3, 14, 30)],
            },
            {
                "name": "Dr. Shalini Banerjee",
                "phone": "9845022233",
                "specialty": "Endocrinology",
                "languages": ["en", "hi", "ta"],
                "clinic_name": "Meadow Endocrine Studio",
                "clinic_location": "Whitefield Main Rd, Bengaluru",
                "lat": 12.9698,
                "lng": 77.7499,
                "fee": 850,
                "reg": "KMC-61290",
                "bio": "Comprehensive hormonal, bone, and metabolic health specialist.",
                "slots": [(0, 15, 0), (1, 10, 0), (1, 17, 30), (2, 11, 30), (2, 16, 30), (3, 10, 0)],
            },
        ]

        doctor_profiles: list[DoctorProfile] = []
        for d in doctors_spec:
            doc_user = User(
                role="doctor",
                name=d["name"],
                phone=d["phone"],
                password_hash=hash_password("doctor123"),
                preferred_language=d["languages"][0],
                consent_accepted_at=now,
            )
            db.add(doc_user)
            db.flush()

            doc_prof = DoctorProfile(
                user_id=doc_user.id,
                specialty=d["specialty"],
                languages=d["languages"],
                clinic_name=d["clinic_name"],
                clinic_location=d["clinic_location"],
                lat=d["lat"],
                lng=d["lng"],
                consultation_fee=d["fee"],
                registration_number=d["reg"],
                bio=d["bio"],
            )
            db.add(doc_prof)
            db.flush()
            doctor_profiles.append(doc_prof)

            for start_utc in _upcoming_clinic_slots_utc(d["slots"]):
                db.add(
                    DoctorSlot(
                        doctor_id=doc_prof.id,
                        start_time=start_utc,
                        end_time=start_utc + timedelta(minutes=30),
                        is_booked=False,
                    )
                )

        # --- 3 SEEDED LABS WITH PRICES & MORNING/AFTERNOON SLOTS ---
        labs_spec = [
            {
                "name": "Prana Diagnostics",
                "location": "100ft Road, Indiranagar",
                "distance_km": 1.1,
                "home_collection": True,
                "prices": {
                    "Complete Blood Count (CBC)": 380,
                    "CBC + Hemoglobin": 380,
                    "HbA1c": 480,
                    "Fasting Blood Glucose": 140,
                    "Lipid Profile": 620,
                    "Thyroid Panel (TSH)": 420,
                    "Serum Electrolytes": 450,
                    "ECG": 350,
                    "default": 420,
                },
                "slots": ["Tomorrow 9:00 AM (Home / Walk-in)", "Tomorrow 10:30 AM", "Tomorrow 4:00 PM"],
            },
            {
                "name": "GreenLeaf Pathology",
                "location": "CMH Road, Indiranagar",
                "distance_km": 1.8,
                "home_collection": True,
                "prices": {
                    "Complete Blood Count (CBC)": 320,
                    "CBC + Hemoglobin": 320,
                    "HbA1c": 440,
                    "Fasting Blood Glucose": 110,
                    "Lipid Profile": 560,
                    "Thyroid Panel (TSH)": 380,
                    "Serum Electrolytes": 400,
                    "ECG": 300,
                    "default": 360,
                },
                "slots": ["Tomorrow 9:30 AM (Fasting Slot)", "Tomorrow 11:00 AM", "Tomorrow 5:00 PM"],
            },
            {
                "name": "Sahyadri Lab Care",
                "location": "Koramangala 4th Block",
                "distance_km": 3.4,
                "home_collection": True,
                "prices": {
                    "Complete Blood Count (CBC)": 420,
                    "CBC + Hemoglobin": 420,
                    "HbA1c": 520,
                    "Fasting Blood Glucose": 150,
                    "Lipid Profile": 650,
                    "Thyroid Panel (TSH)": 460,
                    "Serum Electrolytes": 490,
                    "ECG": 380,
                    "default": 460,
                },
                "slots": ["Tomorrow 10:00 AM", "Tomorrow 12:00 PM", "Day After 9:30 AM"],
            },
        ]
        labs: list[Lab] = []
        for l in labs_spec:
            lab = Lab(
                name=l["name"],
                location=l["location"],
                distance_km=l["distance_km"],
                home_collection=l["home_collection"],
                prices_json=l["prices"],
                available_slots_json=l["slots"],
            )
            db.add(lab)
            labs.append(lab)
        db.flush()

        # --- PRIMARY DEMO PATIENT WITH CAREGIVER (Lakshmi Devi) ---
        lakshmi = User(
            role="patient",
            name="Lakshmi Devi",
            phone="9845011111",
            password_hash=hash_password("patient123"),
            preferred_language="en",
            consent_accepted_at=None,  # First-use Consent screen on first login
        )
        db.add(lakshmi)
        db.flush()

        db.add(
            PatientProfile(
                user_id=lakshmi.id,
                age=68,
                area_name="Indiranagar, Bengaluru",
                lat=12.9784,
                lng=77.6408,
                caregiver_name="Arjun Verma (Son)",
                caregiver_phone="9845099999",
                caregiver_consent_granted=True,
                medical_history_enc=encrypt_str("Mild hypertension (5 years), occasional anemia"),
                medications_enc=encrypt_str("Amlodipine 5mg once daily after breakfast"),
            )
        )

        lakshmi_journey = Journey(
            patient_id=lakshmi.id,
            stage="intake",
            detected_language="en",
            has_red_flag=False,
        )
        db.add(lakshmi_journey)
        db.flush()

        # Previous completed visit with Dr. Ananya Iyer so "Same doctor" option is genuinely meaningful
        past_slot_ist = (datetime.now(IST) - timedelta(days=14)).replace(hour=10, minute=30, second=0, microsecond=0)
        past_slot = DoctorSlot(
            doctor_id=doctor_profiles[0].id,
            start_time=past_slot_ist.astimezone(timezone.utc),
            end_time=(past_slot_ist + timedelta(minutes=30)).astimezone(timezone.utc),
            is_booked=True,
        )
        db.add(past_slot)
        db.flush()

        past_brief = {
            "patient_name": "Lakshmi Devi",
            "age": 68,
            "preferred_language": "hi",
            "chief_complaint": "Routine blood pressure review and mild morning tiredness",
            "onset": "2 weeks prior",
            "duration": "2 weeks",
            "severity": "mild",
            "related_symptoms": ["Mild fatigue on stairs"],
            "red_flags": [],
            "medical_history": "Mild hypertension (5 years)",
            "current_medications": "Amlodipine 5mg OD",
            "recommended_specialty": "General Medicine",
            "conversation_highlights": ["BP stable at home; advised CBC & sugar check."],
        }
        past_appt = Appointment(
            journey_id=lakshmi_journey.id,
            patient_id=lakshmi.id,
            doctor_id=doctor_profiles[0].id,
            slot_id=past_slot.id,
            option_rank_label="best_fit",
            fee=500,
            status="completed",
            pre_visit_brief_enc=encrypt_json(past_brief),
            post_visit_notes_enc=encrypt_str(
                "Continue Amlodipine 5mg daily. Complete CBC + Fasting Glucose test this week and review with report."
            ),
            voice_recap_enc=encrypt_json(
                {
                    "spoken_recap": "Dr. Ananya advised continuing your daily Amlodipine 5mg tablet after breakfast and completing your CBC blood test this week.",
                    "detailed_recap": "1. Continue Amlodipine 5mg once daily after breakfast.\n2. Complete CBC + Hemoglobin blood test.\n3. Upload report for voice explanation and follow-up.",
                    "action_items": [
                        "Take Amlodipine 5mg daily after breakfast",
                        "Book CBC + Hemoglobin lab slot",
                        "Upload lab report to CareBridge",
                    ],
                }
            ),
            confirmed_by_voice_at=now - timedelta(days=14),
        )
        db.add(past_appt)
        db.flush()

        lakshmi_order = TestOrder(
            journey_id=lakshmi_journey.id,
            appointment_id=past_appt.id,
            doctor_id=doctor_profiles[0].id,
            patient_id=lakshmi.id,
            test_name="CBC + Hemoglobin",
            urgency="soon",
            prep_instructions="Fast for 8 to 10 hours overnight; plain water is okay.",
            plain_explanation_enc=encrypt_json(
                {
                    "spoken_why": "Dr. Ananya ordered a CBC and Hemoglobin check to see if low iron could be behind your tiredness. Fast for 8 to 10 hours overnight; plain water is fine.",
                    "prep_summary": "Fast 8–10 hours overnight; plain water is fine.",
                }
            ),
            status="ordered",
        )
        db.add(lakshmi_order)
        db.flush()

        # --- SEEDED LAB REPORT HISTORY FOR LAKSHMI (6m ago, 3m ago, and today's full 15-value panel) ---
        sample_pdf_bytes = assets["normal_pdf"].read_bytes()
        lakshmi_reports_spec = [
            (
                "seed_lakshmi_6m.enc",
                "baseline_health_panel_6m.pdf",
                "Complete Health Panel",
                "GreenLeaf Pathology",
                "Dr. Ananya Iyer",
                now - timedelta(days=182),
                report_insights.SAMPLE_PRIOR_6M_VALUES,
                None,
                [],
            ),
            (
                "seed_lakshmi_3m.enc",
                "quarterly_health_panel_3m.pdf",
                "Complete Health Panel",
                "Prana Diagnostics",
                "Dr. Ananya Iyer",
                now - timedelta(days=91),
                report_insights.SAMPLE_PRIOR_3M_VALUES,
                None,
                [],
            ),
            (
                "seed_lakshmi_latest.enc",
                "complete_health_panel_latest.pdf",
                "Complete Health Panel",
                "Prana Diagnostics",
                "Dr. Ananya Iyer",
                now - timedelta(hours=2),
                report_insights.SAMPLE_CURRENT_VALUES,
                lakshmi_order.id,
                ["q_hemoglobin_low"],
            ),
        ]
        for enc_name, orig_name, test_type, lab_name, ordered_by, created_dt, val_map, order_id, brief_qs in lakshmi_reports_spec:
            r_path = settings.upload_dir / enc_name
            r_path.write_bytes(encrypt_bytes(sample_pdf_bytes))
            enriched_vals = report_insights.enrich_values(report_insights.build_panel_values(val_map))
            summary_en = report_insights.build_summary(enriched_vals, "en")
            qs_en = [q["text"] for q in report_insights.build_questions(enriched_vals, "en")]
            db.add(
                LabReport(
                    journey_id=lakshmi_journey.id,
                    test_order_id=order_id,
                    patient_id=lakshmi.id,
                    original_filename=orig_name,
                    mime_type="application/pdf",
                    encrypted_file_path=str(r_path),
                    extracted_values_enc=encrypt_json(
                        {
                            "test_type": test_type,
                            "lab_name": lab_name,
                            "ordered_by": ordered_by,
                            "report_date": created_dt.astimezone(IST).strftime("%d %b %Y"),
                            "values": enriched_vals,
                            "has_critical_values": False,
                            "critical_alert_reason": "",
                        }
                    ),
                    voice_explanation_enc=encrypt_str(summary_en),
                    questions_for_doctor_enc=encrypt_json(qs_en),
                    brief_questions_json=brief_qs,
                    has_critical_values=False,
                    critical_acknowledged_by_doctor=False,
                    shared_with_doctor=True,
                    created_at=created_dt,
                )
            )

        med_task = FollowUpTask(
            journey_id=lakshmi_journey.id,
            patient_id=lakshmi.id,
            task_type="medicine_taken",
            prompt_text="Did you take your morning Amlodipine 5mg tablet today?",
            due_at=now,
            status="pending",
            current_step=1,
            next_escalation_at=now + timedelta(hours=4),
        )
        db.add(med_task)
        db.flush()
        db.add(
            EscalationEvent(
                task_id=med_task.id,
                patient_id=lakshmi.id,
                step=1,
                channel="in_app_voice",
                status="delivered_in_app",
                provider_reference="SEED_INAPP_001",
            )
        )

        # --- ADDITIONAL CLINIC PATIENTS FOR DOCTOR DASHBOARD & DROP-OFF FUNNEL ---
        ramesh = User(
            role="patient",
            name="Ramesh Nair",
            phone="9845011112",
            password_hash=hash_password("patient123"),
            preferred_language="ta",
            consent_accepted_at=now - timedelta(days=3),
        )
        db.add(ramesh)
        db.flush()
        db.add(
            PatientProfile(
                user_id=ramesh.id,
                age=61,
                area_name="Ulsoor, Bengaluru",
                caregiver_name="Divya Nair (Daughter)",
                caregiver_phone="9845099991",
                caregiver_consent_granted=True,
                medical_history_enc=encrypt_str("Type 2 diabetes (4 years)"),
                medications_enc=encrypt_str("Metformin 500mg twice daily"),
            )
        )
        r_journey = Journey(
            patient_id=ramesh.id,
            stage="tests_ordered",
            detected_language="ta",
            last_activity_at=now - timedelta(days=2),
        )
        db.add(r_journey)
        db.flush()
        db.add(
            SymptomIntake(
                journey_id=r_journey.id,
                patient_id=ramesh.id,
                structured_summary_enc=encrypt_json(
                    {
                        "chief_complaint": "Tingling in feet and higher post-meal sugar readings",
                        "onset": "2 weeks ago",
                        "duration": "2 weeks",
                        "severity": "moderate",
                        "related_symptoms": ["Post-meal fatigue", "Mild thirst"],
                    }
                ),
                recommended_specialty="General Medicine",
                red_flags=[],
            )
        )
        r_slot_time = _upcoming_clinic_slots_utc([(0, 10, 0)])[0]
        r_slot = DoctorSlot(
            doctor_id=doctor_profiles[0].id,
            start_time=r_slot_time,
            end_time=r_slot_time + timedelta(minutes=30),
            is_booked=True,
        )
        db.add(r_slot)
        db.flush()
        r_appt = Appointment(
            journey_id=r_journey.id,
            patient_id=ramesh.id,
            doctor_id=doctor_profiles[0].id,
            slot_id=r_slot.id,
            option_rank_label="best_fit",
            fee=500,
            status="confirmed",
            pre_visit_brief_enc=encrypt_json(
                {
                    "patient_name": "Ramesh Nair",
                    "age": 61,
                    "preferred_language": "ta",
                    "chief_complaint": "Tingling in both feet for 2 weeks; home sugar 188 post-lunch",
                    "onset": "2 weeks ago",
                    "duration": "2 weeks",
                    "severity": "moderate",
                    "related_symptoms": ["Tingling in feet", "Increased thirst"],
                    "red_flags": [],
                    "medical_history": "Type 2 diabetes (4 years)",
                    "current_medications": "Metformin 500mg BD",
                    "recommended_specialty": "General Medicine",
                    "conversation_highlights": ["Spoke in Tamil; requested morning slot near Indiranagar."],
                }
            ),
            confirmed_by_voice_at=now - timedelta(days=2),
        )
        db.add(r_appt)
        db.flush()
        db.add(
            TestOrder(
                journey_id=r_journey.id,
                appointment_id=r_appt.id,
                doctor_id=doctor_profiles[0].id,
                patient_id=ramesh.id,
                test_name="HbA1c",
                urgency="soon",
                prep_instructions="No fasting required; can be taken any time of day.",
                plain_explanation_enc=encrypt_json(
                    {
                        "spoken_why": "HbA1c measures your 3-month average blood sugar so Dr. Ananya can see how well your tablets are working.",
                        "prep_summary": "No fasting needed.",
                    }
                ),
                status="ordered",
            )
        )

        # Savitri Amma: Lab booked, report not uploaded yet
        savitri = User(
            role="patient",
            name="Savitri Amma",
            phone="9845011113",
            password_hash=hash_password("patient123"),
            preferred_language="te",
            consent_accepted_at=now - timedelta(days=4),
        )
        db.add(savitri)
        db.flush()
        db.add(
            PatientProfile(
                user_id=savitri.id,
                age=72,
                area_name="Indiranagar, Bengaluru",
                caregiver_name="Kiran Reddy (Son)",
                caregiver_phone="9845099992",
                caregiver_consent_granted=True,
                medical_history_enc=encrypt_str("Hypothyroidism, mild knee osteoarthritis"),
                medications_enc=encrypt_str("Levothyroxine 50mcg early morning"),
            )
        )
        s_journey = Journey(
            patient_id=savitri.id,
            stage="lab_booked",
            detected_language="te",
            last_activity_at=now - timedelta(days=2),
        )
        db.add(s_journey)
        db.flush()
        s_order = TestOrder(
            journey_id=s_journey.id,
            doctor_id=doctor_profiles[0].id,
            patient_id=savitri.id,
            test_name="Thyroid Panel (TSH)",
            urgency="routine",
            prep_instructions="Take blood sample before your morning thyroid tablet.",
            plain_explanation_enc=encrypt_json(
                {"spoken_why": "Checks whether your current thyroid dose is balanced.", "prep_summary": "Before morning tablet."}
            ),
            status="lab_booked",
        )
        db.add(s_order)
        db.flush()
        db.add(
            LabBooking(
                test_order_id=s_order.id,
                lab_id=labs[0].id,
                patient_id=savitri.id,
                slot_label="Yesterday 9:30 AM",
                price=420,
                prep_reminder="Before morning thyroid tablet",
                confirmed_by_voice_at=now - timedelta(days=3),
                status="booked",
            )
        )

        # Deepak Sharma: Critical Potassium report uploaded, follow-up not booked yet
        deepak = User(
            role="patient",
            name="Deepak Sharma",
            phone="9845011114",
            password_hash=hash_password("patient123"),
            preferred_language="en",
            consent_accepted_at=now - timedelta(days=5),
        )
        db.add(deepak)
        db.flush()
        db.add(
            PatientProfile(
                user_id=deepak.id,
                age=58,
                area_name="Koramangala, Bengaluru",
                caregiver_name="Neha Sharma (Wife)",
                caregiver_phone="9845099993",
                caregiver_consent_granted=True,
                medical_history_enc=encrypt_str("Hypertension, chronic kidney monitoring"),
                medications_enc=encrypt_str("Telmisartan 40mg daily"),
            )
        )
        d_journey = Journey(
            patient_id=deepak.id,
            stage="report_uploaded",
            detected_language="en",
            has_red_flag=True,
            last_activity_at=now - timedelta(hours=5),
        )
        db.add(d_journey)
        db.flush()
        crit_bytes = assets["critical_pdf"].read_bytes()
        enc_path = settings.upload_dir / "seed_deepak_critical.enc"
        enc_path.write_bytes(encrypt_bytes(crit_bytes))

        deepak_vals = report_insights.enrich_values(
            [
                {
                    "name": "Serum Potassium",
                    "value": "6.4",
                    "unit": "mEq/L",
                    "ref_low": 3.5,
                    "ref_high": 5.1,
                    "ref_range_text": "3.5 - 5.1 mEq/L",
                    "status": "critical",
                },
                {
                    "name": "Hemoglobin",
                    "value": "10.8",
                    "unit": "g/dL",
                    "ref_low": 12.0,
                    "ref_high": 15.0,
                    "ref_range_text": "12.0 - 15.0 g/dL",
                    "status": "low",
                },
                {
                    "name": "Fasting Blood Glucose",
                    "value": "102",
                    "unit": "mg/dL",
                    "ref_low": 70.0,
                    "ref_high": 100.0,
                    "ref_range_text": "70 - 100 mg/dL",
                    "status": "high",
                },
            ]
        )
        db.add(
            LabReport(
                journey_id=d_journey.id,
                patient_id=deepak.id,
                original_filename="sample_critical_report.pdf",
                mime_type="application/pdf",
                encrypted_file_path=str(enc_path),
                extracted_values_enc=encrypt_json(
                    {
                        "test_type": "Urgent Electrolyte & Blood Panel",
                        "lab_name": "Prana Diagnostics",
                        "ordered_by": "Dr. Rajeshwar Rao",
                        "report_date": "Today",
                        "values": deepak_vals,
                        "has_critical_values": True,
                        "critical_alert_reason": "Serum Potassium 6.4 mEq/L is critically high (normal 3.5-5.1).",
                    }
                ),
                voice_explanation_enc=encrypt_str(
                    report_insights.build_summary(deepak_vals, "en")
                ),
                questions_for_doctor_enc=encrypt_json(
                    [q["text"] for q in report_insights.build_questions(deepak_vals, "en")]
                ),
                brief_questions_json=["q_potassium_urgent"],
                has_critical_values=True,
                critical_acknowledged_by_doctor=False,
            )
        )

        db.commit()
    finally:
        if own_session:
            db.close()


if __name__ == "__main__":
    seed_database()
    print("CareBridge database seeded cleanly with 12 doctors & clinic-hours slots.")
