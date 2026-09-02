import { describe, it, expect } from "vitest";
import { renderReply, escapeHtml } from "./reply.js";

const recipe = `Courgettes are at their best right now, and this keeps the dairy to a background note.

Courgette and lemon risotto
Serves 1

Ingredients
- 150g risotto rice
- 1 courgette, coarsely grated

Method
1. Soften the onion in the oil over a low heat.
2. Stir in the rice and let it toast for a minute.

Stock cubes are a common hidden source of gluten, so this uses a gluten-free one.`;

describe("renderReply", () => {
  it("leads with the line that says why the meal fits", () => {
    expect(renderReply(recipe)).toContain(
      '<p class="reply-lead">Courgettes are at their best right now, and this keeps the dairy to a background note.</p>',
    );
  });

  it("pairs the dish with the number it serves", () => {
    const html = renderReply(recipe);

    expect(html).toContain("<h3>Courgette and lemon risotto</h3>");
    expect(html).toContain('<span class="serves">Serves 1</span>');
    // The badge sits with the dish it belongs to, not adrift in the prose.
    expect(html).toMatch(/<div class="dish">.*Serves 1.*<\/div>/s);
  });

  it("renders the ingredients as a list and the method as numbered steps", () => {
    const html = renderReply(recipe);

    expect(html).toContain(
      '<ul class="ingredients"><li>150g risotto rice</li><li>1 courgette, coarsely grated</li></ul>',
    );
    expect(html).toContain(
      "<ol class=\"method\"><li>Soften the onion in the oil over a low heat.</li><li>Stir in the rice and let it toast for a minute.</li></ol>",
    );
  });

  it("keeps the closing note after the method as a note", () => {
    expect(renderReply(recipe)).toContain(
      '<p class="note">Stock cubes are a common hidden source of gluten, so this uses a gluten-free one.</p>',
    );
  });

  it("leaves a list that follows the method where the agent put it", () => {
    const html = renderReply(
      "Method\n1. Boil it.\n- A wedge of lime\n- Chopped coriander",
    );

    // The bullets are a garnish list, not ingredients hoisted above the steps.
    expect(html.indexOf('class="method"')).toBeLessThan(
      html.indexOf('class="ingredients"'),
    );
  });

  it("keeps a Serves line that has no dish above it", () => {
    // Nothing consumed it, so dropping it would lose the one line telling the
    // diner how many people the recipe is for.
    expect(renderReply("Serves 4\n- 200g rice")).toContain("Serves 4");
  });

  it("renders a reply that is not a recipe as plain paragraphs", () => {
    // The agent is told to refuse multi-day planning and offer what it can do,
    // so a reply with no recipe in it is a normal answer, not a broken one.
    const html = renderReply(
      "I can't plan a whole week yet.\nAsk me for one meal and I'll sort you out.",
    );

    expect(html).toContain(
      '<p class="reply-lead">I can&#39;t plan a whole week yet.</p>',
    );
    expect(html).toContain("<p>Ask me for one meal and I&#39;ll sort you out.</p>");
    expect(html).not.toContain("<h3>");
  });

  it("treats a markdown-decorated section heading as a heading", () => {
    // Observed from the real agent: the prompt writes the headings bare, but
    // the model reaches for markdown anyway and the literal ** leaked onto the
    // page above the styled label.
    const html = renderReply(
      "**Ingredients**\n- 100g orzo\n\n### Method:\n1. Boil it.",
    );

    expect(html).not.toContain("**");
    expect(html).not.toContain("###");
    expect(html).toContain('<ul class="ingredients"><li>100g orzo</li></ul>');
    expect(html).toContain('<ol class="method"><li>Boil it.</li></ol>');
  });

  it("renders markdown emphasis as bold rather than printing the stars", () => {
    const html = renderReply("This is a **shared meal**, so one dish.");

    expect(html).toContain("This is a <b>shared meal</b>, so one dish.");
  });

  it("escapes the reply, so a recipe can mention < without becoming markup", () => {
    const html = renderReply("Chill to <5°C.\n- <script>alert(1)</script>");

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;5°C.");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("escapeHtml", () => {
  it("escapes everything that could end an attribute or open a tag", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });
});
