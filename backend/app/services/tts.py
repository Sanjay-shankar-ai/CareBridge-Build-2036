"""Multilingual Text-to-Speech service supporting Gemini TTS & Google Cloud TTS.

Matches voice and locale automatically to English, Hindi, Tamil, or Telugu.
"""

from __future__ import annotations

import base64
import io
import wave
from typing import Any

import httpx
from google import genai
from google.genai import types

from ..config import settings

LOCALE_MAP = {
    "en": "en-IN",
    "hi": "hi-IN",
    "ta": "ta-IN",
    "te": "te-IN",
}

GOOGLE_CLOUD_VOICES = {
    "en": ("en-IN", "en-IN-Neural2-A"),
    "hi": ("hi-IN", "hi-IN-Neural2-A"),
    "ta": ("ta-IN", "ta-IN-Wavenet-A"),
    "te": ("te-IN", "te-IN-Standard-A"),
}

GEMINI_VOICE_BY_LANG = {
    "en": "Kore",
    "hi": "Kore",
    "ta": "Leda",
    "te": "Aoede",
}


def _pcm_to_wav(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
    # If bytes already start with RIFF WAV header, return directly
    if pcm_bytes[:4] == b"RIFF":
        return pcm_bytes
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


async def _synthesize_google_cloud_tts(text: str, language: str, speed: float) -> tuple[bytes, str] | None:
    api_key = settings.google_tts_api_key.strip()
    if not api_key:
        return None
    locale, voice_name = GOOGLE_CLOUD_VOICES.get(language, GOOGLE_CLOUD_VOICES["en"])
    url = f"https://texttospeech.googleapis.com/v1/text:synthesize?key={api_key}"
    payload = {
        "input": {"text": text},
        "voice": {"languageCode": locale, "name": voice_name},
        "audioConfig": {
            "audioEncoding": "MP3",
            "speakingRate": max(0.65, min(1.4, speed)),
        },
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            audio_b64 = resp.json().get("audioContent")
            if not audio_b64:
                return None
            return base64.b64decode(audio_b64), "audio/mpeg"
    except Exception:
        return None


def _synthesize_gemini_tts(text: str, language: str) -> tuple[bytes, str] | None:
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        return None
    locale = LOCALE_MAP.get(language, "en-IN")
    voice_name = GEMINI_VOICE_BY_LANG.get(language, "Kore")
    tts_models = list(
        dict.fromkeys(
            [
                settings.gemini_tts_model.strip(),
                "gemini-2.5-flash-preview-tts",
                "gemini-3.8-flash-lite-tts",
            ]
        )
    )
    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta", timeout=22000),
        )
        for model_name in tts_models:
            if not model_name:
                continue
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=text,
                    config=types.GenerateContentConfig(
                        response_modalities=["AUDIO"],
                        speech_config=types.SpeechConfig(
                            voice_config=types.VoiceConfig(
                                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                    voice_name=voice_name,
                                )
                            ),
                        ),
                    ),
                )
                for cand in response.candidates or []:
                    if not cand.content or not cand.content.parts:
                        continue
                    for part in cand.content.parts:
                        if part.inline_data and part.inline_data.data:
                            raw = part.inline_data.data
                            if isinstance(raw, str):
                                raw = base64.b64decode(raw)
                            wav_bytes = _pcm_to_wav(raw, sample_rate=24000)
                            return wav_bytes, "audio/wav"
            except Exception:
                continue
    except Exception:
        return None
    return None


async def synthesize_speech(
    text: str,
    language: str = "en",
    speed: float = 1.0,
) -> dict[str, Any]:
    """Synthesize speech via configured TTS provider with graceful fallback signal."""
    clean_text = text.strip()
    if not clean_text:
        return {"provider": "none", "audio_base64": None, "mime_type": None}

    provider = settings.tts_provider.strip().lower()
    result: tuple[bytes, str] | None = None
    used_provider = "browser_fallback"

    if provider == "google_cloud":
        result = await _synthesize_google_cloud_tts(clean_text, language, speed)
        if result:
            used_provider = "google_cloud"
        else:
            result = _synthesize_gemini_tts(clean_text, language)
            if result:
                used_provider = "gemini_tts"
    else:
        result = _synthesize_gemini_tts(clean_text, language)
        if result:
            used_provider = "gemini_tts"
        elif settings.google_tts_api_key.strip():
            result = await _synthesize_google_cloud_tts(clean_text, language, speed)
            if result:
                used_provider = "google_cloud"

    if result:
        audio_bytes, mime_type = result
        return {
            "provider": used_provider,
            "mime_type": mime_type,
            "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
            "locale": LOCALE_MAP.get(language, "en-IN"),
        }

    return {
        "provider": "browser_fallback",
        "mime_type": None,
        "audio_base64": None,
        "locale": LOCALE_MAP.get(language, "en-IN"),
    }
