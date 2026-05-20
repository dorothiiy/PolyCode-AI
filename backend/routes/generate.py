"""
HTTP surface for solution generation.

The route stays thin: validate via Pydantic (``GenerateRequest``), delegate to
``LLMService``, log request metadata (never log full prompts in production logs
without a redaction policy).
"""

import logging

from fastapi import APIRouter, Depends, status

from models.request_models import GenerateRequest, GenerateResponse
from services.llm_service import LLMService
from utils.config import Settings, get_settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/generate", tags=["generate"])


def get_llm_service(settings: Settings = Depends(get_settings)) -> LLMService:
    return LLMService(settings)


@router.post(
    "",
    response_model=GenerateResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate a coding solution",
    description=(
        "Accepts a coding question and target language (python, cpp, java, javascript), "
        "then returns explanation, complexity, and code as structured JSON."
    ),
    response_model_exclude_none=True,
)
async def generate_solution_endpoint(
    body: GenerateRequest,
    llm_service: LLMService = Depends(get_llm_service),
) -> GenerateResponse:
    logger.info(
        "POST /generate language=%s question_len=%s",
        body.language,
        len(body.question),
    )
    result = await llm_service.generate_for_request(
        question=body.question,
        language=body.language,
    )
    logger.info(
        "POST /generate completed language=%s explanation_len=%s code_len=%s",
        body.language,
        len(result.explanation),
        len(result.code),
    )
    return result
