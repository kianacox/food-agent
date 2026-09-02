// The agent answers in plain text, in the shape the system prompt fixes: a line
// on why the meal fits, the dish, "Serves N", "Ingredients", a numbered
// "Method", then any closing note. This turns that into a recipe card.
//
// Everything here is presentation. The parse is deliberately loose — a reply
// that breaks the shape (the agent declining a week of meals, say) still has to
// read properly, so anything unrecognised stays a paragraph.

const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Every reply is model output, so nothing reaches the page unescaped. */
export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => ESCAPES[char]);

/**
 * The prompt asks for plain text and the model writes markdown anyway, so the
 * little of it that turns up is honoured rather than printed. Runs after
 * escaping, on text that can no longer contain a tag of its own.
 */
const emphasise = (text) =>
  escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

/** Strips the markdown a line may have been dressed in before it is matched. */
const bare = (line) => line.replace(/^#{1,6}\s*/, "").replace(/[*_:]/g, "").trim();

const isServes = (line) => /^serves\b/i.test(bare(line));
const isSectionHeading = (line) => /^(ingredients|method)$/i.test(bare(line));
const isBullet = (line) => /^[-*]\s+/.test(line);
const isStep = (line) => /^\d+[.)]\s+/.test(line);

export function renderReply(text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const out = [];
  let ingredients = [];
  let steps = [];
  let pastMethod = false;

  const flush = () => {
    if (ingredients.length > 0) {
      out.push(
        `<p class="section">Ingredients</p><ul class="ingredients">${ingredients.join("")}</ul>`,
      );
      ingredients = [];
    }
    if (steps.length > 0) {
      out.push(
        `<p class="section">Method</p><ol class="method">${steps.join("")}</ol>`,
      );
      steps = [];
      pastMethod = true;
    }
  };

  lines.forEach((line, i) => {
    // The headings are structure, not content — the lists carry their own.
    if (isSectionHeading(line)) return;

    if (isBullet(line)) {
      ingredients.push(`<li>${emphasise(line.replace(/^[-*]\s+/, ""))}</li>`);
      return;
    }
    if (isStep(line)) {
      steps.push(`<li>${emphasise(line.replace(/^\d+[.)]\s+/, ""))}</li>`);
      return;
    }

    flush();

    // The dish is the line "Serves N" follows — the one structural landmark the
    // reply reliably has. Guessing from punctuation instead turned every short
    // sentence in a non-recipe reply into a heading.
    if (isServes(lines[i + 1] ?? "")) {
      out.push(
        `<div class="dish"><h3>${emphasise(line)}</h3><span class="serves">${escapeHtml(bare(lines[i + 1]))}</span></div>`,
      );
      return;
    }
    if (isServes(line)) return; // consumed by the dish above

    if (out.length === 0) out.push(`<p class="reply-lead">${emphasise(line)}</p>`);
    else if (pastMethod) out.push(`<p class="note">${emphasise(line)}</p>`);
    else out.push(`<p>${emphasise(line)}</p>`);
  });

  flush();

  return `<div class="reply">${out.join("")}</div>`;
}
