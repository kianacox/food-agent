// PROTOTYPE — shared, variant-agnostic bits. Deliberately tiny: state, a module
// registry, and a stubbed send(). Everything about *layout and look* lives in
// the variant files, so no variant is forced into another's shape.
//
// See CAPABILITY-MAP.md for why the modules are the ones they are.

// A mirror of src/household.ts, hardcoded because the browser cannot import it.
// The real page would fetch this from the server.
export const HOUSEHOLD = {
  diners: [
    {
      name: "Kiana",
      constraints: [
        { type: "substitute", ingredient: "gluten" },
        { type: "avoid_as_primary", ingredient: "dairy" },
      ],
      dislikes: ["prawns", "shrimp", "oysters", "mussels", "olives"],
      safeFoods: [],
    },
    {
      name: "Wednesday",
      constraints: [],
      dislikes: [],
      safeFoods: ["pasta", "rice", "noodles", "berries", "cheese", "bacon"],
    },
  ],
  preferSeasonal: true,
  minimiseUltraProcessed: true,
};

// How each constraint type reads to a person. The wording follows the domain:
// substitute rescues the dish, avoid_as_primary is about the main role only.
const CONSTRAINT_TEXT = {
  exclude: (i) => `no ${i} at all`,
  substitute: (i) => `${i}-free, by swapping not dropping`,
  avoid_as_primary: (i) => `${i} never the main event`,
};

export const dinerByName = (name) =>
  HOUSEHOLD.diners.find((d) => d.name === name);

// --- in-memory state (no persistence, on purpose) -------------------------
export const state = {
  // Who the meal is for. buildSystemPrompt throws on an empty target, so this
  // is never allowed to empty — see toggleTarget.
  target: ["Kiana"],
  enabled: [],
  thinking: false,
  // Variants re-render wholesale, so the in-flight composer text lives here.
  draft: "",
  messages: [
    {
      from: "agent",
      text: "Hiii! Tell me who's eating and what you fancy, and I'll find something that works for all of you. ✨",
    },
  ],
};

// --- the modularity story -------------------------------------------------
// Every variant renders whatever is in this list and knows nothing about any
// particular module. Adding pantry inventory for real = filling in one entry.
//
// A module may be interactive: `body()` returns markup and `wire(el)` attaches
// its behaviour, so a module owns itself and the layout stays dumb.
export const MODULE_REGISTRY = [
  {
    id: "household",
    label: "Who's eating",
    emoji: "👯",
    status: "live",
    // The agent cannot be called without a target, so this one is not
    // removable. A registry entry gets to say so.
    required: true,
    summary: () =>
      state.target.length > 1 ? "shared meal" : state.target[0] ?? "nobody yet",
    body: () => `
      <p class="mod-note">Pick everyone this meal is for. More than one makes it
        a <b>shared meal</b> — one dish that works for all of them.</p>
      <div class="mod-diners">
        ${HOUSEHOLD.diners
          .map((d) => {
            const on = state.target.includes(d.name);
            const rules = d.constraints
              .map((c) => CONSTRAINT_TEXT[c.type](c.ingredient))
              .join(" · ");
            return `
              <button class="mod-diner" data-diner="${d.name}" aria-pressed="${on}">
                <span class="mod-tick">${on ? "✓" : ""}</span>
                <span class="mod-diner-text">
                  <b>${d.name}</b>
                  <small>${rules || "eats anything"}</small>
                </span>
              </button>`;
          })
          .join("")}
      </div>`,
    wire: (el) =>
      el.querySelectorAll("[data-diner]").forEach((b) =>
        b.addEventListener("click", () => toggleTarget(b.dataset.diner)),
      ),
  },
  {
    id: "kitchen",
    label: "Kitchen rules",
    emoji: "🥄",
    status: "live",
    summary: () => "always on",
    // household.preferSeasonal / minimiseUltraProcessed — the real reason
    // replies talk about what is in season.
    body: () => `
      <ul class="mod-rules">
        ${[
          HOUSEHOLD.preferSeasonal && "Prefer what's in season",
          HOUSEHOLD.minimiseUltraProcessed && "Go easy on ultra-processed stuff",
        ]
          .filter(Boolean)
          .map((r) => `<li>${r}</li>`)
          .join("")}
      </ul>
      <p class="mod-note">Applies to every meal, whoever it's for.</p>`,
  },
  {
    id: "pantry",
    label: "Pantry",
    emoji: "🥫",
    status: "soon",
    summary: () => "not built yet",
    body: () => `
      <p class="mod-note">What's actually in the cupboard, so a suggestion can
        lean on what you already have.</p>
      <ul class="mod-chips ghost">
        <li>rice noodles</li><li>GF soy sauce</li><li>tinned toms</li><li>+ add</li>
      </ul>`,
  },
  {
    id: "shopping",
    label: "Shopping list",
    emoji: "🛒",
    status: "soon",
    summary: () => "not built yet",
    body: () => `
      <p class="mod-note">What's missing for the meals you said yes to.</p>
      <ul class="mod-check ghost">
        <li>runner beans</li><li>spring onions</li><li>a lime</li>
      </ul>`,
  },
];

state.enabled = MODULE_REGISTRY.map((m) => m.id);

export const enabledModules = () =>
  MODULE_REGISTRY.filter((m) => state.enabled.includes(m.id));

const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
export const emit = () => listeners.forEach((fn) => fn());

/**
 * Add or remove a diner from the target.
 *
 * Refuses to remove the last one: buildSystemPrompt throws on an empty target,
 * so "nobody is eating" is a state the UI must not be able to reach.
 */
export function toggleTarget(name) {
  const on = state.target.includes(name);
  if (on && state.target.length === 1) {
    state.notice = "Somebody has to be eating!";
    emit();
    return;
  }
  state.notice = null;
  state.target = on
    ? state.target.filter((n) => n !== name)
    : // Household order, so the chips never reshuffle as you click.
      HOUSEHOLD.diners
        .map((d) => d.name)
        .filter((n) => state.target.includes(n) || n === name);
  emit();
}

export async function send(text) {
  if (!text.trim() || state.thinking) return;
  // Which question this is, so the stub's canned replies come back in order
  // however many times the page has been reloaded.
  const turn = state.messages.filter((m) => m.from === "diner").length;

  state.draft = "";
  state.notice = null;
  // Stamped with the target it was sent for: the target is per-message in the
  // real thing too, since it is baked into that call's system prompt.
  state.messages.push({
    from: "diner",
    text: text.trim(),
    target: [...state.target],
  });
  state.thinking = true;
  emit();

  const res = await fetch(`/api/chat?turn=${turn}`, { method: "POST" });
  const { reply } = await res.json();

  state.thinking = false;
  state.messages.push({ from: "agent", text: reply });
  emit();
}

// Tiny DOM helper so variants can stay declarative without a framework.
export function html(strings, ...values) {
  const el = document.createElement("div");
  el.innerHTML = String.raw({ raw: strings }, ...values).trim();
  return el.firstElementChild;
}

export const escape = (s) =>
  s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
