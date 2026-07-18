# Text Summarizer

A simple full-stack app that turns long text or PDF documents into clear, human-friendly summaries using Google's Gemini API.

## What it does

- Paste any text and get a plain-language summary
- Upload a PDF and read the key points without scrolling through every page
- Responses are written in warm, everyday language — not robotic bullet dumps

## Project structure

```
text-summarizer/
├── backend/          # Express API + Gemini integration
│   ├── server.mjs
│   └── .env          # Your API key (not committed)
└── frontend/         # React UI
    └── src/
```

## Setup

### 1. Install dependencies

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 2. Add your AI API key

Copy the example env file and add your key from Google or OpenAI:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and add one or both keys:

```
# Gemini (Google)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash

# OpenAI (optional fallback or alternate provider)
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4.1-mini

# Provider choice: gemini, openai, or leave unset for Gemini-first fallback
API_PROVIDER=gemini

PORT=5000
```

- If `API_PROVIDER=gemini`, the app uses Google Gemini.
- If `API_PROVIDER=openai`, the app uses OpenAI.
- If `API_PROVIDER` is unset, the app uses Gemini first and falls back to OpenAI if Gemini fails.

### 3. Run the app

Start the backend (terminal 1):

```bash
npm start
```

Start the frontend (terminal 2):

```bash
npm run frontend
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API endpoints

| Method | Route           | Description              |
|--------|-----------------|--------------------------|
| GET    | `/`             | Health check             |
| POST   | `/summarize`    | Summarize plain text     |
| POST   | `/summarize-pdf`| Summarize an uploaded PDF|

## Scripts

| Command           | Description                |
|-------------------|----------------------------|
| `npm start`       | Run the backend server     |
| `npm run frontend`| Run the React dev server   |
| `npm run build`   | Build the frontend         |
| `npm test`        | Run frontend tests         |
