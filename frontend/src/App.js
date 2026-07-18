import React, { useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = process.env.REACT_APP_API_URL || "";

function App() {
  const [text, setText] = useState("");
  const [summary, setSummary] = useState("");
  const [pdfFile, setPdfFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const handleSummarizeText = async () => {
    if (!text.trim()) {
      setError("Type or paste some text before summarizing.");
      return;
    }

    setLoading(true);
    setError("");
    setSummary("");

    try {
      const response = await axios.post(`${API_BASE}/summarize`, { text });
      setSummary(response.data.summary);
      setStatusNote(response.data.note || "");
    } catch (err) {
      setError(err.response?.data?.error || "Sorry, I couldn't summarize that text right now. Please try again in a moment.");
      setStatusNote("");
    } finally {
      setLoading(false);
    }
  };

  const handleSummarizePdf = async () => {
    if (!pdfFile) {
      setError("Choose a PDF file before summarizing.");
      return;
    }

    setLoading(true);
    setError("");
    setSummary("");

    const formData = new FormData();
    formData.append("pdf", pdfFile);

    try {
      const response = await axios.post(`${API_BASE}/summarize-pdf`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSummary(response.data.summary);
      setStatusNote(response.data.note || "");
    } catch (err) {
      setError(err.response?.data?.error || "Sorry, I couldn't read that PDF right now. Please try again in a moment.");
      setStatusNote("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="hero">
        <h1>Text Summarizer</h1>
        <p>
          Paste an article, notes, or upload a PDF — we will turn it into a clear,
          easy-to-read summary in plain language.
        </p>
      </header>

      <main className="card">
        <section className="section">
          <h2>Summarize text</h2>
          <label htmlFor="text-input" className="label">
            Your text
          </label>
          <textarea
            id="text-input"
            rows="8"
            className="textarea"
            placeholder="Paste your article, essay, or notes here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
          />
          <button
            type="button"
            className="button primary"
            onClick={handleSummarizeText}
            disabled={loading}
          >
            {loading ? "Working on it..." : "Summarize text"}
          </button>
        </section>

        <div className="divider">
          <span>or</span>
        </div>

        <section className="section">
          <h2>Summarize a PDF</h2>
          <label htmlFor="pdf-input" className="label">
            Upload a PDF
          </label>
          <input
            id="pdf-input"
            type="file"
            accept="application/pdf"
            className="file-input"
            onChange={(e) => setPdfFile(e.target.files[0] || null)}
            disabled={loading}
          />
          {pdfFile && <p className="file-name">Selected: {pdfFile.name}</p>}
          <button
            type="button"
            className="button secondary"
            onClick={handleSummarizePdf}
            disabled={loading}
          >
            {loading ? "Reading your PDF..." : "Summarize PDF"}
          </button>
        </section>

        {(error || summary || loading) && (
          <section className="output">
            <h2>Your summary</h2>
            {loading && <p className="status">Hang tight — we are putting this into plain words for you.</p>}
            {statusNote && <p className="status">{statusNote}</p>}
            {error && <p className="error">{error}</p>}
            {!loading && summary && <div className="summary">{summary}</div>}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
