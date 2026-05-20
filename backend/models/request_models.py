"""
Request/response contracts for the generate API.

We validate language against an explicit allow-list so unsupported targets never
reach the LLM (saves cost and avoids confusing multi-language output).
"""

from typing import Optional

from pydantic import BaseModel, Field, field_validator

SUPPORTED_LANGUAGES: frozenset[str] = frozenset({
    "python", "cpp", "java", "javascript", "typescript", "go", "rust",
    "flutter", "dart", "html", "css", "tailwind", "kotlin", "swift",
    "php", "csharp", "ruby", "sql"
})


class GenerateRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="The coding problem or question to solve.",
        examples=[
            "Given an array of integers, return indices of the two numbers that add up to a target."
        ],
    )
    language: str = Field(
        ...,
        description="Target programming language: python, cpp, java, or javascript.",
        examples=["python"],
    )

    @field_validator("language", mode="before")
    @classmethod
    def normalize_language(cls, value: object) -> str:
        if not isinstance(value, str):
            raise TypeError("language must be a string")
        return value.strip().lower()

    @field_validator("language")
    @classmethod
    def language_must_be_supported(cls, value: str) -> str:
        if value not in SUPPORTED_LANGUAGES:
            supported = ", ".join(sorted(SUPPORTED_LANGUAGES))
            raise ValueError(f"Unsupported language '{value}'. Supported: {supported}")
        return value

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, value: str) -> str:
        """Reject empty or whitespace-only questions after strip."""
        stripped = value.strip()
        if not stripped:
            raise ValueError("question cannot be empty or whitespace only")
        return stripped


class GenerateResponse(BaseModel):
    explanation: str = Field(..., description="Step-by-step explanation of the solution.")
    complexity: str = Field(..., description="Time and space complexity analysis.")
    code: str = Field(..., description="Complete solution code.")


class ErrorResponse(BaseModel):
    detail: str
    error_code: Optional[str] = None
