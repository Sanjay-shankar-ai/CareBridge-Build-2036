"""Wispr Flow Voice API short-lived client token issuer.

Docs: https://api-docs.wisprflow.ai/
Token Endpoint: POST https://platform-api.wisprflow.ai/api/v1/dash/generate_access_token
Client WS:      wss://platform-api.wisprflow.ai/api/v1/dash/client_ws?client_key=Bearer%20<JWT>
"""

from typing import Any
from urllib.parse import quote

import httpx

from ..config import settings


async def issue_wispr_client_token(user_id: str, preferred_language: str = "en") -> dict[str, Any]:
    """Generate a short-lived Wispr Flow client JWT on behalf of an authenticated user.

    Never exposes the organization WISPR_API_KEY to the frontend.
    """
    provider = settings.stt_provider.strip().lower()
    api_key = settings.wispr_api_key.strip()
    if provider != "wispr" or not api_key:
        return {
            "mode": "wispr_unconfigured",
            "stt_provider": provider,
            "access_token": None,
            "expires_in": 0,
            "ws_url": None,
            "reason": "Using Gemini STT for built-in mic. Set STT_PROVIDER=wispr and WISPR_API_KEY in backend/.env to enable Wispr WebSocket API.",
        }

    base = settings.wispr_base_url.rstrip("/")
    url = f"{base}/api/v1/dash/generate_access_token"
    auth_header = api_key if api_key.startswith("Bearer ") else f"Bearer {api_key}"

    payload = {
        "client_id": f"carebridge_{user_id}",
        "duration_secs": settings.wispr_token_duration_secs,
        "metadata": {
            "app": "CareBridge Voice",
            "preferred_language": preferred_language,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                url,
                headers={
                    "Authorization": auth_header,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            access_token = data.get("access_token")
            expires_in = data.get("expires_in", settings.wispr_token_duration_secs)
            if not access_token:
                raise ValueError("Missing access_token in Wispr response")

            ws_base = base.replace("https://", "wss://").replace("http://", "ws://")
            ws_url = f"{ws_base}/api/v1/dash/client_ws?client_key={quote(f'Bearer {access_token}')}"
            return {
                "mode": "wispr_ws",
                "access_token": access_token,
                "expires_in": expires_in,
                "ws_url": ws_url,
                "dictionary_context": [
                    "Hemoglobin",
                    "HbA1c",
                    "Amlodipine",
                    "Metformin",
                    "CBC",
                    "Cholesterol",
                    "Fasting glucose",
                    "Potassium",
                    "Thyroid TSH",
                    "Dr. Ananya Iyer",
                    "Dr. Rajeshwar Rao",
                    "Dr. Kavita Deshmukh",
                    "Prana Diagnostics",
                    "GreenLeaf Pathology",
                    "Sahyadri Lab Care",
                ],
            }
    except Exception as exc:
        return {
            "mode": "wispr_error",
            "access_token": None,
            "expires_in": 0,
            "ws_url": None,
            "reason": f"Could not generate Wispr Flow client token ({type(exc).__name__}). Verify WISPR_API_KEY in backend/.env.",
        }
