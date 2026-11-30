"""Structured lab report insights for the CareBridge Report Dashboard.

- Canonical catalog of common tests (panel, local-language names, plain-language explanations)
- Deterministic status grading: normal / slightly_off / attention / critical (unit-safe critical checks)
- Range bar geometry, trends vs earlier reports, questions for the doctor, next steps
- Multilingual (en / hi / ta / te) summaries & spoken lines, and a printable PDF summary

Never diagnoses: explains values relative to their reference range only.
"""

from __future__ import annotations

import io
import re
from datetime import datetime, timedelta, timezone
from typing import Any
from xml.sax.saxutils import escape

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Appointment, DoctorProfile, LabReport, TestOrder, User
from ..security import decrypt_json, decrypt_str

IST = timezone(timedelta(hours=5, minutes=30))
LANGS = ("en", "hi", "ta", "te")
PANEL_ORDER = ["Blood count", "Sugar", "Lipids", "Liver", "Kidney", "Thyroid", "Other"]
SEVERITY = {"normal": 0, "slightly_off": 1, "attention": 2, "critical": 3}
KEY_TREND_KEYS = ["hemoglobin", "fasting_glucose", "ldl", "tsh"]


def _lang(lang: str | None) -> str:
    return lang if lang in LANGS else "en"


# ---------------------------------------------------------------------------
# Canonical test catalog
# ---------------------------------------------------------------------------

TEST_CATALOG: dict[str, dict[str, Any]] = {
    "hba1c": {
        "pattern": r"hba1c|glycated|\ba1c\b",
        "name": "HbA1c",
        "panel": "Sugar",
        "unit": "%",
        "low": 4.0,
        "high": 5.6,
        "crit_low": None,
        "crit_high": 14.0,
        "specialty": "Endocrinology",
        "local": {"hi": "एचबीए1सी (3 महीने की औसत शुगर)", "ta": "HbA1c (3 மாத சராசரி சர்க்கரை)", "te": "HbA1c (3 నెలల సగటు షుగర్)"},
        "desc": {
            "en": "HbA1c shows your average blood sugar over the last three months.",
            "hi": "एचबीए1सी पिछले तीन महीनों की औसत शुगर बताता है।",
            "ta": "HbA1c கடந்த மூன்று மாதங்களின் சராசரி இரத்த சர்க்கரையைக் காட்டுகிறது.",
            "te": "HbA1c గత మూడు నెలల సగటు రక్తంలో షుగర్‌ను చూపిస్తుంది.",
        },
    },
    "ldl": {
        "pattern": r"\bldl\b|low density",
        "name": "LDL Cholesterol",
        "panel": "Lipids",
        "unit": "mg/dL",
        "low": None,
        "high": 100.0,
        "crit_low": None,
        "crit_high": None,
        "specialty": "Cardiology",
        "local": {"hi": "एलडीएल (खराब कोलेस्ट्रॉल)", "ta": "எல்டிஎல் (கெட்ட கொழுப்பு)", "te": "ఎల్‌డీఎల్ (చెడు కొలెస్ట్రాల్)"},
        "desc": {
            "en": "LDL is often called 'bad' cholesterol; higher levels can slowly build up in blood vessels.",
            "hi": "एलडीएल को 'खराब' कोलेस्ट्रॉल कहते हैं; ज़्यादा होने पर यह धीरे-धीरे नसों में जम सकता है।",
            "ta": "எல்டிஎல் 'கெட்ட' கொழுப்பு எனப்படுகிறது; அதிகமானால் காலப்போக்கில் இரத்தக் குழாய்களில் படியலாம்.",
            "te": "ఎల్‌డీఎల్‌ను 'చెడు' కొలెస్ట్రాల్ అంటారు; ఎక్కువైతే కాలక్రమేణా రక్తనాళాల్లో పేరుకుపోవచ్చు.",
        },
    },
    "hdl": {
        "pattern": r"\bhdl\b|high density",
        "name": "HDL Cholesterol",
        "panel": "Lipids",
        "unit": "mg/dL",
        "low": 40.0,
        "high": None,
        "crit_low": None,
        "crit_high": None,
        "specialty": "Cardiology",
        "local": {"hi": "एचडीएल (अच्छा कोलेस्ट्रॉल)", "ta": "எச்டிஎல் (நல்ல கொழுப்பு)", "te": "హెచ్‌డీఎల్ (మంచి కొలెస్ట్రాల్)"},
        "desc": {
            "en": "HDL is 'good' cholesterol that helps clear extra cholesterol from your blood.",
            "hi": "एचडीएल 'अच्छा' कोलेस्ट्रॉल है जो खून से अतिरिक्त कोलेस्ट्रॉल हटाने में मदद करता है।",
            "ta": "எச்டிஎல் 'நல்ல' கொழுப்பு; இது இரத்தத்திலிருந்து அதிகப்படியான கொழுப்பை அகற்ற உதவுகிறது.",
            "te": "హెచ్‌డీఎల్ 'మంచి' కొలెస్ట్రాల్; ఇది రక్తం నుండి అదనపు కొలెస్ట్రాల్‌ను తొలగించడంలో సహాయపడుతుంది.",
        },
    },
    "total_cholesterol": {
        "pattern": r"total cholesterol|cholesterol,?\s*total|^cholesterol$|serum cholesterol",
        "name": "Total Cholesterol",
        "panel": "Lipids",
        "unit": "mg/dL",
        "low": None,
        "high": 200.0,
        "crit_low": None,
        "crit_high": None,
        "specialty": "Cardiology",
        "local": {"hi": "कुल कोलेस्ट्रॉल", "ta": "மொத்த கொலஸ்ட்ரால்", "te": "మొత్తం కొలెస్ట్రాల్"},
        "desc": {
            "en": "Total cholesterol is the overall amount of a fat-like substance in your blood.",
            "hi": "कुल कोलेस्ट्रॉल खून में चर्बी जैसे पदार्थ की कुल मात्रा है।",
            "ta": "மொத்த கொலஸ்ட்ரால் என்பது இரத்தத்தில் உள்ள கொழுப்பு போன்ற பொருளின் மொத்த அளவு.",
            "te": "మొత్తం కొలెస్ట్రాల్ అంటే రక్తంలో ఉన్న కొవ్వు లాంటి పదార్థం మొత్తం.",
        },
    },
    "triglycerides": {
        "pattern": r"triglyceride",
        "name": "Triglycerides",
        "panel": "Lipids",
        "unit": "mg/dL",
        "low": None,
        "high": 150.0,
        "crit_low": None,
        "crit_high": 1000.0,
        "specialty": "Cardiology",
        "local": {"hi": "ट्राइग्लिसराइड्स", "ta": "ட்ரைகிளிசரைடுகள்", "te": "ట్రైగ్లిజరైడ్స్"},
        "desc": {
            "en": "Triglycerides are a type of fat in the blood that rises with sugary and fried foods.",
            "hi": "ट्राइग्लिसराइड्स खून में एक तरह की चर्बी है जो मीठा और तला खाना खाने से बढ़ती है।",
            "ta": "ட்ரைகிளிசரைடுகள் இரத்தத்தில் உள்ள ஒரு வகை கொழுப்பு; இனிப்பு மற்றும் வறுத்த உணவால் அதிகரிக்கும்.",
            "te": "ట్రైగ్లిజరైడ్స్ రక్తంలోని ఒక రకమైన కొవ్వు; తీపి, వేయించిన ఆహారంతో పెరుగుతుంది.",
        },
    },
    "rbc": {
        "pattern": r"\brbc\b|red blood cell|red cell count|erythrocyte",
        "name": "RBC Count",
        "panel": "Blood count",
        "unit": "million/µL",
        "low": 3.8,
        "high": 4.8,
        "crit_low": None,
        "crit_high": None,
        "specialty": "General Medicine",
        "local": {"hi": "लाल रक्त कोशिकाएँ", "ta": "சிவப்பு இரத்த அணுக்கள்", "te": "ఎర్ర రక్త కణాలు"},
        "desc": {
            "en": "Red blood cells carry hemoglobin. This count shows how many you have.",
            "hi": "लाल रक्त कोशिकाएँ हीमोग्लोबिन को ले जाती हैं। यह बताता है कि ये कितनी हैं।",
            "ta": "சிவப்பு இரத்த அணுக்கள் ஹீமோகுளோபினைச் சுமக்கின்றன. இது அவற்றின் எண்ணிக்கையைக் காட்டுகிறது.",
            "te": "ఎర్ర రక్త కణాలు హిమోగ్లోబిన్‌ను మోస్తాయి. ఇవి ఎన్ని ఉన్నాయో ఇది చూపిస్తుంది.",
        },
    },
    "wbc": {
        "pattern": r"\bwbc\b|white blood cell|leucocyte|leukocyte|total leu",
        "name": "WBC Count",
        "panel": "Blood count",
        "unit": "/µL",
        "low": 4000.0,
        "high": 11000.0,
        "crit_low": 2000.0,
        "crit_high": 30000.0,
        "specialty": "General Medicine",
        "local": {"hi": "सफेद रक्त कोशिकाएँ", "ta": "வெள்ளை இரத்த அணுக்கள்", "te": "తెల్ల రక్త కణాలు"},
        "desc": {
            "en": "White blood cells help your body fight infections.",
            "hi": "सफेद रक्त कोशिकाएँ शरीर को संक्रमण से लड़ने में मदद करती हैं।",
            "ta": "வெள்ளை இரத்த அணுக்கள் தொற்றுகளை எதிர்த்துப் போராட உடலுக்கு உதவுகின்றன.",
            "te": "తెల్ల రక్త కణాలు ఇన్ఫెక్షన్లతో పోరాడటానికి శరీరానికి సహాయపడతాయి.",
        },
    },
    "platelets": {
        "pattern": r"platelet",
        "name": "Platelet Count",
        "panel": "Blood count",
        "unit": "/µL",
        "low": 150000.0,
        "high": 410000.0,
        "crit_low": 50000.0,
        "crit_high": 1000000.0,
        "specialty": "General Medicine",
        "local": {"hi": "प्लेटलेट्स", "ta": "தட்டணுக்கள்", "te": "ప్లేట్‌లెట్లు"},
        "desc": {
            "en": "Platelets help your blood clot and stop bleeding.",
            "hi": "प्लेटलेट्स खून को जमने और खून बहना रोकने में मदद करते हैं।",
            "ta": "தட்டணுக்கள் இரத்தம் உறைந்து இரத்தப்போக்கு நிற்க உதவுகின்றன.",
            "te": "ప్లేట్‌లెట్లు రక్తం గడ్డకట్టి రక్తస్రావం ఆగడానికి సహాయపడతాయి.",
        },
    },
    "mcv": {
        "pattern": r"\bmcv\b|mean corpuscular volume",
        "name": "MCV",
        "panel": "Blood count",
        "unit": "fL",
        "low": 80.0,
        "high": 100.0,
        "crit_low": None,
        "crit_high": None,
        "specialty": "General Medicine",
        "local": {"hi": "एमसीवी (लाल कोशिका का आकार)", "ta": "எம்.சி.வி (சிவப்பணு அளவு)", "te": "ఎంసీవీ (ఎర్ర కణ పరిమాణం)"},
        "desc": {
            "en": "MCV shows the average size of your red blood cells, which can hint at iron or vitamin levels.",
            "hi": "एमसीवी लाल रक्त कोशिकाओं का औसत आकार बताता है, जिससे आयरन या विटामिन का संकेत मिलता है।",
            "ta": "எம்.சி.வி சிவப்பணுக்களின் சராசரி அளவைக் காட்டுகிறது; இது இரும்பு அல்லது வைட்டமின் நிலையைக் குறிக்கலாம்.",
            "te": "ఎంసీవీ ఎర్ర రక్త కణాల సగటు పరిమాణాన్ని చూపిస్తుంది; ఇది ఐరన్ లేదా విటమిన్ స్థాయిలను సూచించవచ్చు.",
        },
    },
    "fasting_glucose": {
        "pattern": r"fasting.*(glucose|sugar)|glucose.*fasting|\bfbs\b|blood glucose|blood sugar",
        "name": "Fasting Blood Glucose",
        "panel": "Sugar",
        "unit": "mg/dL",
        "low": 70.0,
        "high": 100.0,
        "crit_low": 54.0,
        "crit_high": 400.0,
        "specialty": "Endocrinology",
        "local": {"hi": "खाली पेट शुगर", "ta": "வெறும் வயிற்று சர்க்கரை", "te": "పరగడుపు షుగర్"},
        "desc": {
            "en": "Fasting sugar is your blood sugar after not eating overnight.",
            "hi": "खाली पेट शुगर रात भर कुछ न खाने के बाद खून में शुगर का स्तर है।",
            "ta": "வெறும் வயிற்று சர்க்கரை என்பது இரவு முழுவதும் சாப்பிடாமல் இருந்த பின் உள்ள இரத்த சர்க்கரை அளவு.",
            "te": "పరగడుపు షుగర్ అంటే రాత్రంతా ఏమీ తినకుండా ఉన్న తర్వాత రక్తంలో షుగర్ స్థాయి.",
        },
    },
    "sgpt": {
        "pattern": r"sgpt|\balt\b|alanine",
        "name": "SGPT (ALT)",
        "panel": "Liver",
        "unit": "U/L",
        "low": 7.0,
        "high": 40.0,
        "crit_low": None,
        "crit_high": 1000.0,
        "specialty": "General Medicine",
        "local": {"hi": "एसजीपीटी (लिवर एंजाइम)", "ta": "எஸ்ஜிபிடி (கல்லீரல் நொதி)", "te": "ఎస్‌జీపీటీ (లివర్ ఎంజైమ్)"},
        "desc": {
            "en": "SGPT is a liver enzyme; it shows how well your liver is working.",
            "hi": "एसजीपीटी लिवर का एक एंजाइम है; यह बताता है कि लिवर कितना ठीक काम कर रहा है।",
            "ta": "எஸ்ஜிபிடி ஒரு கல்லீரல் நொதி; கல்லீரல் எவ்வளவு நன்றாக வேலை செய்கிறது என்பதைக் காட்டுகிறது.",
            "te": "ఎస్‌జీపీటీ ఒక లివర్ ఎంజైమ్; లివర్ ఎంత బాగా పనిచేస్తుందో ఇది చూపిస్తుంది.",
        },
    },
    "sgot": {
        "pattern": r"sgot|\bast\b|aspartate",
        "name": "SGOT (AST)",
        "panel": "Liver",
        "unit": "U/L",
        "low": 8.0,
        "high": 40.0,
        "crit_low": None,
        "crit_high": 1000.0,
        "specialty": "General Medicine",
        "local": {"hi": "एसजीओटी (लिवर एंजाइम)", "ta": "எஸ்ஜிஓடி (கல்லீரல் நொதி)", "te": "ఎస్‌జీఓటీ (లివర్ ఎంజైమ్)"},
        "desc": {
            "en": "SGOT is another liver enzyme that also reflects liver and muscle health.",
            "hi": "एसजीओटी लिवर का एक और एंजाइम है जो लिवर और मांसपेशियों की सेहत दिखाता है।",
            "ta": "எஸ்ஜிஓடி மற்றொரு கல்லீரல் நொதி; கல்லீரல் மற்றும் தசை ஆரோக்கியத்தைக் காட்டுகிறது.",
            "te": "ఎస్‌జీఓటీ మరో లివర్ ఎంజైమ్; ఇది లివర్ మరియు కండరాల ఆరోగ్యాన్ని చూపిస్తుంది.",
        },
    },
    "creatinine": {
        "pattern": r"creatinine",
        "name": "Serum Creatinine",
        "panel": "Kidney",
        "unit": "mg/dL",
        "low": 0.6,
        "high": 1.1,
        "crit_low": None,
        "crit_high": 5.0,
        "specialty": "General Medicine",
        "local": {"hi": "क्रिएटिनिन (गुर्दे की जाँच)", "ta": "கிரியேட்டினின் (சிறுநீரக சோதனை)", "te": "క్రియాటినిన్ (కిడ్నీ పరీక్ష)"},
        "desc": {
            "en": "Creatinine shows how well your kidneys are filtering waste from your blood.",
            "hi": "क्रिएटिनिन बताता है कि गुर्दे खून से गंदगी कितनी अच्छी तरह छान रहे हैं।",
            "ta": "கிரியேட்டினின் சிறுநீரகங்கள் இரத்தத்திலிருந்து கழிவுகளை எவ்வளவு நன்றாக வடிகட்டுகின்றன என்பதைக் காட்டுகிறது.",
            "te": "క్రియాటినిన్ కిడ్నీలు రక్తం నుండి వ్యర్థాలను ఎంత బాగా వడపోస్తున్నాయో చూపిస్తుంది.",
        },
    },
    "urea": {
        "pattern": r"\burea\b|\bbun\b",
        "name": "Blood Urea",
        "panel": "Kidney",
        "unit": "mg/dL",
        "low": 15.0,
        "high": 40.0,
        "crit_low": None,
        "crit_high": 200.0,
        "specialty": "General Medicine",
        "local": {"hi": "यूरिया", "ta": "யூரியா", "te": "యూరియా"},
        "desc": {
            "en": "Urea is a waste product that your kidneys clear from the blood.",
            "hi": "यूरिया एक अपशिष्ट पदार्थ है जिसे गुर्दे खून से बाहर निकालते हैं।",
            "ta": "யூரியா சிறுநீரகங்களால் இரத்தத்திலிருந்து வெளியேற்றப்படும் ஒரு கழிவுப் பொருள்.",
            "te": "యూరియా కిడ్నీలు రక్తం నుండి బయటకు పంపే ఒక వ్యర్థ పదార్థం.",
        },
    },
    "potassium": {
        "pattern": r"potassium|\bk\+",
        "name": "Serum Potassium",
        "panel": "Kidney",
        "unit": "mEq/L",
        "low": 3.5,
        "high": 5.1,
        "crit_low": 2.8,
        "crit_high": 6.0,
        "specialty": "General Medicine",
        "local": {"hi": "पोटैशियम", "ta": "பொட்டாசியம்", "te": "పొటాషియం"},
        "desc": {
            "en": "Potassium is a mineral that keeps your heart and muscles working steadily.",
            "hi": "पोटैशियम एक खनिज है जो दिल और मांसपेशियों को ठीक से काम करने में मदद करता है।",
            "ta": "பொட்டாசியம் இதயமும் தசைகளும் சீராக இயங்க உதவும் ஒரு தாது.",
            "te": "పొటాషియం గుండె మరియు కండరాలు సరిగ్గా పనిచేయడానికి సహాయపడే ఖనిజం.",
        },
    },
    "tsh": {
        "pattern": r"\btsh\b|thyroid stimulating|thyroid",
        "name": "TSH (Thyroid)",
        "panel": "Thyroid",
        "unit": "mIU/L",
        "low": 0.4,
        "high": 4.2,
        "crit_low": None,
        "crit_high": 50.0,
        "specialty": "Endocrinology",
        "local": {"hi": "थायरॉइड (टीएसएच)", "ta": "தைராய்டு (TSH)", "te": "థైరాయిడ్ (TSH)"},
        "desc": {
            "en": "TSH shows how your thyroid gland is working, which affects energy and weight.",
            "hi": "टीएसएच बताता है कि थायरॉइड ग्रंथि कैसे काम कर रही है, जो ऊर्जा और वज़न पर असर डालती है।",
            "ta": "TSH தைராய்டு சுரப்பி எப்படி வேலை செய்கிறது என்பதைக் காட்டுகிறது; இது ஆற்றல் மற்றும் எடையைப் பாதிக்கும்.",
            "te": "TSH థైరాయిడ్ గ్రంథి ఎలా పనిచేస్తుందో చూపిస్తుంది; ఇది శక్తి మరియు బరువును ప్రభావితం చేస్తుంది.",
        },
    },
    "hemoglobin": {
        "pattern": r"ha?emoglobin|\bhb\b|\bhgb\b",
        "name": "Hemoglobin",
        "panel": "Blood count",
        "unit": "g/dL",
        "low": 12.0,
        "high": 15.0,
        "crit_low": 7.0,
        "crit_high": 20.0,
        "specialty": "General Medicine",
        "local": {"hi": "हीमोग्लोबिन", "ta": "ஹீமோகுளோபின்", "te": "హిమోగ్లోబిన్"},
        "desc": {
            "en": "Hemoglobin carries oxygen around your body. When it is low, you may feel tired, weak or dizzy.",
            "hi": "हीमोग्लोबिन शरीर में ऑक्सीजन पहुँचाता है। यह कम होने पर थकान, कमजोरी या चक्कर महसूस हो सकते हैं।",
            "ta": "ஹீமோகுளோபின் உடல் முழுவதும் ஆக்ஸிஜனை எடுத்துச் செல்கிறது. இது குறைவாக இருந்தால் சோர்வு, பலவீனம் அல்லது மயக்கம் வரலாம்.",
            "te": "హిమోగ్లోబిన్ శరీరమంతా ఆక్సిజన్‌ను తీసుకువెళ్తుంది. ఇది తక్కువగా ఉంటే అలసట, బలహీనత లేదా తల తిరగడం ఉండవచ్చు.",
        },
    },
}

# Specific patterns first so "HbA1c" never matches hemoglobin, "LDL cholesterol" never matches total cholesterol
CATALOG_MATCH_ORDER = [
    "hba1c", "ldl", "hdl", "total_cholesterol", "triglycerides", "rbc", "wbc", "platelets", "mcv",
    "fasting_glucose", "sgpt", "sgot", "creatinine", "urea", "potassium", "tsh", "hemoglobin",
]

# Full-panel sample report template (order = printed order in the sample PDF)
SAMPLE_PANEL_TEMPLATE = [
    ("hemoglobin", "Hemoglobin (Hb)", "g/dL", 12.0, 15.0, "12.0 - 15.0 g/dL"),
    ("rbc", "RBC Count", "million/µL", 3.8, 4.8, "3.8 - 4.8 million/µL"),
    ("wbc", "WBC Count (Total Leucocytes)", "/µL", 4000.0, 11000.0, "4000 - 11000 /µL"),
    ("platelets", "Platelet Count", "/µL", 150000.0, 410000.0, "150000 - 410000 /µL"),
    ("mcv", "MCV", "fL", 80.0, 100.0, "80 - 100 fL"),
    ("fasting_glucose", "Fasting Blood Glucose", "mg/dL", 70.0, 100.0, "70 - 100 mg/dL"),
    ("hba1c", "HbA1c (Glycated Hb)", "%", 4.0, 5.6, "4.0 - 5.6 %"),
    ("total_cholesterol", "Total Cholesterol", "mg/dL", None, 200.0, "< 200 mg/dL"),
    ("ldl", "LDL Cholesterol", "mg/dL", None, 100.0, "< 100 mg/dL"),
    ("hdl", "HDL Cholesterol", "mg/dL", 40.0, None, "> 40 mg/dL"),
    ("triglycerides", "Triglycerides", "mg/dL", None, 150.0, "< 150 mg/dL"),
    ("sgpt", "SGPT (ALT)", "U/L", 7.0, 40.0, "7 - 40 U/L"),
    ("sgot", "SGOT (AST)", "U/L", 8.0, 40.0, "8 - 40 U/L"),
    ("creatinine", "Serum Creatinine", "mg/dL", 0.6, 1.1, "0.6 - 1.1 mg/dL"),
    ("tsh", "TSH (Thyroid Stimulating Hormone)", "mIU/L", 0.4, 4.2, "0.4 - 4.2 mIU/L"),
]

# Today's sample: 12 normal, 2 slightly off (fasting sugar, LDL), 1 needs attention (hemoglobin), no emergency
SAMPLE_CURRENT_VALUES = {
    "hemoglobin": 10.6, "rbc": 4.1, "wbc": 7200, "platelets": 265000, "mcv": 82,
    "fasting_glucose": 104, "hba1c": 5.5, "total_cholesterol": 186, "ldl": 108, "hdl": 52,
    "triglycerides": 132, "sgpt": 28, "sgot": 26, "creatinine": 0.9, "tsh": 2.6,
}
SAMPLE_PRIOR_3M_VALUES = {
    "hemoglobin": 10.2, "rbc": 3.9, "wbc": 6800, "platelets": 248000, "mcv": 79,
    "fasting_glucose": 101, "hba1c": 5.6, "total_cholesterol": 192, "ldl": 112, "hdl": 49,
    "triglycerides": 141, "sgpt": 31, "sgot": 29, "creatinine": 0.9, "tsh": 2.8,
}
SAMPLE_PRIOR_6M_VALUES = {
    "hemoglobin": 9.8, "rbc": 3.7, "wbc": 7400, "platelets": 239000, "mcv": 77,
    "fasting_glucose": 98, "hba1c": 5.7, "total_cholesterol": 198, "ldl": 118, "hdl": 46,
    "triglycerides": 149, "sgpt": 33, "sgot": 30, "creatinine": 1.0, "tsh": 3.1,
}


def build_panel_values(values_by_key: dict[str, float]) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for key, name, unit, low, high, range_text in SAMPLE_PANEL_TEMPLATE:
        if key not in values_by_key:
            continue
        rows.append(
            {
                "key": key,
                "name": name,
                "value": _fmt_num(float(values_by_key[key])),
                "unit": unit,
                "ref_low": low,
                "ref_high": high,
                "ref_range_text": range_text,
            }
        )
    return rows


# ---------------------------------------------------------------------------
# Parsing & grading
# ---------------------------------------------------------------------------

def _fmt_num(x: float | None) -> str:
    if x is None:
        return ""
    if abs(x - round(x)) < 1e-9:
        return f"{int(round(x))}"
    return f"{x:g}"


def _num(v: Any) -> float | None:
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).replace(",", "").strip()
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    return float(m.group()) if m else None


def parse_ref_range(text: str) -> tuple[float | None, float | None]:
    if not text:
        return None, None
    t = text.replace(",", "")
    m = re.search(r"(-?\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(-?\d+(?:\.\d+)?)", t)
    if m:
        return float(m.group(1)), float(m.group(2))
    m = re.search(r"(?:<|≤|below|less than|up\s*to|upto)\s*=?\s*(\d+(?:\.\d+)?)", t, re.I)
    if m:
        return None, float(m.group(1))
    m = re.search(r"(?:>|≥|above|more than|greater than)\s*=?\s*(\d+(?:\.\d+)?)", t, re.I)
    if m:
        return float(m.group(1)), None
    return None, None


def match_test_key(name: str) -> str | None:
    low = (name or "").lower().strip()
    for key in CATALOG_MATCH_ORDER:
        if re.search(TEST_CATALOG[key]["pattern"], low):
            return key
    return None


def grade_value(
    value: float | None,
    low: float | None,
    high: float | None,
    crit_low: float | None = None,
    crit_high: float | None = None,
) -> tuple[str, str | None]:
    if value is None:
        return "normal", None
    if crit_low is not None and value < crit_low:
        return "critical", "low"
    if crit_high is not None and value > crit_high:
        return "critical", "high"
    if low is not None and low > 0 and value < low:
        dev = (low - value) / low
        return ("slightly_off" if dev <= 0.10 else "attention"), "low"
    if high is not None and high > 0 and value > high:
        dev = (value - high) / high
        return ("slightly_off" if dev <= 0.10 else "attention"), "high"
    return "normal", None


def _units_consistent(entry: dict[str, Any], low: float | None, high: float | None) -> bool:
    """Only apply catalog critical thresholds when the report's units match the catalog scale."""
    cat_low, cat_high = entry.get("low"), entry.get("high")
    if high and cat_high:
        ratio = high / cat_high
    elif low and cat_low:
        ratio = low / cat_low
    else:
        return True
    return 0.5 <= ratio <= 2.0


def _build_range_text(low: float | None, high: float | None, unit: str) -> str:
    u = f" {unit}" if unit else ""
    if low is not None and high is not None:
        return f"{_fmt_num(low)} - {_fmt_num(high)}{u}"
    if high is not None:
        return f"< {_fmt_num(high)}{u}"
    if low is not None:
        return f"> {_fmt_num(low)}{u}"
    return ""


def enrich_values(raw_values: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    """Normalize extracted values into the structured, panel-grouped, graded format."""
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for raw in raw_values or []:
        name = str(raw.get("name") or "").strip()
        if not name:
            continue
        key = raw.get("key") if raw.get("key") in TEST_CATALOG else match_test_key(name)
        entry = TEST_CATALOG.get(key) if key else None
        value_str = str(raw.get("value") if raw.get("value") is not None else "").strip()
        value_num = _num(value_str)
        unit = str(raw.get("unit") or (entry or {}).get("unit") or "").strip()

        low = _num(raw.get("ref_low"))
        high = _num(raw.get("ref_high"))
        if low is None and high is None:
            low, high = parse_ref_range(str(raw.get("ref_range_text") or ""))
        if low is not None and low == 0:
            low = None  # "< 100" style ranges sometimes arrive as 0 - 100

        used_catalog_range = False
        if low is None and high is None and entry:
            low, high = entry.get("low"), entry.get("high")
            used_catalog_range = True

        crit_low = crit_high = None
        if entry and (used_catalog_range or _units_consistent(entry, low, high)):
            crit_low, crit_high = entry.get("crit_low"), entry.get("crit_high")

        status, direction = grade_value(value_num, low, high, crit_low, crit_high)

        canonical_key = key or re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
        if canonical_key in seen:
            continue
        seen.add(canonical_key)

        out.append(
            {
                "key": canonical_key,
                "name": entry["name"] if entry else name,
                "value": value_str or _fmt_num(value_num),
                "value_num": value_num,
                "unit": unit,
                "ref_low": low,
                "ref_high": high,
                "ref_range_text": str(raw.get("ref_range_text") or "").strip() or _build_range_text(low, high, unit),
                "status": status,
                "direction": direction,
                "flag": direction or "normal",
                "panel": entry["panel"] if entry else "Other",
            }
        )
    return out


def ensure_enriched(values: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    values = values or []
    if values and all("panel" in v and v.get("status") in SEVERITY for v in values):
        return values
    return enrich_values(values)


# ---------------------------------------------------------------------------
# Localized phrasing
# ---------------------------------------------------------------------------

AND_WORD = {"en": " and ", "hi": " और ", "ta": " மற்றும் ", "te": " మరియు "}

RANGE_T = {
    "en": {"both": "{a} to {b}", "high": "up to {b}", "low": "{a} or more"},
    "hi": {"both": "{a} से {b}", "high": "{b} तक", "low": "{a} या ज़्यादा"},
    "ta": {"both": "{a} முதல் {b} வரை", "high": "{b} வரை", "low": "{a} அல்லது அதற்கு மேல்"},
    "te": {"both": "{a} నుండి {b} వరకు", "high": "{b} వరకు", "low": "{a} లేదా అంతకంటే ఎక్కువ"},
}

STATUS_SENTENCE_T = {
    "en": {
        "normal": "Your value is {value}{unit}, within the normal range ({range}).",
        "slight_low": "Your value is {value}{unit}, slightly below the normal range ({range}).",
        "slight_high": "Your value is {value}{unit}, slightly above the normal range ({range}).",
        "att_low": "Your value is {value}{unit}, below the normal range ({range}). It's worth discussing with your doctor.",
        "att_high": "Your value is {value}{unit}, above the normal range ({range}). It's worth discussing with your doctor.",
        "critical": "Your value is {value}{unit}, far outside the normal range ({range}). Please contact your doctor today.",
    },
    "hi": {
        "normal": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) में है।",
        "slight_low": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) से थोड़ा कम है।",
        "slight_high": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) से थोड़ा ज़्यादा है।",
        "att_low": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) से कम है। इसके बारे में डॉक्टर से बात करें।",
        "att_high": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) से ज़्यादा है। इसके बारे में डॉक्टर से बात करें।",
        "critical": "आपका मान {value}{unit} है, जो सामान्य सीमा ({range}) से बहुत बाहर है। कृपया आज ही डॉक्टर से संपर्क करें।",
    },
    "ta": {
        "normal": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பில் ({range}) உள்ளது.",
        "slight_low": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பை ({range}) விட சற்று குறைவு.",
        "slight_high": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பை ({range}) விட சற்று அதிகம்.",
        "att_low": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பை ({range}) விட குறைவு. இதைப் பற்றி மருத்துவரிடம் பேசுங்கள்.",
        "att_high": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பை ({range}) விட அதிகம். இதைப் பற்றி மருத்துவரிடம் பேசுங்கள்.",
        "critical": "உங்கள் அளவு {value}{unit}; இது சாதாரண வரம்பை ({range}) விட மிகவும் வேறுபட்டுள்ளது. இன்றே மருத்துவரைத் தொடர்பு கொள்ளுங்கள்.",
    },
    "te": {
        "normal": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధిలో ({range}) ఉంది.",
        "slight_low": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధి ({range}) కంటే కొంచెం తక్కువ.",
        "slight_high": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధి ({range}) కంటే కొంచెం ఎక్కువ.",
        "att_low": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధి ({range}) కంటే తక్కువ. దీని గురించి డాక్టర్‌తో మాట్లాడండి.",
        "att_high": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధి ({range}) కంటే ఎక్కువ. దీని గురించి డాక్టర్‌తో మాట్లాడండి.",
        "critical": "మీ విలువ {value}{unit}; ఇది సాధారణ పరిధి ({range}) కంటే చాలా దూరంగా ఉంది. దయచేసి ఈరోజే డాక్టర్‌ను సంప్రదించండి.",
    },
}

GENERIC_DESC = {
    "en": "This is one of the values measured in your report.",
    "hi": "यह आपकी रिपोर्ट में मापे गए मानों में से एक है।",
    "ta": "இது உங்கள் அறிக்கையில் அளவிடப்பட்ட மதிப்புகளில் ஒன்று.",
    "te": "ఇది మీ రిపోర్ట్‌లో కొలిచిన విలువలలో ఒకటి.",
}

SUMMARY_T = {
    "en": {
        "critical": "Important: {names} is far outside the normal range, and your doctor has been alerted. Please contact them today.",
        "all_normal": "Good news — all {total} of your results are within the normal range.",
        "most_normal": "{n} of your {total} results are within the normal range.",
        "att_low": "{name} is {value}, lower than the normal range of {range}, and needs attention.",
        "att_high": "{name} is {value}, higher than the normal range of {range}, and needs attention.",
        "slight": "Slightly outside the normal range: {names}.",
        "end": "I'm not a doctor, so please go over these results with your doctor.",
        "none": "I couldn't read clear values from this report. Please share it with your doctor or try a clearer photo.",
    },
    "hi": {
        "critical": "ज़रूरी: {names} सामान्य सीमा से बहुत बाहर है, और आपके डॉक्टर को सूचना भेज दी गई है। कृपया आज ही उनसे संपर्क करें।",
        "all_normal": "अच्छी खबर — आपकी सभी {total} जाँचें सामान्य सीमा में हैं।",
        "most_normal": "आपकी {total} जाँचों में से {n} सामान्य सीमा में हैं।",
        "att_low": "{name} {value} है, जो सामान्य सीमा ({range}) से कम है — इस पर ध्यान देने की ज़रूरत है।",
        "att_high": "{name} {value} है, जो सामान्य सीमा ({range}) से ज़्यादा है — इस पर ध्यान देने की ज़रूरत है।",
        "slight": "सामान्य सीमा से थोड़ा बाहर: {names}।",
        "end": "मैं डॉक्टर नहीं हूँ, इसलिए इन नतीजों को अपने डॉक्टर के साथ ज़रूर देखें।",
        "none": "मैं इस रिपोर्ट से साफ़ मान नहीं पढ़ पाई। कृपया इसे डॉक्टर को दिखाएँ या साफ़ फ़ोटो लें।",
    },
    "ta": {
        "critical": "முக்கியம்: {names} சாதாரண வரம்பை விட மிகவும் வேறுபட்டுள்ளது; உங்கள் மருத்துவருக்குத் தகவல் அனுப்பப்பட்டுள்ளது. இன்றே அவரைத் தொடர்பு கொள்ளுங்கள்.",
        "all_normal": "நல்ல செய்தி — உங்கள் {total} முடிவுகளும் சாதாரண வரம்பில் உள்ளன.",
        "most_normal": "உங்கள் {total} முடிவுகளில் {n} சாதாரண வரம்பில் உள்ளன.",
        "att_low": "{name} {value}; இது சாதாரண வரம்பை ({range}) விட குறைவு — கவனம் தேவை.",
        "att_high": "{name} {value}; இது சாதாரண வரம்பை ({range}) விட அதிகம் — கவனம் தேவை.",
        "slight": "சாதாரண வரம்பிலிருந்து சற்று விலகியவை: {names}.",
        "end": "நான் மருத்துவர் அல்ல; இந்த முடிவுகளை உங்கள் மருத்துவருடன் கலந்து பேசுங்கள்.",
        "none": "இந்த அறிக்கையிலிருந்து தெளிவான அளவுகளைப் படிக்க முடியவில்லை. மருத்துவரிடம் காட்டுங்கள் அல்லது தெளிவான புகைப்படம் எடுங்கள்.",
    },
    "te": {
        "critical": "ముఖ్యం: {names} సాధారణ పరిధికి చాలా దూరంగా ఉంది; మీ డాక్టర్‌కు సమాచారం పంపాము. దయచేసి ఈరోజే వారిని సంప్రదించండి.",
        "all_normal": "శుభవార్త — మీ {total} ఫలితాలూ సాధారణ పరిధిలో ఉన్నాయి.",
        "most_normal": "మీ {total} ఫలితాల్లో {n} సాధారణ పరిధిలో ఉన్నాయి.",
        "att_low": "{name} {value}; ఇది సాధారణ పరిధి ({range}) కంటే తక్కువ — దీనిపై శ్రద్ధ అవసరం.",
        "att_high": "{name} {value}; ఇది సాధారణ పరిధి ({range}) కంటే ఎక్కువ — దీనిపై శ్రద్ధ అవసరం.",
        "slight": "సాధారణ పరిధి నుండి కొంచెం దూరంగా ఉన్నవి: {names}.",
        "end": "నేను డాక్టర్‌ను కాను; ఈ ఫలితాలను మీ డాక్టర్‌తో చర్చించండి.",
        "none": "ఈ రిపోర్ట్ నుండి స్పష్టమైన విలువలు చదవలేకపోయాను. దయచేసి డాక్టర్‌కు చూపించండి లేదా స్పష్టమైన ఫోటో తీయండి.",
    },
}

COUNTS_T = {
    "en": ("{n} normal, {s} slightly off, {a} need attention", ", {c} critical"),
    "hi": ("{n} सामान्य, {s} थोड़ा बाहर, {a} पर ध्यान ज़रूरी", ", {c} गंभीर"),
    "ta": ("{n} சாதாரணம், {s} சற்று விலகல், {a} கவனம் தேவை", ", {c} அவசரம்"),
    "te": ("{n} సాధారణం, {s} కొంచెం తేడా, {a} శ్రద్ధ అవసరం", ", {c} అత్యవసరం"),
}

CRITICAL_MSG = {
    "en": "A value in this report needs urgent attention. Your doctor has been notified.",
    "hi": "इस रिपोर्ट में एक मान पर तुरंत ध्यान देने की ज़रूरत है। आपके डॉक्टर को सूचना भेज दी गई है।",
    "ta": "இந்த அறிக்கையில் ஒரு அளவுக்கு உடனடி கவனம் தேவை. உங்கள் மருத்துவருக்குத் தகவல் அனுப்பப்பட்டுள்ளது.",
    "te": "ఈ రిపోర్ట్‌లో ఒక విలువకు తక్షణ శ్రద్ధ అవసరం. మీ డాక్టర్‌కు సమాచారం పంపాము.",
}

DISCLAIMER = {
    "en": "I'm not a doctor. This explains your report; it does not diagnose.",
    "hi": "मैं डॉक्टर नहीं हूँ। यह आपकी रिपोर्ट समझाता है; यह कोई निदान नहीं करता।",
    "ta": "நான் மருத்துவர் அல்ல. இது உங்கள் அறிக்கையை விளக்குகிறது; நோயறிதல் செய்யாது.",
    "te": "నేను డాక్టర్‌ను కాను. ఇది మీ రిపోర్ట్‌ను వివరిస్తుంది; ఇది రోగనిర్ధారణ చేయదు.",
}

QUESTION_T = {
    "en": {
        "low": "My {name} is {value}, below the normal range. What could be causing this, and what should I do?",
        "high": "My {name} is {value}, above the normal range. Should I change my diet or routine, or repeat this test?",
        "urgent": "Should I come to the clinic today because of my {name} result?",
        "repeat": "When should I repeat these tests?",
        "meds": "Could any of my current medicines be affecting these results?",
        "keep": "Is there anything I should keep doing to stay in the normal range?",
    },
    "hi": {
        "low": "मेरा {name} {value} है, जो सामान्य से कम है। इसकी वजह क्या हो सकती है और मुझे क्या करना चाहिए?",
        "high": "मेरा {name} {value} है, जो सामान्य से ज़्यादा है। क्या मुझे खान-पान या दिनचर्या बदलनी चाहिए, या यह जाँच दोबारा करानी चाहिए?",
        "urgent": "क्या मुझे {name} की रिपोर्ट की वजह से आज ही क्लिनिक आना चाहिए?",
        "repeat": "मुझे ये जाँचें दोबारा कब करानी चाहिए?",
        "meds": "क्या मेरी चल रही दवाइयाँ इन नतीजों पर असर डाल रही हैं?",
        "keep": "सामान्य सीमा में बने रहने के लिए मुझे क्या करते रहना चाहिए?",
    },
    "ta": {
        "low": "என் {name} {value}, சாதாரணத்தை விட குறைவு. இதற்கு என்ன காரணமாக இருக்கலாம், நான் என்ன செய்ய வேண்டும்?",
        "high": "என் {name} {value}, சாதாரணத்தை விட அதிகம். உணவு அல்லது பழக்கங்களை மாற்ற வேண்டுமா, அல்லது இந்த சோதனையை மீண்டும் செய்ய வேண்டுமா?",
        "urgent": "என் {name} முடிவால் இன்றே கிளினிக்கிற்கு வர வேண்டுமா?",
        "repeat": "இந்த சோதனைகளை மீண்டும் எப்போது செய்ய வேண்டும்?",
        "meds": "நான் எடுக்கும் மருந்துகள் இந்த முடிவுகளைப் பாதிக்கின்றனவா?",
        "keep": "சாதாரண வரம்பில் தொடர நான் என்ன செய்ய வேண்டும்?",
    },
    "te": {
        "low": "నా {name} {value}, సాధారణం కంటే తక్కువ. దీనికి కారణం ఏమిటి, నేను ఏమి చేయాలి?",
        "high": "నా {name} {value}, సాధారణం కంటే ఎక్కువ. ఆహారం లేదా అలవాట్లు మార్చాలా, లేదా ఈ పరీక్ష మళ్ళీ చేయించాలా?",
        "urgent": "నా {name} ఫలితం వల్ల ఈరోజే క్లినిక్‌కు రావాలా?",
        "repeat": "ఈ పరీక్షలు మళ్ళీ ఎప్పుడు చేయించాలి?",
        "meds": "నేను వాడుతున్న మందులు ఈ ఫలితాలను ప్రభావితం చేస్తున్నాయా?",
        "keep": "సాధారణ పరిధిలో ఉండటానికి నేను ఏమి చేస్తూ ఉండాలి?",
    },
}

NEXT_STEP_T = {
    "en": {
        "call": "Call your doctor today about {names}.",
        "urgent_book": "Book an urgent review with your doctor.",
        "followup": "Book a follow-up visit in the next 1–2 weeks to go over {names}.",
        "repeat_attention": "Repeat the {names} test in about 4–6 weeks, or as your doctor advises.",
        "mention": "Mention {names} at your next routine visit.",
        "repeat_slight": "Repeat these tests in about 3 months.",
        "routine": "No action needed now — keep your routine check-up in 6–12 months.",
    },
    "hi": {
        "call": "{names} के बारे में आज ही अपने डॉक्टर को फ़ोन करें।",
        "urgent_book": "अपने डॉक्टर के साथ जल्दी जाँच का समय बुक करें।",
        "followup": "{names} पर बात करने के लिए अगले 1–2 हफ़्तों में फ़ॉलो-अप विज़िट बुक करें।",
        "repeat_attention": "लगभग 4–6 हफ़्तों में, या डॉक्टर की सलाह अनुसार, {names} की जाँच दोबारा कराएँ।",
        "mention": "अगली नियमित विज़िट में {names} के बारे में बताएँ।",
        "repeat_slight": "लगभग 3 महीने में ये जाँचें दोबारा कराएँ।",
        "routine": "अभी कुछ करने की ज़रूरत नहीं — 6–12 महीने में नियमित जाँच कराते रहें।",
    },
    "ta": {
        "call": "{names} பற்றி இன்றே உங்கள் மருத்துவரை அழையுங்கள்.",
        "urgent_book": "உங்கள் மருத்துவருடன் அவசர பரிசோதனை நேரத்தைப் பதிவு செய்யுங்கள்.",
        "followup": "{names} பற்றிப் பேச அடுத்த 1–2 வாரங்களில் மறுபரிசோதனை வருகையைப் பதிவு செய்யுங்கள்.",
        "repeat_attention": "சுமார் 4–6 வாரங்களில், அல்லது மருத்துவர் சொன்னபடி, {names} சோதனையை மீண்டும் செய்யுங்கள்.",
        "mention": "அடுத்த வழக்கமான வருகையில் {names} பற்றிச் சொல்லுங்கள்.",
        "repeat_slight": "சுமார் 3 மாதங்களில் இந்த சோதனைகளை மீண்டும் செய்யுங்கள்.",
        "routine": "இப்போது எதுவும் தேவையில்லை — 6–12 மாதங்களில் வழக்கமான பரிசோதனை செய்யுங்கள்.",
    },
    "te": {
        "call": "{names} గురించి ఈరోజే మీ డాక్టర్‌కు ఫోన్ చేయండి.",
        "urgent_book": "మీ డాక్టర్‌తో అత్యవసర సమీక్ష అపాయింట్‌మెంట్ బుక్ చేయండి.",
        "followup": "{names} గురించి మాట్లాడటానికి వచ్చే 1–2 వారాల్లో ఫాలో-అప్ విజిట్ బుక్ చేయండి.",
        "repeat_attention": "సుమారు 4–6 వారాల్లో, లేదా డాక్టర్ సూచన మేరకు, {names} పరీక్షను మళ్ళీ చేయించండి.",
        "mention": "తదుపరి సాధారణ విజిట్‌లో {names} గురించి చెప్పండి.",
        "repeat_slight": "సుమారు 3 నెలల్లో ఈ పరీక్షలు మళ్ళీ చేయించండి.",
        "routine": "ఇప్పుడు ఏమీ అవసరం లేదు — 6–12 నెలల్లో సాధారణ పరీక్ష చేయించుకోండి.",
    },
}

TREND_T = {
    "en": {
        "up": "{name} {value}, up from {prev} {ago}.",
        "down": "{name} {value}, down from {prev} {ago}.",
        "same": "{name} {value}, the same as {ago}.",
        "ago_one": "a month ago",
        "ago_many": "{n} months ago",
    },
    "hi": {
        "up": "{name} अब {value} है — {ago} यह {prev} था, यानी बढ़ा है।",
        "down": "{name} अब {value} है — {ago} यह {prev} था, यानी घटा है।",
        "same": "{name} अब {value} है — {ago} भी इतना ही था।",
        "ago_one": "एक महीने पहले",
        "ago_many": "{n} महीने पहले",
    },
    "ta": {
        "up": "{name} இப்போது {value} — {ago} {prev} ஆக இருந்தது, அதாவது அதிகரித்துள்ளது.",
        "down": "{name} இப்போது {value} — {ago} {prev} ஆக இருந்தது, அதாவது குறைந்துள்ளது.",
        "same": "{name} இப்போது {value} — {ago} இருந்ததைப் போலவே உள்ளது.",
        "ago_one": "ஒரு மாதத்திற்கு முன்",
        "ago_many": "{n} மாதங்களுக்கு முன்",
    },
    "te": {
        "up": "{name} ఇప్పుడు {value} — {ago} {prev} గా ఉంది, అంటే పెరిగింది.",
        "down": "{name} ఇప్పుడు {value} — {ago} {prev} గా ఉంది, అంటే తగ్గింది.",
        "same": "{name} ఇప్పుడు {value} — {ago} ఉన్నట్లే ఉంది.",
        "ago_one": "ఒక నెల క్రితం",
        "ago_many": "{n} నెలల క్రితం",
    },
}


def join_names(names: list[str], lang: str) -> str:
    names = [n for n in names if n]
    if not names:
        return ""
    if len(names) == 1:
        return names[0]
    return ", ".join(names[:-1]) + AND_WORD[_lang(lang)] + names[-1]


def local_name(v: dict[str, Any], lang: str) -> str:
    entry = TEST_CATALOG.get(v.get("key") or "")
    lang = _lang(lang)
    if lang == "en" or not entry:
        return v.get("name", "")
    return entry["local"].get(lang, v.get("name", ""))


def range_phrase(v: dict[str, Any], lang: str) -> str:
    t = RANGE_T[_lang(lang)]
    low, high = v.get("ref_low"), v.get("ref_high")
    if low is not None and high is not None:
        return t["both"].format(a=_fmt_num(low), b=_fmt_num(high))
    if high is not None:
        return t["high"].format(b=_fmt_num(high))
    if low is not None:
        return t["low"].format(a=_fmt_num(low))
    return v.get("ref_range_text", "")


def _status_key(v: dict[str, Any]) -> str:
    s, d = v.get("status"), v.get("direction")
    if s == "critical":
        return "critical"
    if s == "attention":
        return "att_low" if d == "low" else "att_high"
    if s == "slightly_off":
        return "slight_low" if d == "low" else "slight_high"
    return "normal"


def status_sentence(v: dict[str, Any], lang: str, with_unit: bool = True) -> str:
    lang = _lang(lang)
    unit = f" {v.get('unit')}" if with_unit and v.get("unit") else ""
    return STATUS_SENTENCE_T[lang][_status_key(v)].format(
        value=v.get("value", ""), unit=unit, range=range_phrase(v, lang)
    )


def explanation(v: dict[str, Any], lang: str) -> str:
    lang = _lang(lang)
    entry = TEST_CATALOG.get(v.get("key") or "")
    desc = entry["desc"].get(lang, entry["desc"]["en"]) if entry else GENERIC_DESC[lang]
    return f"{desc} {status_sentence(v, lang, with_unit=True)}"


def spoken_value_line(v: dict[str, Any], lang: str) -> str:
    return f"{local_name(v, lang)}: {status_sentence(v, lang, with_unit=False)}"


def status_label(v: dict[str, Any]) -> str:
    s, d = v.get("status"), v.get("direction")
    if s == "normal":
        return "Normal"
    if s == "slightly_off":
        return "Slightly low" if d == "low" else "Slightly high"
    if s == "attention":
        return "Needs attention"
    return "Critical"


def build_counts(values: list[dict[str, Any]]) -> dict[str, int]:
    counts = {"normal": 0, "slightly_off": 0, "attention": 0, "critical": 0}
    for v in values:
        counts[v.get("status", "normal")] = counts.get(v.get("status", "normal"), 0) + 1
    counts["total"] = len(values)
    return counts


def counts_text(counts: dict[str, int], lang: str) -> str:
    base, crit = COUNTS_T[_lang(lang)]
    text = base.format(n=counts["normal"], s=counts["slightly_off"], a=counts["attention"])
    if counts.get("critical"):
        text += crit.format(c=counts["critical"])
    return text


def overall_status(values: list[dict[str, Any]]) -> str:
    worst = max((SEVERITY.get(v.get("status"), 0) for v in values), default=0)
    return {3: "critical", 2: "attention", 1: "slightly_off", 0: "all_normal"}[worst]


def overall_label(overall: str) -> str:
    return {
        "critical": "Critical",
        "attention": "Some values need attention",
        "slightly_off": "Some values need attention",
        "all_normal": "All normal",
    }[overall]


def build_summary(values: list[dict[str, Any]], lang: str) -> str:
    lang = _lang(lang)
    T = SUMMARY_T[lang]
    total = len(values)
    if total == 0:
        return T["none"]
    crit = [v for v in values if v["status"] == "critical"]
    att = [v for v in values if v["status"] == "attention"]
    sl = [v for v in values if v["status"] == "slightly_off"]
    n_norm = total - len(crit) - len(att) - len(sl)
    parts: list[str] = []
    if crit:
        parts.append(T["critical"].format(names=join_names([local_name(v, lang) for v in crit], lang)))
    if n_norm == total:
        parts.append(T["all_normal"].format(total=total))
    else:
        parts.append(T["most_normal"].format(total=total, n=n_norm))
    for v in att[:2]:
        key = "att_low" if v.get("direction") == "low" else "att_high"
        parts.append(T[key].format(name=local_name(v, lang), value=v["value"], range=range_phrase(v, lang)))
    if sl:
        parts.append(T["slight"].format(names=join_names([local_name(v, lang) for v in sl[:3]], lang)))
    parts.append(T["end"])
    return " ".join(parts)


def build_clinical_summary(values: list[dict[str, Any]]) -> str:
    """Concise, high-level clinical summary for clinicians without patient disclaimers."""
    crit = [v for v in values if v.get("status") == "critical"]
    att = [v for v in values if v.get("status") == "attention"]
    sl = [v for v in values if v.get("status") == "slightly_off"]
    norm = [v for v in values if v.get("status") == "normal"]
    total = len(values)
    parts = []
    if crit:
        c_str = "; ".join(
            f"{v['name']} {v['value']} {v.get('unit', '')} [Ref: {v.get('ref_range_text', 'N/A')}]"
            for v in crit
        )
        parts.append(f"CRITICAL FINDINGS: {c_str} — Urgent clinical evaluation recommended.")
    if att or sl:
        abn_str = "; ".join(
            f"{v['name']} {v['value']} {v.get('unit', '')} ({status_label(v)}, Ref: {v.get('ref_range_text', 'N/A')})"
            for v in (att + sl)
        )
        parts.append(f"OUT-OF-RANGE PARAMETERS: {abn_str}.")
    if norm:
        parts.append(
            f"BASELINE: {len(norm)} of {total} parameters within normal reference limits ({', '.join(v['name'] for v in norm)})."
        )
    elif total > 0 and not norm:
        parts.append(f"BASELINE: 0 of {total} parameters within normal reference limits.")
    return " ".join(parts)


def _sorted_abnormal(values: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(
        [v for v in values if v.get("status") != "normal"],
        key=lambda v: -SEVERITY.get(v.get("status"), 0),
    )


def build_questions(values: list[dict[str, Any]], lang: str) -> list[dict[str, str]]:
    lang = _lang(lang)
    T = QUESTION_T[lang]
    qs: list[dict[str, str]] = []
    abnormal = _sorted_abnormal(values)
    for v in abnormal:
        if v["status"] == "critical":
            qs.append({"id": f"q_{v['key']}_urgent", "text": T["urgent"].format(name=local_name(v, lang))})
    for v in abnormal[:3]:
        kind = "low" if v.get("direction") == "low" else "high"
        qs.append(
            {
                "id": f"q_{v['key']}_{kind}",
                "text": T[kind].format(name=local_name(v, lang), value=v["value"]),
            }
        )
    qs.append({"id": "q_repeat", "text": T["repeat"]})
    qs.append({"id": "q_meds", "text": T["meds"]})
    if len(qs) < 3:
        qs.append({"id": "q_keep", "text": T["keep"]})
    return qs[:5]


def brief_question_texts(values: list[dict[str, Any]], ids: list[str]) -> list[str]:
    en_qs = {q["id"]: q["text"] for q in build_questions(values, "en")}
    return [en_qs[i] for i in ids if i in en_qs]


def _followup_specialty(values: list[dict[str, Any]]) -> str:
    abnormal = _sorted_abnormal(values)
    if not abnormal:
        return "General Medicine"
    entry = TEST_CATALOG.get(abnormal[0].get("key") or "")
    return entry["specialty"] if entry else "General Medicine"


def build_next_steps(values: list[dict[str, Any]], lang: str) -> list[dict[str, Any]]:
    lang = _lang(lang)
    T = NEXT_STEP_T[lang]
    crit = [v for v in values if v["status"] == "critical"]
    att = [v for v in values if v["status"] == "attention"]
    sl = [v for v in values if v["status"] == "slightly_off"]
    specialty = _followup_specialty(values)
    names = lambda vs: join_names([local_name(v, lang) for v in vs[:3]], lang)  # noqa: E731
    if crit:
        return [
            {"id": "step_call", "text": T["call"].format(names=names(crit)), "action": "call_doctor", "specialty": specialty},
            {"id": "step_urgent", "text": T["urgent_book"], "action": "book_followup", "specialty": specialty},
        ]
    if att:
        return [
            {"id": "step_followup", "text": T["followup"].format(names=names(att + sl)), "action": "book_followup", "specialty": specialty},
            {"id": "step_repeat", "text": T["repeat_attention"].format(names=names(att)), "action": None, "specialty": specialty},
        ]
    if sl:
        return [
            {"id": "step_mention", "text": T["mention"].format(names=names(sl)), "action": "book_followup", "specialty": specialty},
            {"id": "step_repeat", "text": T["repeat_slight"], "action": None, "specialty": specialty},
        ]
    return [{"id": "step_routine", "text": T["routine"], "action": None, "specialty": specialty}]


def range_bar(v: dict[str, Any]) -> dict[str, Any] | None:
    val, low, high = v.get("value_num"), v.get("ref_low"), v.get("ref_high")
    if val is None or (low is None and high is None):
        return None
    base_min = low * 0.72 if low is not None else 0.0
    base_max = high * 1.32 if high is not None else low * 2.0
    mn = min(base_min, val * 0.92)
    mx = max(base_max, val * 1.08)
    if mx <= mn:
        mx = mn + 1.0
    span = mx - mn

    def pct(x: float) -> float:
        return round(max(0.0, min(100.0, (x - mn) / span * 100)), 2)

    zones: list[dict[str, Any]] = []

    def add(a: float, b: float, kind: str) -> None:
        a, b = max(a, mn), min(b, mx)
        if b > a:
            zones.append({"from_pct": pct(a), "to_pct": pct(b), "kind": kind})

    if low is not None:
        add(mn, low * 0.9, "attention")
        add(low * 0.9, low, "slight")
    add(low if low is not None else mn, high if high is not None else mx, "normal")
    if high is not None:
        add(high, high * 1.1, "slight")
        add(high * 1.1, mx, "attention")

    return {
        "zones": zones,
        "marker_pct": pct(val),
        "low_pct": pct(low) if low is not None else None,
        "high_pct": pct(high) if high is not None else None,
        "low_label": _fmt_num(low) if low is not None else None,
        "high_label": _fmt_num(high) if high is not None else None,
    }


# ---------------------------------------------------------------------------
# Report metadata, trends & dashboard assembly
# ---------------------------------------------------------------------------

def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _date_label(dt: datetime) -> str:
    return _aware(dt).astimezone(IST).strftime("%d %b %Y").lstrip("0")


def _short_date(dt: datetime) -> str:
    return _aware(dt).astimezone(IST).strftime("%b %Y")


def report_meta(db: Session, report: LabReport, extracted: dict[str, Any]) -> dict[str, Any]:
    report_name = (extracted.get("test_type") or "").strip()
    ordered_by = None
    if report.test_order_id:
        order = db.get(TestOrder, report.test_order_id)
        if order:
            report_name = report_name or order.test_name
            doc = db.get(DoctorProfile, order.doctor_id)
            doc_user = db.get(User, doc.user_id) if doc else None
            ordered_by = doc_user.name if doc_user else None
    ordered_by = ordered_by or (extracted.get("ordered_by") or "").strip() or "Self-uploaded"
    return {
        "report_name": report_name or "Lab report",
        "filename": report.original_filename,
        "date_label": _date_label(report.created_at),
        "date_iso": _aware(report.created_at).isoformat(),
        "lab": (extracted.get("lab_name") or "").strip() or "Neighborhood lab",
        "ordered_by": ordered_by,
    }


def _distance_from_range(value: float, low: float | None, high: float | None) -> float:
    if low is not None and value < low:
        return low - value
    if high is not None and value > high:
        return value - high
    return 0.0


def build_trends(db: Session, report: LabReport, values: list[dict[str, Any]], lang: str) -> dict[str, dict[str, Any]]:
    lang = _lang(lang)
    T = TREND_T[lang]
    earlier = db.scalars(
        select(LabReport)
        .where(LabReport.patient_id == report.patient_id, LabReport.created_at < report.created_at)
        .order_by(LabReport.created_at.asc())
    ).all()
    history: dict[str, list[tuple[datetime, float, str]]] = {}
    for r in earlier:
        ex = decrypt_json(r.extracted_values_enc, default={}) or {}
        for v in ensure_enriched(ex.get("values")):
            if v.get("value_num") is not None:
                history.setdefault(v["key"], []).append((r.created_at, v["value_num"], v["status"]))

    trends: dict[str, dict[str, Any]] = {}
    for v in values:
        pts = history.get(v["key"])
        if not pts or v.get("value_num") is None:
            continue
        prev_dt, prev_val, _ = pts[-1]
        days = max(1, (_aware(report.created_at) - _aware(prev_dt)).days)
        months = max(1, round(days / 30.4))
        ago = T["ago_one"] if months == 1 else T["ago_many"].format(n=months)
        name = local_name(v, lang)
        cur = v["value_num"]
        if abs(cur - prev_val) < 1e-9:
            change = T["same"].format(name=name, value=v["value"], ago=ago)
        else:
            change = T["up" if cur > prev_val else "down"].format(
                name=name, value=v["value"], prev=_fmt_num(prev_val), ago=ago
            )
        d_now = _distance_from_range(cur, v.get("ref_low"), v.get("ref_high"))
        d_prev = _distance_from_range(prev_val, v.get("ref_low"), v.get("ref_high"))
        if d_now < d_prev - 1e-9:
            direction = "improving"
        elif d_now > d_prev + 1e-9:
            direction = "worsening"
        else:
            direction = "stable"
        points = [
            {"date_label": _short_date(dt), "date_iso": _aware(dt).isoformat(), "value": val, "status": st}
            for dt, val, st in pts
        ] + [
            {
                "date_label": _short_date(report.created_at),
                "date_iso": _aware(report.created_at).isoformat(),
                "value": cur,
                "status": v["status"],
            }
        ]
        trends[v["key"]] = {
            "key": v["key"],
            "name": v["name"],
            "local_name": name,
            "unit": v.get("unit", ""),
            "ref_low": v.get("ref_low"),
            "ref_high": v.get("ref_high"),
            "status": v["status"],
            "points": points,
            "change_text": change,
            "direction": direction,
        }
    return trends


def build_dashboard(
    db: Session,
    report: LabReport,
    lang: str = "en",
    viewer: str = "patient",
    clinic_helpline: str = "",
    emergency_number: str = "112",
) -> dict[str, Any]:
    lang = _lang(lang)
    extracted = decrypt_json(report.extracted_values_enc, default={}) or {}
    values = ensure_enriched(extracted.get("values"))
    meta = report_meta(db, report, extracted)
    counts = build_counts(values)
    overall = overall_status(values)
    trends = build_trends(db, report, values, lang)

    panels_map: dict[str, list[dict[str, Any]]] = {}
    for v in values:
        row = dict(v)
        row["local_name"] = local_name(v, lang)
        row["status_label"] = status_label(v)
        row["explanation"] = explanation(v, lang)
        row["spoken_line"] = spoken_value_line(v, lang)
        row["bar"] = range_bar(v)
        row["trend"] = trends.get(v["key"])
        panels_map.setdefault(v.get("panel", "Other"), []).append(row)

    panels = []
    for name, rows in panels_map.items():
        rows.sort(key=lambda r: -SEVERITY.get(r["status"], 0))
        worst = max((SEVERITY.get(r["status"], 0) for r in rows), default=0)
        panels.append(
            {
                "name": name,
                "worst": worst,
                "abnormal_count": sum(1 for r in rows if r["status"] != "normal"),
                "values": rows,
            }
        )
    panels.sort(key=lambda p: (-p["worst"], PANEL_ORDER.index(p["name"]) if p["name"] in PANEL_ORDER else 99))

    abnormal_rows = [r for p in panels for r in p["values"] if r["status"] != "normal"]
    abnormal_rows.sort(key=lambda r: -SEVERITY.get(r["status"], 0))

    added_ids = list(report.brief_questions_json or [])
    questions = [{**q, "added": q["id"] in added_ids} for q in build_questions(values, lang)]

    crit_vals = [v for v in values if v["status"] == "critical"]
    critical_alert = None
    if crit_vals:
        if viewer == "doctor":
            critical_alert = {
                "title": "Critical Laboratory Alert · Immediate Review Required",
                "message": f"Critical parameter flagged: {', '.join(f'{v['name']} {v['value']} {v.get('unit', '')}'.strip() for v in crit_vals)}. Immediate clinical evaluation advised.",
                "reason": extracted.get("critical_alert_reason")
                or ", ".join(f"{v['name']} {v['value']} {v.get('unit', '')}".strip() for v in crit_vals),
                "doctor_notified": True,
                "acknowledged_by_doctor": bool(report.critical_acknowledged_by_doctor),
                "clinic_helpline": clinic_helpline,
                "emergency_number": emergency_number,
            }
        else:
            critical_alert = {
                "title": "Urgent attention needed",
                "message": CRITICAL_MSG[lang],
                "reason": extracted.get("critical_alert_reason")
                or ", ".join(f"{v['name']} {v['value']} {v.get('unit', '')}".strip() for v in crit_vals),
                "doctor_notified": True,
                "acknowledged_by_doctor": bool(report.critical_acknowledged_by_doctor),
                "clinic_helpline": clinic_helpline,
                "emergency_number": emergency_number,
            }

    trend_list = sorted(trends.values(), key=lambda t: -SEVERITY.get(t["status"], 0))

    summary_text = build_clinical_summary(values) if viewer == "doctor" else build_summary(values, lang)
    disclaimer_text = (
        "CareBridge Clinical Laboratory Module · Verified NABL Reference Ranges"
        if viewer == "doctor"
        else DISCLAIMER[lang]
    )

    return {
        "report_id": report.id,
        "patient_id": report.patient_id,
        "language": lang,
        "viewer": viewer,
        **meta,
        "overall_status": overall,
        "status_label": overall_label(overall),
        "summary": summary_text,
        "counts": counts,
        "counts_text": counts_text(counts, lang),
        "critical_alert": critical_alert,
        "abnormal_spoken": [{"key": r["key"], "text": r["spoken_line"]} for r in abnormal_rows],
        "panels": panels,
        "trends": trend_list,
        "questions": questions,
        "brief_question_ids": added_ids,
        "patient_added_questions": brief_question_texts(values, added_ids),
        "next_steps": build_next_steps(values, lang),
        "followup_specialty": _followup_specialty(values),
        "doctor_advice": decrypt_str(report.doctor_advice_enc) if report.doctor_advice_enc else None,
        "disclaimer": disclaimer_text,
        "clinic_helpline": clinic_helpline,
    }


def report_list_card(db: Session, report: LabReport) -> dict[str, Any]:
    extracted = decrypt_json(report.extracted_values_enc, default={}) or {}
    values = ensure_enriched(extracted.get("values"))
    meta = report_meta(db, report, extracted)
    overall = overall_status(values)
    panels = []
    for v in values:
        if v.get("panel") not in panels:
            panels.append(v.get("panel"))
    return {
        "id": report.id,
        **meta,
        "overall_status": overall,
        "status_label": overall_label(overall),
        "counts": build_counts(values),
        "has_critical_values": bool(report.has_critical_values),
        "panels": panels,
        "brief_question_count": len(report.brief_questions_json or []),
    }


def key_trends(db: Session, patient_id: str) -> list[dict[str, Any]]:
    reports = db.scalars(
        select(LabReport).where(LabReport.patient_id == patient_id).order_by(LabReport.created_at.asc())
    ).all()
    series: dict[str, dict[str, Any]] = {}
    for r in reports:
        ex = decrypt_json(r.extracted_values_enc, default={}) or {}
        for v in ensure_enriched(ex.get("values")):
            if v["key"] not in KEY_TREND_KEYS or v.get("value_num") is None:
                continue
            s = series.setdefault(
                v["key"],
                {
                    "key": v["key"],
                    "name": v["name"],
                    "unit": v.get("unit", ""),
                    "ref_low": v.get("ref_low"),
                    "ref_high": v.get("ref_high"),
                    "points": [],
                },
            )
            s["points"].append(
                {
                    "date_label": _short_date(r.created_at),
                    "date_iso": _aware(r.created_at).isoformat(),
                    "value": v["value_num"],
                    "status": v["status"],
                }
            )
    out = []
    for key in KEY_TREND_KEYS:
        if key in series:
            s = series[key]
            s["latest_value"] = s["points"][-1]["value"]
            s["latest_status"] = s["points"][-1]["status"]
            out.append(s)
    return out


def upcoming_appointment(db: Session, patient_id: str) -> Appointment | None:
    return db.scalar(
        select(Appointment)
        .where(Appointment.patient_id == patient_id, Appointment.status.in_(["confirmed", "completed"]))
        .order_by(Appointment.created_at.desc())
    )


# ---------------------------------------------------------------------------
# PDF summary (English; standard PDF fonts)
# ---------------------------------------------------------------------------

def build_report_pdf(dash: dict[str, Any], patient_name: str = "") -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    def p(text: Any) -> str:
        return escape(str(text or "")).replace("₹", "Rs.").replace("µ", "u")

    olive = colors.HexColor("#4A5A2A")
    ink = colors.HexColor("#24241E")
    sand = colors.HexColor("#EFE8D6")
    cream = colors.HexColor("#F6F1E4")
    muted = colors.HexColor("#56554A")
    status_colors = {
        "normal": olive,
        "slightly_off": colors.HexColor("#8A6420"),
        "attention": colors.HexColor("#B85D3B"),
        "critical": colors.HexColor("#9E3B28"),
    }

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"CareBridge report summary - {dash.get('report_name', '')}",
    )
    small = ParagraphStyle("small", fontName="Helvetica", fontSize=8.5, textColor=muted, leading=12)
    h1 = ParagraphStyle("h1", fontName="Times-Bold", fontSize=20, textColor=ink, leading=25, spaceAfter=2)
    h2 = ParagraphStyle("h2", fontName="Times-Bold", fontSize=13, textColor=olive, leading=17, spaceBefore=12, spaceAfter=5)
    body = ParagraphStyle("body", fontName="Helvetica", fontSize=10, textColor=ink, leading=14)
    cell = ParagraphStyle("cell", fontName="Helvetica", fontSize=9, textColor=ink, leading=12)

    story: list[Any] = [
        Paragraph("CAREBRIDGE · LAB REPORT SUMMARY", small),
        Spacer(1, 4),
        Paragraph(p(dash.get("report_name")), h1),
        Paragraph(
            p(
                f"{patient_name + ' · ' if patient_name else ''}{dash.get('date_label')} · {dash.get('lab')} · Ordered by {dash.get('ordered_by')}"
            ),
            small,
        ),
        Spacer(1, 10),
    ]
    if dash.get("critical_alert"):
        story.append(
            Paragraph(
                p(f"URGENT: {dash['critical_alert'].get('reason')} — contact your doctor today."),
                ParagraphStyle("alert", parent=body, textColor=status_colors["critical"], fontName="Helvetica-Bold"),
            )
        )
        story.append(Spacer(1, 6))
    story.append(Paragraph(p(dash.get("summary")), body))
    story.append(Spacer(1, 4))
    story.append(Paragraph(p(dash.get("counts_text")), small))

    for panel in dash.get("panels", []):
        story.append(Paragraph(p(panel["name"]), h2))
        rows = [["Test", "Your value", "Normal range", "Status"]]
        style_cmds: list[Any] = [
            ("BACKGROUND", (0, 0), (-1, 0), sand),
            ("TEXTCOLOR", (0, 0), (-1, 0), olive),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.HexColor("#D8CEB8")),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [cream, colors.white]),
        ]
        for i, v in enumerate(panel["values"], start=1):
            rows.append(
                [
                    Paragraph(p(v["name"]), cell),
                    Paragraph(p(f"{v['value']} {v.get('unit', '')}"), cell),
                    Paragraph(p(v.get("ref_range_text")), cell),
                    p(v.get("status_label")),
                ]
            )
            style_cmds.append(("TEXTCOLOR", (3, i), (3, i), status_colors.get(v["status"], ink)))
            style_cmds.append(("FONTNAME", (3, i), (3, i), "Helvetica-Bold"))
        table = Table(rows, colWidths=[62 * mm, 34 * mm, 42 * mm, 36 * mm])
        table.setStyle(TableStyle(style_cmds))
        story.append(table)

    if dash.get("trends"):
        story.append(Paragraph("Trends", h2))
        for t in dash["trends"]:
            story.append(Paragraph(p(f"• {t['change_text']}"), body))

    if dash.get("questions"):
        story.append(Paragraph("Questions to ask your doctor", h2))
        for q in dash["questions"]:
            marker = " (added to visit brief)" if q.get("added") else ""
            story.append(Paragraph(p(f"• {q['text']}{marker}"), body))

    if dash.get("next_steps"):
        story.append(Paragraph("What happens next", h2))
        for i, s in enumerate(dash["next_steps"], start=1):
            story.append(Paragraph(p(f"{i}. {s['text']}"), body))

    if dash.get("doctor_advice"):
        story.append(Paragraph("Advice from your doctor", h2))
        story.append(Paragraph(p(dash["doctor_advice"]), body))

    story.append(Spacer(1, 14))
    story.append(Paragraph(p(DISCLAIMER["en"]), small))
    doc.build(story)
    return buf.getvalue()
