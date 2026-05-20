"""
Gemini-backed solution generation.

Architecture:
- ``generate_solution(question, language, *, ...)`` is the reusable entry point
  (scripts, workers, tests inject ``gemini_client`` + ``model_id``).
- ``LLMService`` is the FastAPI-facing adapter: holds ``Settings``, constructs
  ``genai.Client`` once per instance (connection reuse), and delegates to
  ``generate_solution``.
- Prompt text is built in ``prompts.prompt_builder``; strict JSON-only behavior
  is reinforced via ``system_instruction`` + ``response_mime_type`` so the
  model and parser agree on shape.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Optional

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from models.request_models import SUPPORTED_LANGUAGES, GenerateResponse
from prompts.prompt_builder import build_coding_solution_user_prompt
from utils.config import Settings

logger = logging.getLogger(__name__)

# Reinforces JSON-only output in addition to response_mime_type (defense in depth).
_SYSTEM_INSTRUCTION = """You are a coding interview assistant.
You MUST respond with exactly one JSON object and no other text.
Never use markdown code fences. Never add a preamble or postscript.
The JSON must contain string fields: explanation, complexity, code only."""


class LLMServiceError(Exception):
    """Domain error for LLM or input failures; mapped to HTTP by ``main.py``."""

    def __init__(
        self,
        message: str,
        status_code: int = 502,
        error_code: Optional[str] = None,
    ) -> None:
        self.message = message
        self.status_code = status_code
        self.error_code = error_code or "llm_error"
        super().__init__(message)


def _validate_generation_inputs(question: str, language: str) -> tuple[str, str]:
    """Shared validation when ``generate_solution`` is called outside FastAPI."""
    q = (question or "").strip()
    if not q:
        raise LLMServiceError(
            "Question cannot be empty or whitespace only.",
            status_code=422,
            error_code="validation_error",
        )
    lang = (language or "").strip().lower()
    if lang not in SUPPORTED_LANGUAGES:
        supported = ", ".join(sorted(SUPPORTED_LANGUAGES))
        raise LLMServiceError(
            f"Unsupported language '{language}'. Supported: {supported}",
            status_code=422,
            error_code="validation_error",
        )
    return q, lang


def _sanitize_model_json_text(raw: str) -> str:
    """
    Normalize model output before ``json.loads``.

    Models occasionally wrap JSON in markdown fences or add stray prose;
    we strip fences and slice the outermost {...} block.
    """
    text = (raw or "").strip()
    text = re.sub(r"^\s*```(?:json)?\s*", "", text, flags=re.IGNORECASE | re.MULTILINE)
    text = re.sub(r"\s*```\s*$", "", text, flags=re.MULTILINE)
    text = text.strip()

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        text = text[start : end + 1]
    return text.strip()


def _payload_to_response(payload: dict[str, Any]) -> GenerateResponse:
    """Validate parsed JSON shape and build the API response model."""
    try:
        explanation = str(payload["explanation"]).strip()
        complexity = str(payload["complexity"]).strip()
        code = str(payload["code"]).strip()
    except (KeyError, TypeError) as exc:
        raise LLMServiceError(
            "Model JSON missing required keys or wrong types.",
            status_code=502,
            error_code="malformed_model_output",
        ) from exc

    if not explanation or not complexity or not code:
        raise LLMServiceError(
            "Model returned empty explanation, complexity, or code.",
            status_code=502,
            error_code="malformed_model_output",
        )

    return GenerateResponse(
        explanation=explanation,
        complexity=complexity,
        code=code,
    )


def _parse_solution_json(raw_text: str) -> GenerateResponse:
    """Parse and validate JSON from the model (after sanitization)."""
    cleaned = _sanitize_model_json_text(raw_text)
    try:
        payload = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise LLMServiceError(
            "Model output is not valid JSON.",
            status_code=502,
            error_code="json_parse_error",
        ) from exc

    if not isinstance(payload, dict):
        raise LLMServiceError(
            "Model JSON root must be an object.",
            status_code=502,
            error_code="malformed_model_output",
        )

    return _payload_to_response(payload)


def _is_invalid_api_key_error(exc: genai_errors.ClientError) -> bool:
    code = getattr(exc, "code", None)
    message = str(exc).lower()
    if code in (401, 403):
        return True
    return any(
        token in message
        for token in (
            "api key not valid",
            "invalid api key",
            "permission_denied",
            "unauthenticated",
        )
    )


async def _invoke_gemini(
    *,
    client: genai.Client,
    model_id: str,
    user_prompt: str,
) -> str:
    """Single Gemini ``generate_content`` call; returns raw text (expected JSON)."""
    try:
        response = await client.aio.models.generate_content(
            model=model_id,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                temperature=0.15,
                response_mime_type="application/json",
                system_instruction=_SYSTEM_INSTRUCTION,
            ),
        )
    except genai_errors.ClientError as exc:
        code = getattr(exc, "code", None)
        if _is_invalid_api_key_error(exc):
            logger.warning("Gemini client rejected credentials: %s", exc)
            raise LLMServiceError(
                "Invalid or unauthorized Gemini API key.",
                status_code=401,
                error_code="invalid_api_key",
            ) from exc
        if code == 429:
            logger.warning("Gemini rate limit / quota: %s", exc)
            raise LLMServiceError(
                "Gemini API rate limit or quota exceeded. Retry after a short wait.",
                status_code=429,
                error_code="rate_limit",
            ) from exc
        logger.error("Gemini ClientError: %s", exc)
        raise LLMServiceError(
            "The AI service returned an error.",
            status_code=502,
            error_code="llm_client_error",
        ) from exc
    except genai_errors.ServerError as exc:
        logger.error("Gemini ServerError: %s", exc)
        raise LLMServiceError(
            "Unable to reach the AI service. Please try again later.",
            status_code=503,
            error_code="llm_upstream_error",
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error calling Gemini API: %s", exc)
        raise LLMServiceError(
            "Unexpected error while calling the AI service.",
            status_code=502,
            error_code="llm_unexpected_error",
        ) from exc
    text = response.text
    if not text:
        logger.error("Gemini returned empty text response")
        raise LLMServiceError(
            "The AI service returned an empty response.",
            status_code=502,
            error_code="empty_model_response",
        )
    return text


async def generate_solution(
    question: str,
    language: str,
    *,
    gemini_client: genai.Client,
    model_id: str,
) -> GenerateResponse:
    """
    Generate a structured coding solution via Gemini.

    ``gemini_client`` and ``model_id`` are explicit dependencies so this function
    stays pure and testable (inject fakes without touching global state).
    """
    q, lang = _validate_generation_inputs(question, language)
    user_prompt = build_coding_solution_user_prompt(question=q, language=lang)

    logger.info(
        "LLM generate_solution start model=%s language=%s question_chars=%s",
        model_id,
        lang,
        len(q),
    )

    raw = await _invoke_gemini(client=gemini_client, model_id=model_id, user_prompt=user_prompt)

    try:
        return _parse_solution_json(raw)
    except LLMServiceError as first_err:
        if first_err.error_code not in ("json_parse_error", "malformed_model_output"):
            raise
        logger.warning(
            "First parse failed (%s); retrying once. snippet=%s",
            first_err.error_code,
            raw[:200].replace("\n", " "),
        )
        raw_retry = await _invoke_gemini(
            client=gemini_client,
            model_id=model_id,
            user_prompt=user_prompt
            + "\n\nREMINDER: Your previous reply was invalid. Output ONLY valid JSON with keys explanation, complexity, code. No markdown.",
        )
        try:
            return _parse_solution_json(raw_retry)
        except LLMServiceError as retry_err:
            logger.error("Retry parse failed after invalid JSON: %s", retry_err)
            raise LLMServiceError(
                "The AI service returned invalid JSON even after one retry.",
                status_code=502,
                error_code="malformed_model_output",
            ) from retry_err


class LLMService:
    """
    Application-scoped Gemini client wrapper.

    One instance per request (via FastAPI ``Depends``) is cheap: ``genai.Client``
    is lightweight; we avoid a process-wide singleton to keep tests hermetic.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client = genai.Client(api_key=settings.gemini_api_key)

    async def generate_for_request(self, question: str, language: str) -> GenerateResponse:
        """Thin adapter used by HTTP routes (delegates to module-level ``generate_solution``)."""
        return await generate_solution(
            question,
            language,
            gemini_client=self._client,
            model_id=self._settings.gemini_model,
        )
