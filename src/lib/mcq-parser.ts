export interface ParsedOption {
  label: string;
  text: string;
}

export interface ParsedQuestion {
  questionNumber: number;
  text: string;
  options: ParsedOption[];
  correctAnswer: string | null;
  explanation: string | null;
  section: string;
  topic: string;
  difficulty: "EASY" | "MODERATE" | "HARD";
  confidence: number;
}

function cleanInlineWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeSectionTitle(line: string): string | null {
  const trimmed = line.trim();
  const match = trimmed.match(
    /^(?:SECTION|Section|PART|Part)\s+[A-Z0-9]+\s*[—–\-:]\s*(.+)$/
  );
  if (!match) return null;
  return cleanInlineWhitespace(match[1].replace(/\(Q\d+.*?\)/i, "").trim());
}

/**
 * Extracts options (A–E) from a question block supporting:
 *   (A) ... (B) ... (C) ... (D) ...
 *   A. ... B. ... C. ... D. ...
 *   a) ... b) ... c) ... d) ...
 */
function extractOptionsAndBody(block: string): {
  questionText: string;
  options: ParsedOption[];
  correctAnswer: string | null;
  explanation: string | null;
} {
  let working = block;
  let correctAnswer: string | null = null;
  let explanation: string | null = null;

  // Pull trailing Explanation / Solution line if present
  const expMatch = working.match(
    /\n\s*(?:Explanation|Solution|Exp|Sol)\s*[:\-]\s*([\s\S]+)$/i
  );
  if (expMatch && expMatch.index !== undefined) {
    explanation = cleanInlineWhitespace(expMatch[1]);
    working = working.slice(0, expMatch.index);
  }

  // Pull Answer / Ans line if present
  const ansMatch = working.match(
    /(?:^|\n)\s*(?:Answer|Ans|Correct\s*Answer)\s*[:\-]\s*\(?([A-Ea-e])\)?\.?(?=\s|$)/i
  );
  if (ansMatch && ansMatch.index !== undefined) {
    correctAnswer = ansMatch[1].toUpperCase();
    working = working.replace(ansMatch[0], "\n");
  }

  // Try matching option markers in priority order: (A), A., A)
  const patterns = [
    /(?:^|[\s\n])\(([A-Ea-e])\)\s+/g,
    /(?:^|[\s\n])([A-Ea-e])\.\s+/g,
    /(?:^|[\s\n])([A-Ea-e])\)\s+/g,
  ];

  let bestMatches: Array<{ label: string; start: number; contentStart: number }> = [];

  for (const regex of patterns) {
    const found: Array<{ label: string; start: number; contentStart: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = regex.exec(working)) !== null) {
      const label = m[1].toUpperCase();
      // Keep sequential options starting from A
      const expectedNext = String.fromCharCode(65 + found.length);
      if (label === expectedNext) {
        found.push({
          label,
          start: m.index,
          contentStart: m.index + m[0].length,
        });
      }
    }
    if (found.length >= 2 && found.length > bestMatches.length) {
      bestMatches = found;
    }
  }

  if (bestMatches.length < 2) {
    return {
      questionText: cleanInlineWhitespace(working),
      options: [],
      correctAnswer,
      explanation,
    };
  }

  const questionText = cleanInlineWhitespace(working.slice(0, bestMatches[0].start));
  const options: ParsedOption[] = bestMatches.map((entry, idx) => {
    const end =
      idx + 1 < bestMatches.length ? bestMatches[idx + 1].start : working.length;
    return {
      label: entry.label,
      text: cleanInlineWhitespace(working.slice(entry.contentStart, end)),
    };
  });

  return { questionText, options, correctAnswer, explanation };
}

/**
 * Strips pdf-parse page dividers ("-- 5 of 6 --") and extracts any trailing Answer Key map.
 */
function splitAnswerKey(rawText: string): {
  bodyText: string;
  answerMap: Map<number, string>;
} {
  const withoutPageMarkers = rawText.replace(/\n?\s*--\s*\d+\s+of\s+\d+\s*--\s*\n?/gi, "\n");
  const answerMap = new Map<number, string>();

  const keyHeadingMatch = withoutPageMarkers.match(
    /(?:^|\n)\s*(?:ANSWER\s*KEY|Answer\s*Key|ANSWERS)\b[\s\S]*$/
  );

  let bodyText = withoutPageMarkers;
  if (keyHeadingMatch && keyHeadingMatch.index !== undefined) {
    const keySection = keyHeadingMatch[0];
    bodyText = withoutPageMarkers.slice(0, keyHeadingMatch.index);

    // Match formats like: "1: B", "1. (B)", "Q1: C", "1 - D", "1) A"
    const entryRegex = /(?:^|[\s,;])(?:Q\.?\s*)?(\d{1,3})\s*[:\-.)]\s*\(?([A-Ea-e])\)?(?=\s|$|[,;])/g;
    let m: RegExpExecArray | null;
    while ((m = entryRegex.exec(keySection)) !== null) {
      const qNum = parseInt(m[1], 10);
      const ans = m[2].toUpperCase();
      if (qNum >= 1 && qNum <= 300 && !answerMap.has(qNum)) {
        answerMap.set(qNum, ans);
      }
    }
  }

  return { bodyText, answerMap };
}

/**
 * Deterministic instant MCQ parser for standard Indian exam papers (IBPS, SBI, SSC, RRB).
 * Avoids LLM truncation and handles 100+ questions in milliseconds.
 */
export function parseMcqsDeterministically(rawText: string): ParsedQuestion[] {
  const { bodyText, answerMap } = splitAnswerKey(rawText.replace(/\r\n/g, "\n"));
  const lines = bodyText.split("\n");
  const questions: ParsedQuestion[] = [];

  let currentSection = "General";
  let currentNumber: number | null = null;
  let currentBuffer: string[] = [];

  const flush = () => {
    if (currentNumber === null) return;
    const joined = currentBuffer.join("\n").trim();
    if (!joined) {
      currentNumber = null;
      currentBuffer = [];
      return;
    }

    const { questionText, options, correctAnswer, explanation } =
      extractOptionsAndBody(joined);

    if (questionText.length >= 5 && options.length >= 2) {
      const confidence =
        options.length >= 4 && questionText.length >= 10
          ? 0.94
          : options.length >= 2
          ? 0.72
          : 0.5;

      questions.push({
        questionNumber: currentNumber,
        text: questionText,
        options,
        correctAnswer: correctAnswer ?? answerMap.get(currentNumber) ?? null,
        explanation,
        section: currentSection,
        topic: "General",
        difficulty: "MODERATE",
        confidence,
      });
    }

    currentNumber = null;
    currentBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Skip repeated page headers/footers like "Page 2 of 10" or "... | Page 2"
    if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(line) || /\|\s*page\s+\d+\s*$/i.test(line)) {
      continue;
    }

    const section = normalizeSectionTitle(line);
    if (section) {
      flush();
      currentSection = section;
      continue;
    }

    // Match question start: "Q1. ...", "Q.1 ...", "1. ...", "1) ..."
    // Avoid matching ranges/years/decimals (question number bounded 1..300)
    const qStart = line.match(/^(?:Q\.?\s*)?(\d{1,3})\s*[.)]\s+(.+)$/);
    if (qStart) {
      const num = parseInt(qStart[1], 10);
      const rest = qStart[2];
      // Only treat as a new question if number is reasonable & sequential or Q-prefixed
      const hasQPrefix = /^Q/i.test(line);
      const looksReasonable =
        num >= 1 &&
        num <= 300 &&
        (hasQPrefix ||
          currentNumber === null ||
          num === currentNumber + 1 ||
          (num > currentNumber && num <= currentNumber + 5) ||
          num === 1);

      if (looksReasonable) {
        flush();
        currentNumber = num;
        currentBuffer = [rest];
        continue;
      }
    }

    if (currentNumber !== null) {
      currentBuffer.push(rawLine);
    }
  }

  flush();
  return questions;
}

/**
 * Salvages individual valid JSON question objects from a potentially truncated AI JSON response.
 */
export function parseOrSalvageQuestionsJson(rawOutput: string): ParsedQuestion[] {
  const cleaned = rawOutput
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Fast path: valid full JSON
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      if (Array.isArray(parsed?.questions)) {
        return parsed.questions;
      }
    } catch {
      // Fall through to object-by-object salvage
    }
  }

  // Salvage path: extract complete top-level question objects inside the array
  const salvaged: ParsedQuestion[] = [];
  const arrStart = cleaned.indexOf("[");
  if (arrStart === -1) return salvaged;

  let depth = 0;
  let objStart = -1;
  let inString = false;
  let escaped = false;

  for (let i = arrStart; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      if (depth === 0) objStart = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && objStart !== -1) {
        try {
          const obj = JSON.parse(cleaned.slice(objStart, i + 1));
          if (obj && typeof obj.text === "string" && Array.isArray(obj.options)) {
            salvaged.push(obj);
          }
        } catch {
          // Ignore malformed partial object
        }
        objStart = -1;
      }
    }
  }

  return salvaged;
}

/**
 * Splits long text into ~maxChars chunks on line boundaries for chunked AI parsing.
 */
export function chunkTextByLines(text: string, maxChars = 3000): string[] {
  const lines = text.split("\n");
  const chunks: string[] = [];
  let current = "";

  for (const line of lines) {
    if (current.length + line.length + 1 > maxChars && current.trim()) {
      chunks.push(current.trim());
      current = "";
    }
    current += line + "\n";
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}
