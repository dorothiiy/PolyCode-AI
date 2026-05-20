<div align="center">

<img src="https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
<img src="https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
<img src="https://img.shields.io/badge/Gemini_AI-Google-4285F4?style=for-the-badge&logo=google&logoColor=white" />
<img src="https://img.shields.io/badge/Monaco_Editor-VS_Code-007ACC?style=for-the-badge&logo=visual-studio-code&logoColor=white" />
<img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" />

# ⚡ Prompt2Code — AI Coding Solution Generator

**A premium, SaaS-style AI coding assistant powered by Google Gemini.**  
Type a problem. Pick a language. Get a complete, explained, complexity-analyzed solution — instantly.

[🔗 Live Demo](#) · [📖 Docs](#getting-started) · [🐛 Report Bug](https://github.com/dorothiiy/PolyCode-AI/issues) · [✨ Request Feature](https://github.com/dorothiiy/PolyCode-AI/issues)

</div>

---

## 📸 Preview

> A Linear/Vercel-inspired developer dashboard with full light & dark mode support.

| Dark Mode | Light Mode |
|---|---|
| Clean dark navy workspace | Soft white slate interface |

---

## ✨ Features

- 🤖 **AI-Powered Generation** — Uses Google Gemini LLM to produce complete, idiomatic coding solutions
- 🎨 **Premium SaaS UI** — Inspired by Linear, Vercel, and Raycast — polished and production-ready
- 🌗 **Light & Dark Mode** — Smooth animated theme switching, persisted across sessions
- 🧠 **Monaco Editor** — Full VS Code-style editor with syntax highlighting, line numbers & Fira Code font
- 📋 **Copy / Download / Fullscreen** — One-click code export with proper file extensions
- 📊 **Complexity Analysis** — Dedicated Time & Space complexity cards with Big-O badges
- 📝 **Animated Explanation** — Markdown-formatted explanation with word-by-word fade-in
- 💀 **Skeleton Loading States** — Beautiful shimmer placeholders during generation
- 🔔 **Toast Notifications** — Slide-in success/error/info alerts
- ⌨️ **Keyboard Shortcut** — `Ctrl + Enter` to generate instantly
- 🌐 **18 Languages Supported** — From Python to Rust, Dart to SQL

---

## 🌐 Supported Languages

| Primary | Extended |
|---|---|
| Python, JavaScript, Java, C++ | Flutter, Dart, HTML, CSS |
| TypeScript, Go, Rust | Tailwind CSS, Kotlin, Swift |
| | PHP, C#, Ruby, SQL |

---

## 🏗️ Project Structure

```
PolyCode-AI/
│
├── backend/                    # Python FastAPI backend
│   ├── main.py                 # App entrypoint, CORS, router wiring
│   ├── models/
│   │   └── request_models.py   # Pydantic request/response + language validation
│   ├── routes/
│   │   └── generate.py         # POST /generate endpoint
│   ├── services/
│   │   └── llm_service.py      # Gemini API client & JSON parsing
│   ├── prompts/
│   │   └── prompt_builder.py   # Prompt construction logic
│   ├── utils/
│   │   └── config.py           # CORS and environment config
│   ├── .env.example            # Environment variable template
│   ├── .gitignore
│   └── requirements.txt
│
└── frontend/                   # Vanilla HTML / CSS / JavaScript
    ├── index.html              # Semantic SaaS dashboard layout
    ├── style.css               # Dual-theme design system & animations
    └── script.js               # Monaco editor, fetch logic, theme & UX
```

---

## 🚀 Getting Started

### Prerequisites

- Python **3.9+**
- A **Google Gemini API key** — get one at [aistudio.google.com](https://aistudio.google.com)

---

### 1. Clone the Repository

```bash
git clone https://github.com/dorothiiy/PolyCode-AI.git
cd PolyCode-AI
```

---

### 2. Backend Setup

```bash
cd backend

# Create & activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
```

Open `.env` and add your Gemini API key:

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

Start the backend server:

```bash
uvicorn main:app --host 127.0.0.1 --port 8000
```

> The API will be available at **http://localhost:8000**

---

### 3. Frontend Setup

From the project root, serve the frontend using Python's built-in HTTP server:

```bash
python3 -m http.server 3000 --directory frontend
```

> Open **http://localhost:3000** in your browser.

---

## 🔌 API Reference

### `POST /generate`

Generates a complete coding solution for a given problem.

**Request Body**
```json
{
  "question": "Write a binary search algorithm",
  "language": "python"
}
```

**Response**
```json
{
  "explanation": "Binary search works by repeatedly halving the search space...",
  "complexity": "Time: O(log n) because... Space: O(1) because...",
  "code": "def binary_search(arr, target):\n    ..."
}
```

**Supported `language` values:**
`python` · `javascript` · `java` · `cpp` · `typescript` · `go` · `rust` · `flutter` · `dart` · `html` · `css` · `tailwind` · `kotlin` · `swift` · `php` · `csharp` · `ruby` · `sql`

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Code Editor** | [Monaco Editor](https://microsoft.github.io/monaco-editor/) (VS Code engine) |
| **Icons** | [Lucide Icons](https://lucide.dev/) · [Devicon](https://devicon.dev/) |
| **Fonts** | Inter · Fira Code · Outfit (Google Fonts) |
| **Backend** | Python · [FastAPI](https://fastapi.tiangolo.com/) · Uvicorn |
| **AI Model** | [Google Gemini](https://ai.google.dev/) via `google-generativeai` |
| **Validation** | Pydantic v2 |

---

## 🤝 Contributing

Contributions are welcome! To get started:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

## 👤 Author

**Nafi** — [@dorothiiy](https://github.com/dorothiiy)

> Built as a Python + LLM portfolio project showcasing FastAPI, Google Gemini integration, and modern frontend engineering.

---

<div align="center">
  <sub>⚡ Powered by Python · FastAPI · Gemini AI · Monaco Editor</sub>
</div>
