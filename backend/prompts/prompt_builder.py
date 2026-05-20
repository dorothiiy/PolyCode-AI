"""
User-message prompt construction for coding solutions.

System instructions (role, JSON-only behavior) live in the LLM service alongside
the Gemini client so transport concerns and model constraints stay co-located.
This module stays pure: string in, string out — easy to unit test and version.
"""


def build_coding_solution_user_prompt(*, question: str, language: str) -> str:
    """
    Build the user turn. The model must emit a single JSON object — no preamble,
    no markdown, no code fences — only machine-parseable JSON.
    """
    return f"""You solve coding interview problems.

TARGET_LANGUAGE (write the "code" field ONLY in this language): {language}

PROBLEM:
{question}

OUTPUT RULES (strict):
1. Output exactly ONE JSON object and nothing else — no markdown, no ``` fences, no commentary before or after.
2. JSON keys must be exactly: "explanation", "complexity", "code" (all three required, all strings).
3. "explanation": concise algorithm walkthrough (plain text inside the JSON string, not markdown).
4. "complexity": time and space in Big-O with one short sentence of justification each.
5. "code": valid, idiomatic {language} source only — no markdown, no language tag, no fences inside the string.
6. Do not wrap the JSON in backticks. Do not nest JSON. Escape newlines in strings as needed for valid JSON.

Example shape (content is illustrative only):
{{"explanation":"...","complexity":"...","code":"..."}}
"""
