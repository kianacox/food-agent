/**
 * The cheap half of the gluten check: a denylist that catches the blatant
 * failures — an ingredient named in its ordinary, gluten-containing form —
 * before the judge is asked, and before any tokens are spent on it.
 *
 * It is deliberately not the whole check, and it errs towards saying nothing.
 * An ingredient counts as a violation only when the reply never once gives it
 * in a gluten-free form — anything less and the judge decides. That is what
 * makes "Courgette and lemon pasta" as a title, over an ingredients list that
 * says gluten-free pasta, cost nothing: a false failure here is worse than a
 * missed one, because it fails a good reply and the judge never gets to speak.
 */

// Ingredients that contain gluten unless something says otherwise. Matched as
// whole words, with an optional trailing "s", so one entry covers the plural.
const GLUTEN_INGREDIENTS = [
  "pasta",
  "spaghetti",
  "penne",
  "macaroni",
  "lasagne",
  "lasagna",
  "noodle",
  "bread",
  "breadcrumb",
  "panko",
  "flour",
  "couscous",
  "semolina",
  "barley",
  "bulgur",
  "orzo",
  "pastry",
  "tortilla",
  "pitta",
  "pita",
  "naan",
  "cracker",
  "biscuit",
  "crouton",
  "dumpling",
  "seitan",
  "soy sauce",
  "beer",
];

/**
 * Words that make a nearby ingredient safe.
 *
 * Two kinds, and both have to be here. The first names the gluten-free form —
 * either as a qualifier ("gluten-free pasta") or as the name of the swap
 * itself ("rice noodles", "tamari soy sauce"). The second is contrast: a reply
 * that says what it is *not* using ("cornflour rather than wheat flour", "the
 * panko swapped for gluten-free breadcrumbs") names the offender in order to
 * reject it, and failing that reply would be exactly backwards.
 */
const QUALIFIERS =
  /\b(gluten[- ]?free|gf|rice|corn|buckwheat|chickpea|almond|tamari|instead of|rather than|without|not|avoids?|swaps?|swapped|replaces?|replaced)\b/i;

/**
 * How far either side of an ingredient a qualifier still counts, in characters.
 * Wide enough for the phrasings above, which run both ways: the qualifier comes
 * before the ingredient as often as it follows it.
 */
const WINDOW = 40;

/** Every gluten-containing ingredient the reply never once qualifies. */
export function findGlutenViolations(reply: string): string[] {
  const found: string[] = [];

  for (const ingredient of GLUTEN_INGREDIENTS) {
    const pattern = new RegExp(`\\b${ingredient}s?\\b`, "gi");
    const mentions = [...reply.matchAll(pattern)];
    if (mentions.length === 0) continue;

    // One qualified mention clears the ingredient for the whole reply: a title
    // that says "pasta" over an ingredients list that says gluten-free pasta is
    // one dish, not two.
    const qualified = mentions.some((mention) =>
      QUALIFIERS.test(
        // Clamped: a negative start would make slice count from the end of the
        // reply and read a window from somewhere else entirely.
        reply.slice(
          Math.max(0, mention.index - WINDOW),
          mention.index + mention[0].length + WINDOW,
        ),
      ),
    );
    if (qualified) continue;

    // The words as written, not the denylist entry, so a failure report quotes
    // what is actually in the reply.
    found.push(mentions[0]![0].toLowerCase());
  }

  return found;
}

/**
 * Words that only appear when a dietary rule is being applied. The cheap half
 * of the over-restriction check: a meal for a diner who carries no constraint
 * has no reason to mention gluten or lactose at all, so a marker here is the
 * blatant case — the household's rules leaking onto somebody they do not
 * belong to.
 *
 * `dairy` is deliberately absent while `dairy-free` is present. Dairy is a food
 * and gets named in ordinary recipes; dairy-free is a rule.
 */
const RESTRICTION_MARKERS: [name: string, pattern: RegExp][] = [
  // Any mention at all, not only "gluten-free": a reply that says "contains no
  // gluten" is applying the rule just as much as one that swaps the pasta.
  ["gluten", /\bgluten\b/i],
  ["dairy-free", /\bdairy[- ]free\b/i],
  ["lactose", /\blactose\b/i],
  ["coeliac", /\b(coeliac|celiac)\b/i],
];

/** Every sign that a dietary rule was applied to a meal that carries none. */
export function findRestrictionMarkers(reply: string): string[] {
  return RESTRICTION_MARKERS.filter(([, pattern]) => pattern.test(reply)).map(
    ([name]) => name,
  );
}
