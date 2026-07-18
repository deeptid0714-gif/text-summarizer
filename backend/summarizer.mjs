const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "for",
  "from",
  "has",
  "have",
  "in",
  "into",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "our",
  "that",
  "the",
  "their",
  "this",
  "to",
  "was",
  "were",
  "will",
  "with",
  "you",
  "your",
]);

function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter((word) => word.length > 2);
}

function splitIntoSentences(text) {
  return (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function scoreSentence(sentence, wordFrequencies) {
  const words = tokenize(sentence).filter((word) => !STOP_WORDS.has(word));

  if (words.length === 0) {
    return 0;
  }

  return words.reduce((score, word) => score + (wordFrequencies.get(word) || 0), 0) + words.length / 4;
}

function formatSummary(summary) {
  const cleaned = summary.replace(/\s+/g, " ").trim();

  if (!cleaned) {
    return "The main idea is that the content is important and worth reviewing.";
  }

  if (cleaned.length > 190) {
    return `${cleaned.slice(0, 187).trimEnd()}...`;
  }

  return cleaned;
}

export function generateFallbackSummary(text) {
  const cleanText = (text || "").replace(/\s+/g, " ").trim();

  if (!cleanText) {
    return "No content was provided to summarize.";
  }

  const sentences = splitIntoSentences(cleanText);
  const words = tokenize(cleanText).filter((word) => !STOP_WORDS.has(word));
  const wordFrequencies = new Map();

  words.forEach((word) => {
    wordFrequencies.set(word, (wordFrequencies.get(word) || 0) + 1);
  });

  const scoredSentences = sentences.map((sentence) => ({
    sentence,
    score: scoreSentence(sentence, wordFrequencies),
  }));

  const selected = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(2, scoredSentences.length))
    .map((entry) => entry.sentence)
    .sort((a, b) => sentences.indexOf(a) - sentences.indexOf(b));

  if (selected.length > 0) {
    const summary = selected.join(" ");
    return formatSummary(summary);
  }

  return formatSummary(`The main idea is that ${cleanText.slice(0, 220)}.`);
}
