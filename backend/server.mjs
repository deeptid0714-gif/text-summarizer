import dotenv from "dotenv";
import express from "express";
import bodyParser from "body-parser";
import multer from "multer";
import fs from "fs";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { generateFallbackSummary } from "./summarizer.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const app = express();

app.use(cors());
app.use(bodyParser.json({ limit: "10mb" }));

const openAIClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
const openAIModel = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const geminiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;
const geminiModel = geminiClient?.getGenerativeModel({
  model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
});
const apiProvider = (process.env.API_PROVIDER || "").toLowerCase();

if (!geminiClient && !openAIClient) {
  console.warn(
    "No AI provider is configured. The app will use its built-in fallback summarizer for now."
  );
}

const SUMMARY_PROMPT = (content) =>
  `You are a friendly assistant who explains things in plain, everyday language.
Summarize the following content so anyone can understand it quickly.
Use short paragraphs or bullet points, keep the tone warm and natural, and avoid jargon.

Content:
${content}`;

async function generateSummaryWithGemini(content) {
  const result = await geminiModel.generateContent(SUMMARY_PROMPT(content));
  return result.response.text();
}

function extractOpenAIText(response) {
  if (typeof response.output_text === "string" && response.output_text.trim()) {
    return response.output_text;
  }
  if (Array.isArray(response.output)) {
    return response.output
      .flatMap((item) =>
        item.type === "message"
          ? item.content
              .filter((content) => content.type === "output_text" && content.text)
              .map((content) => content.text)
          : []
      )
      .join("");
  }
  return "";
}

async function generateSummaryWithOpenAI(content) {
  const response = await openAIClient.responses.create({
    model: openAIModel,
    input: SUMMARY_PROMPT(content),
  });
  const text = extractOpenAIText(response);
  return text || "";
}

async function generateSummary(content) {
  const fallbackSummary = generateFallbackSummary(content);

  const toResult = (summary, usedFallback, reason) => ({
    summary: summary || fallbackSummary,
    usedFallback,
    reason,
  });

  if (apiProvider === "openai") {
    if (!openAIClient) {
      console.warn("OPENAI_API_KEY is missing; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service is not configured, so a built-in fallback summary was used.");
    }

    try {
      const summary = await generateSummaryWithOpenAI(content);
      if (summary && summary.trim()) {
        return toResult(summary, false, null);
      }

      console.warn("OpenAI returned an empty response; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service returned an empty response, so a built-in fallback summary was used.");
    } catch (error) {
      console.warn("OpenAI summarization failed, using fallback summarizer:", error.message);
      return toResult(fallbackSummary, true, "The AI service was unavailable, so a built-in fallback summary was used.");
    }
  }

  if (apiProvider === "gemini") {
    if (!geminiClient) {
      console.warn("GEMINI_API_KEY is missing; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service is not configured, so a built-in fallback summary was used.");
    }

    try {
      const summary = await generateSummaryWithGemini(content);
      if (summary && summary.trim()) {
        return toResult(summary, false, null);
      }

      console.warn("Gemini returned an empty response; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service returned an empty response, so a built-in fallback summary was used.");
    } catch (error) {
      console.warn("Gemini summarization failed, using fallback summarizer:", error.message);
      return toResult(fallbackSummary, true, "The AI service was unavailable, so a built-in fallback summary was used.");
    }
  }

  if (geminiClient) {
    try {
      const summary = await generateSummaryWithGemini(content);
      if (summary && summary.trim()) {
        return toResult(summary, false, null);
      }

      console.warn("Gemini returned an empty response; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service returned an empty response, so a built-in fallback summary was used.");
    } catch (error) {
      if (openAIClient) {
        console.warn("Gemini failed, trying OpenAI:", error.message);
        try {
          const summary = await generateSummaryWithOpenAI(content);
          if (summary && summary.trim()) {
            return toResult(summary, false, null);
          }

          console.warn("OpenAI returned an empty response; using fallback summarizer.");
          return toResult(fallbackSummary, true, "The AI service returned an empty response, so a built-in fallback summary was used.");
        } catch (openAiError) {
          console.warn("OpenAI failed too, using fallback summarizer:", openAiError.message);
          return toResult(fallbackSummary, true, "The AI service was unavailable, so a built-in fallback summary was used.");
        }
      }

      console.warn("Gemini failed, using fallback summarizer:", error.message);
      return toResult(fallbackSummary, true, "The AI service was unavailable, so a built-in fallback summary was used.");
    }
  }

  if (openAIClient) {
    try {
      const summary = await generateSummaryWithOpenAI(content);
      if (summary && summary.trim()) {
        return toResult(summary, false, null);
      }

      console.warn("OpenAI returned an empty response; using fallback summarizer.");
      return toResult(fallbackSummary, true, "The AI service returned an empty response, so a built-in fallback summary was used.");
    } catch (error) {
      console.warn("OpenAI failed, using fallback summarizer:", error.message);
      return toResult(fallbackSummary, true, "The AI service was unavailable, so a built-in fallback summary was used.");
    }
  }

  return toResult(fallbackSummary, true, "No AI provider is configured, so a built-in fallback summary was used.");
}

function getFriendlyErrorMessage(error) {
  const status = error?.status ?? error?.response?.status;

  if (status === 429) {
    return "Your AI key has exceeded its quota or rate limit. Verify billing/quota for Gemini or OpenAI, or use a different API key.";
  }
  if (status === 404) {
    return "The AI model is not available. Check your GEMINI_MODEL or OPENAI_MODEL settings in backend/.env.";
  }
  if (status === 401 || status === 403) {
    return "Your AI key looks invalid or unauthorized. Double-check backend/.env.";
  }

  return null;
}

const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({ dest: uploadDir });

function removeFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error("Could not delete uploaded file:", err.message);
  }
}

app.get("/", (_req, res) => {
  res.json({ status: "ok", message: "Text Summarizer API is running" });
});

app.post("/summarize", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim() === "") {
      return res.status(400).json({ error: "Please paste some text to summarize." });
    }

    const { summary, usedFallback, reason } = await generateSummary(text.trim());
    res.json({ summary, usedFallback, note: reason || null });
  } catch (error) {
    console.error("Text summarization error:", error);
    res.status(500).json({
      error: getFriendlyErrorMessage(error) || "Sorry, I couldn't summarize your text right now. Please try again in a moment.",
    });
  }
});

app.post("/summarize-pdf", upload.single("pdf"), async (req, res) => {
  const filePath = req.file ? path.resolve(req.file.path) : null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a PDF file first." });
    }

    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);

    const extractedText = pdfData.text.replace(/\s+/g, " ").trim();

    if (!extractedText) {
      return res.status(400).json({ error: "This PDF does not contain readable text." });
    }

    const trimmedText = extractedText.substring(0, 12000);
    const { summary, usedFallback, reason } = await generateSummary(trimmedText);

    removeFile(filePath);
    res.json({ summary, usedFallback, note: reason || null });
  } catch (error) {
    removeFile(filePath);
    console.error("PDF summarization error:", error);
    res.status(500).json({
      error: getFriendlyErrorMessage(error) || "Sorry, I couldn't read that PDF right now. Please try again in a moment.",
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
