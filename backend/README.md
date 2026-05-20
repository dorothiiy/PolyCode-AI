# Coding Solution Generator API

FastAPI backend that generates coding interview solutions using Google Gemini.

## Prerequisites

- Python 3.9+
- A [Gemini API key](https://aistudio.google.com/apikey)

## Setup

1. **Create and activate a virtual environment**

   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate   # Windows: .venv\Scripts\activate
   ```

2. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set your `GEMINI_API_KEY`.

## Run the server

From the `backend` directory:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

## API

### `POST /generate`

Generate a coding solution for a given question and language.

**Request body**

```json
{
  "question": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
  "language": "python"
}
```

**Supported `language` values:** `python`, `cpp`, `java`, `javascript` (case-insensitive; stored normalized).

**Success response (200)**

```json
{
  "explanation": "Use a hash map to store seen values and their indices...",
  "complexity": "Time: O(n), Space: O(n)",
  "code": "def two_sum(nums, target):\n    ..."
}
```

**Error response**

```json
{
  "detail": "Error message",
  "error_code": "validation_error"
}
```

Common `error_code` values from the LLM layer: `invalid_api_key`, `rate_limit`, `json_parse_error`, `malformed_model_output`, `llm_client_error`, `llm_upstream_error`, `empty_model_response`, `llm_unexpected_error`.

### Example with curl

```bash
curl -X POST http://localhost:8000/generate \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Reverse a linked list.",
    "language": "python"
  }'
```

## Project structure

```
backend/
├── main.py                 # FastAPI app, CORS, middleware, error handlers
├── routes/
│   └── generate.py         # POST /generate
├── services/
│   └── llm_service.py      # Gemini client, JSON sanitize/retry, errors
├── models/
│   └── request_models.py   # Pydantic request/response models
├── prompts/
│   └── prompt_builder.py   # LLM prompt construction
├── utils/
│   └── config.py           # Environment configuration
├── requirements.txt
├── .env.example
└── README.md
```
