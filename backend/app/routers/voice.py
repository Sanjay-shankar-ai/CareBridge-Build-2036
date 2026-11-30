import json
import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import ConversationTurn, Journey, LabReport, PendingConfirmation, User
from ..security import decrypt_json, encrypt_str
from ..services.gemini_llm import (
    answer_report_question,
    detect_language_heuristic,
    detect_red_flags_deterministic,
    stream_voice_reply,
    transcribe_audio_gemini,
)
from ..services.matching import parse_spoken_confirmation, parse_spoken_option_index
from ..services.tts import synthesize_speech
from ..services.wispr import issue_wispr_client_token

router = APIRouter(prefix="/api/voice", tags=["voice"])


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    language: str = "en"
    speed: float = Field(default=1.0, ge=0.65, le=1.4)


class VoiceTurnRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=2000)
    preferred_language: str | None = None
    acted_by_caregiver: bool = False
    context_mode: str = "general"  # general | report_qa | options | confirm
    report_id: str | None = None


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


def _split_complete_sentences(buffer: str) -> tuple[list[str], str]:
    """Extract complete sentences (supporting English .?! and Hindi danda ।) for instant TTS."""
    parts = re.split(r"(?<=[.?!।])\s+", buffer)
    if len(parts) <= 1:
        return [], buffer
    return [p.strip() for p in parts[:-1] if p.strip()], parts[-1]


@router.post("/wispr-token")
async def get_wispr_client_token(user: User = Depends(get_current_user)):
    """Issue a short-lived Wispr Flow client JWT so the browser connects directly via WebSocket."""
    return await issue_wispr_client_token(user.id, user.preferred_language)


@router.post("/transcribe")
async def transcribe_patient_audio(
    audio: UploadFile = File(...),
    preferred_language: str = Form(default="en"),
    user: User = Depends(get_current_user),
):
    """High-accuracy multilingual WAV audio transcription via Gemini Audio using GEMINI_API_KEY."""
    raw = await audio.read()
    if not raw or len(raw) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Audio recording was empty or too large.")
    mime = audio.content_type or "audio/wav"
    return transcribe_audio_gemini(
        audio_bytes=raw,
        mime_type=mime,
        preferred_language=preferred_language or user.preferred_language,
    )


@router.post("/tts")
async def text_to_speech(body: TTSRequest, user: User = Depends(get_current_user)):
    lang = body.language if body.language in {"en", "hi", "ta", "te"} else user.preferred_language
    return await synthesize_speech(body.text, language=lang, speed=body.speed)


@router.post("/turn/stream")
def stream_voice_turn(
    body: VoiceTurnRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Streaming SSE endpoint: detects language every turn, checks guardrails, streams LLM reply
    and emits sentence events so the frontend starts TTS immediately after the first sentence.
    """
    transcript = body.transcript.strip()
    fallback_lang = body.preferred_language if body.preferred_language in {"en", "hi", "ta", "te"} else "en"
    detected_lang = detect_language_heuristic(transcript, fallback_lang)
    journey = _get_or_create_journey(db, user)
    journey.detected_language = detected_lang
    journey.last_activity_at = datetime.now(timezone.utc)

    # Store encrypted patient turn (never logged in plain text)
    db.add(
        ConversationTurn(
            journey_id=journey.id,
            speaker="caregiver" if body.acted_by_caregiver else "patient",
            acted_by_caregiver=body.acted_by_caregiver,
            detected_language=detected_lang,
            content_enc=encrypt_str(transcript) or "",
        )
    )
    db.commit()

    # Check deterministic intents / safety before streaming
    red_flags = detect_red_flags_deterministic(transcript)
    pending_confirm = db.scalar(
        select(PendingConfirmation)
        .where(PendingConfirmation.patient_id == user.id, PendingConfirmation.status == "pending")
        .order_by(PendingConfirmation.created_at.desc())
    )
    spoken_confirm_decision = parse_spoken_confirmation(transcript) if pending_confirm else None
    spoken_option = parse_spoken_option_index(transcript) if body.context_mode == "options" else None

    # Gather lightweight context for Gemini
    report_context = None
    if body.context_mode == "report_qa" and body.report_id:
        report = db.get(LabReport, body.report_id)
        if report and report.patient_id == user.id:
            report_context = decrypt_json(report.extracted_values_enc, default={})

    journey_stage = journey.stage
    journey_id = journey.id

    def event_stream():
        meta = {
            "detected_language": detected_lang,
            "red_flags": red_flags,
            "is_emergency": bool(red_flags),
            "pending_confirmation_id": pending_confirm.id if pending_confirm else None,
            "confirmation_decision": spoken_confirm_decision,
            "selected_option_number": spoken_option,
        }
        yield f"event: meta\ndata: {json.dumps(meta, ensure_ascii=False)}\n\n"

        full_reply = ""
        buffer = ""

        if red_flags:
            urgent = {
                "hi": "आपने जो लक्षण बताए हैं उन पर तुरंत ध्यान ज़रूरी है। कृपया अभी 112 पर कॉल करें या नज़दीकी अस्पताल जाएं। क्या मैं आपके परिवार के केयरगिवर को अभी अलर्ट भेज दूँ?",
                "ta": "நீங்கள் சொன்ன அறிகுறிகளுக்கு உடனடி மருத்துவ உதவி தேவை. தயவுசெய்து உடனே 112 அவசர எண்ணை அழையுங்கள். உங்கள் குடும்பத்தினருக்கு தகவல் அனுப்பட்டும்மா?",
                "te": "మీరు చెప్పిన లక్షణాలకు తక్షణ వైద్య సహాయం అవసరం. దయచేసి వెంటనే 112 కు కాల్ చేయండి. మీ కుటుంబ సభ్యులకు సమాచారం పంపాలా?",
                "en": "The symptoms you mentioned need urgent medical care right now. Please call 112 immediately or go to the nearest emergency room. Would you like me to alert your caregiver right now?",
            }.get(detected_lang, "Please call 112 immediately for emergency care.")
            full_reply = urgent
            yield f"event: token\ndata: {json.dumps({'text': urgent}, ensure_ascii=False)}\n\n"
            yield f"event: sentence\ndata: {json.dumps({'sentence': urgent, 'language': detected_lang}, ensure_ascii=False)}\n\n"

        elif report_context is not None:
            qa = answer_report_question(transcript, report_context, detected_lang)
            ans = qa["answer"]
            full_reply = ans
            sentences, rem = _split_complete_sentences(ans + " ")
            for s in sentences:
                yield f"event: token\ndata: {json.dumps({'text': s + ' '}, ensure_ascii=False)}\n\n"
                yield f"event: sentence\ndata: {json.dumps({'sentence': s, 'language': detected_lang}, ensure_ascii=False)}\n\n"
            if rem.strip():
                yield f"event: token\ndata: {json.dumps({'text': rem.strip()}, ensure_ascii=False)}\n\n"
                yield f"event: sentence\ndata: {json.dumps({'sentence': rem.strip(), 'language': detected_lang}, ensure_ascii=False)}\n\n"

        elif pending_confirm and spoken_confirm_decision:
            reply = (
                "Thank you, I heard your confirmation and am completing that now."
                if spoken_confirm_decision == "yes"
                else "Understood, I cancelled that action. Nothing was booked or changed."
            )
            full_reply = reply
            yield f"event: token\ndata: {json.dumps({'text': reply}, ensure_ascii=False)}\n\n"
            yield f"event: sentence\ndata: {json.dumps({'sentence': reply, 'language': detected_lang}, ensure_ascii=False)}\n\n"

        else:
            context_summary = (
                f"Patient journey stage: {journey_stage}. "
                f"Caregiver acting on behalf: {body.acted_by_caregiver}. "
                "Patient can describe symptoms, pick among 4 doctor options, book a nearby lab, upload a lab report, or review reminders."
            )
            for chunk in stream_voice_reply(transcript, context_summary, detected_lang):
                full_reply += chunk
                buffer += chunk
                yield f"event: token\ndata: {json.dumps({'text': chunk}, ensure_ascii=False)}\n\n"
                completed, buffer = _split_complete_sentences(buffer)
                for s in completed:
                    yield f"event: sentence\ndata: {json.dumps({'sentence': s, 'language': detected_lang}, ensure_ascii=False)}\n\n"
            if buffer.strip():
                yield f"event: sentence\ndata: {json.dumps({'sentence': buffer.strip(), 'language': detected_lang}, ensure_ascii=False)}\n\n"

        # Save encrypted assistant reply
        from ..database import SessionLocal

        save_db = SessionLocal()
        try:
            save_db.add(
                ConversationTurn(
                    journey_id=journey_id,
                    speaker="assistant",
                    acted_by_caregiver=False,
                    detected_language=detected_lang,
                    content_enc=encrypt_str(full_reply.strip()) or "",
                )
            )
            save_db.commit()
        finally:
            save_db.close()

        yield f"event: done\ndata: {json.dumps({'full_text': full_reply.strip(), 'detected_language': detected_lang}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
