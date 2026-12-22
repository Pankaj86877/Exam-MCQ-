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

export interface NumberingSummary {
  total: number;
  answeredCount: number;
  missingNumbers: number[];
  duplicateNumbers: number[];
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
 * Identifies boilerplate headers, footers, page counters, and repeated exam disclaimers
 * so they never leak into option D of the last question on a column/page.
 */
function isNoiseLine(line: string, repeatedHeaderLines: Set<string>): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^page\s+\d+(\s*(?:of|\/)\s*\d+)?$/i.test(t)) return true;
  if (/^\d+\s*\/\s*\d+$/.test(t)) return true;
  if (/^--\s*\d+\s+of\s+\d+\s*--$/i.test(t)) return true;
  if (/\|\s*page\s+\d+\s*$/i.test(t)) return true;
  if (/^practice\s+material\s+only\b/i.test(t)) return true;
  if (/^not\s+an\s+official\b/i.test(t)) return true;
  if (/^score\s*:\s*[_.\s]*\/\s*\d+/i.test(t)) return true;
  if (/^name\s*:\s*_{2,}/i.test(t)) return true;
  if (/^choose\s+one\s+correct\s+answer\b/i.test(t)) return true;
  if (/^answer\s+key\s+is\s+on\s+page\b/i.test(t)) return true;
  if (/^check\s+your\s+answers\s+after\s+completing\b/i.test(t)) return true;
  if (/^mixed\s+mcqs\s*\|/i.test(t)) return true;
  if (/^\d+\s+questions?\s*\|\s*\d+\s+minutes?/i.test(t)) return true;
  if (repeatedHeaderLines.has(t.toLowerCase())) return true;
  return false;
}

/**
 * Finds lines appearing verbatim multiple times (typically running headers/footers on every page).
 */
function findRepeatedBoilerplate(rawText: string): Set<string> {
  const counts = new Map<string, number>();
  for (const rawLine of rawText.split("\n")) {
    const t = rawLine.trim().toLowerCase();
    if (t.length < 10 || t.length > 140) continue;
    // Skip lines that look like questions or options
    if (/^(?:q\.?\s*)?\d{1,3}\s*[.)]\s+/.test(t)) continue;
    if (/^\(?[a-e]\s*[).]\s+/.test(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const repeated = new Set<string>();
  for (const [line, count] of counts.entries()) {
    if (count >= 2) repeated.add(line);
  }
  return repeated;
}

/**
 * Strips inline trailing footer text that got appended onto the last option line.
 */
function stripTrailingBoilerplate(text: string): string {
  return text
    .replace(/\s*Practice\s+material\s+only[\s\S]*$/i, "")
    .replace(/\s*--\s*\d+\s+of\s+\d+\s*--[\s\S]*$/i, "")
    .replace(/\s*Page\s+\d+\s*(?:of|\/)\s*\d+\s*$/i, "")
    .replace(/\s+\d+\s*\/\s*\d+\s*$/, "")
    .replace(/\s*Score\s*:\s*[_.\s]*\/\s*\d+[\s\S]*$/i, "")
    .replace(/\s*ANSWER\s*KEY[\s\S]*$/i, "")
    .trim();
}

/**
 * Strips pdf-parse/unpdf page dividers and extracts any Answer Key page or trailing section.
 */
function splitAnswerKey(rawText: string): {
  bodyText: string;
  answerMap: Map<number, string>;
} {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\n?\s*--\s*\d+\s+of\s+\d+\s*--\s*\n?/gi, "\n");

  const answerMap = new Map<number, string>();

  // Match the last standalone ANSWER KEY / Answer Key / ANSWERS heading
  const keyHeadingRegex = /(?:^|\n)\s*(?:ANSWER\s*KEY|Answer\s*Key|ANSWERS\s*KEY|ANSWERS)\s*(?:\n|$|[:\-—])/gi;
  let lastMatch: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = keyHeadingRegex.exec(normalized)) !== null) {
    lastMatch = m;
  }

  let bodyText = normalized;
  if (lastMatch && lastMatch.index !== undefined) {
    const keySection = normalized.slice(lastMatch.index);
    // Parse entries like: "01. D", "1: B", "1. (B)", "Q1: C", "1 - D", "1) A"
    const entryRegex =
      /(?:^|[\s,;|\n])(?:Q\.?\s*)?0*(\d{1,3})\s*[:\-.)]\s*\(?([A-Ea-e])\)?(?=\s|$|[,;|])/g;
    let entry: RegExpExecArray | null;
    while ((entry = entryRegex.exec(keySection)) !== null) {
      const qNum = parseInt(entry[1], 10);
      const ans = entry[2].toUpperCase();
      if (qNum >= 1 && qNum <= 300 && !answerMap.has(qNum)) {
        answerMap.set(qNum, ans);
      }
    }

    // Only cut off the body if we actually found answers (or heading is near the end)
    if (answerMap.size >= 3 || lastMatch.index > normalized.length * 0.5) {
      bodyText = normalized.slice(0, lastMatch.index);
    }
  }

  return { bodyText, answerMap };
}

/**
 * Splits lines where a new question number was accidentally concatenated after an option
 * (common in two-column PDFs where the right column starts on the same baseline).
 */
function splitInlineQuestions(text: string): string[] {
  const expanded: string[] = [];
  for (const line of text.split("\n")) {
    // Only split before an inline "Q11. " or "11. <Capital>" when it doesn't look like a prose number
    const parts = line.split(
      /(?<=[^\n])\s+(?=Q\.?\s*0*\d{1,3}\s*[.)]\s+[A-Z"'(])/
    );
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed) expanded.push(trimmed);
    }
  }
  return expanded;
}

/**
 * Extracts options (A–E) from a question block supporting:
 *   (A) ... (B) ... (C) ... (D) ...
 *   A. ... B. ... C. ... D. ...
 *   A) ... B) ... C) ... D) ...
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

  const expMatch = working.match(
    /\n\s*(?:Explanation|Solution|Exp|Sol)\s*[:\-]\s*([\s\S]+)$/i
  );
  if (expMatch && expMatch.index !== undefined) {
    explanation = cleanInlineWhitespace(expMatch[1]);
    working = working.slice(0, expMatch.index);
  }

  const ansMatch = working.match(
    /(?:^|\n)\s*(?:Answer|Ans|Correct\s*Answer)\s*[:\-]\s*\(?([A-Ea-e])\)?\.?(?=\s|$)/i
  );
  if (ansMatch && ansMatch.index !== undefined) {
    correctAnswer = ansMatch[1].toUpperCase();
    working = working.replace(ansMatch[0], "\n");
  }

  const patterns = [
    /(?:^|[\s\n])\(([A-Ea-e])\)\s+/g,
    /(?:^|[\s\n])([A-Ea-e])\)\s+/g,
    /(?:^|[\s\n])([A-Ea-e])\.\s+/g,
  ];

  let bestMatches: Array<{ label: string; start: number; contentStart: number }> = [];

  for (const regex of patterns) {
    const found: Array<{ label: string; start: number; contentStart: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = regex.exec(working)) !== null) {
      const label = m[1].toUpperCase();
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
    const rawOpt = cleanInlineWhitespace(working.slice(entry.contentStart, end));
    const cleanOpt =
      idx === bestMatches.length - 1 ? stripTrailingBoilerplate(rawOpt) : rawOpt;
    return {
      label: entry.label,
      text: cleanOpt,
    };
  });

  return { questionText, options, correctAnswer, explanation };
}

/**
 * Computes numbering stats (total, answer count, missing gaps, duplicates) for review warnings.
 */
export function getQuestionNumberingSummary(
  questions: Array<{ questionNumber?: number | null; correctAnswer?: string | null }>
): NumberingSummary {
  const seen = new Map<number, number>();
  let answeredCount = 0;
  let maxNum = 0;

  for (const q of questions) {
    if (q.correctAnswer) answeredCount++;
    if (typeof q.questionNumber === "number" && q.questionNumber > 0) {
      seen.set(q.questionNumber, (seen.get(q.questionNumber) || 0) + 1);
      if (q.questionNumber > maxNum) maxNum = q.questionNumber;
    }
  }

  const missingNumbers: number[] = [];
  const duplicateNumbers: number[] = [];

  for (let n = 1; n <= maxNum; n++) {
    if (!seen.has(n)) missingNumbers.push(n);
  }
  for (const [num, count] of seen.entries()) {
    if (count > 1) duplicateNumbers.push(num);
  }

  return {
    total: questions.length,
    answeredCount,
    missingNumbers,
    duplicateNumbers: duplicateNumbers.sort((a, b) => a - b),
  };
}

/**
 * Deterministic instant MCQ parser for single- and two-column Indian exam papers.
 * - Handles leading-zero numbering (01., 02.)
 * - Splits inline merged questions across columns
 * - Strips running headers/footers cleanly
 * - Detects trailing/separate Answer Key pages and assigns correctAnswer
 * - Sorts ascending by question number and removes duplicate question numbers
 */
export function parseMcqsDeterministically(rawText: string): ParsedQuestion[] {
  const { bodyText, answerMap } = splitAnswerKey(rawText);
  const repeatedHeaders = findRepeatedBoilerplate(bodyText);
  const lines = splitInlineQuestions(bodyText);

  const byNumber = new Map<number, ParsedQuestion>();
  const ordered: ParsedQuestion[] = [];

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
        options.length >= 4 && questionText.length >= 8
          ? 0.95
          : options.length >= 2
          ? 0.72
          : 0.5;

      const parsed: ParsedQuestion = {
        questionNumber: currentNumber,
        text: questionText,
        options,
        correctAnswer: correctAnswer ?? answerMap.get(currentNumber) ?? null,
        explanation,
        section: currentSection,
        topic: "General",
        difficulty: "MODERATE",
        confidence,
      };

      const existing = byNumber.get(currentNumber);
      if (!existing || parsed.options.length > existing.options.length) {
        byNumber.set(currentNumber, parsed);
      }
      ordered.push(parsed);
    }

    currentNumber = null;
    currentBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isNoiseLine(line, repeatedHeaders)) {
      continue;
    }

    const section = normalizeSectionTitle(line);
    if (section) {
      flush();
      currentSection = section;
      continue;
    }

    // Match question start: "01. ...", "Q1. ...", "Q.1 ...", "1. ...", "1) ..."
    const qStart = line.match(/^(?:Q\.?\s*)?0*(\d{1,3})\s*[.)]\s+(.+)$/);
    if (qStart) {
      const num = parseInt(qStart[1], 10);
      const rest = qStart[2].trim();
      const hasQPrefix = /^Q/i.test(line);
      // Allow jumping across columns (e.g., Q10 -> Q11, or out-of-order Q21 -> Q11)
      const looksLikeQuestion =
        num >= 1 &&
        num <= 300 &&
        rest.length >= 4 &&
        (hasQPrefix ||
          !byNumber.has(num) ||
          currentNumber === null ||
          num === currentNumber + 1);

      // Avoid treating an option or numeric sentence continuation ("2.5%...") as a question
      const startsWithDecimal = /^\d/.test(line.slice(qStart[1].length + 1));

      if (looksLikeQuestion && !startsWithDecimal) {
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

  // Prefer deduplicated question-number map sorted in true ascending order
  const deduped = Array.from(byNumber.values()).sort(
    (a, b) => a.questionNumber - b.questionNumber
  );
  return deduped.length > 0 ? deduped : ordered;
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
