// PROTOTYPE — shared, variant-agnostic bits. Deliberately tiny: state, a module
// registry, and a stubbed send(). Everything about *layout and look* lives in
// the variant files, so no variant is forced into another's shape.

// --- the modularity story -------------------------------------------------
// Every variant renders whatever is in this list. Adding pantry inventory later
// = adding one entry here, and all three layouts pick it up. Removing one =
// deleting the entry. That is the thing this prototype is checking.
export const MODULE_REGISTRY = [
  {
    id: "household",
    label: "Who's eating",
    emoji: "👯",
    status: "live",
    summary: "Kiana + Wednesday",
    body: () => `
      <p class="mod-line"><b>Kiana</b> — gluten swapped, dairy not the star.
        No prawns, no olives.</p>
      <p class="mod-line"><b>Wednesday</b> — no constraints. Loves pasta,
        noodles, cheese, berries.</p>`,
  },
  {
    id: "seasonal",
    label: "In season now",
    emoji: "🍓",
    status: "live",
    summary: "September · 9 things",
    body: () => `
      <ul class="mod-chips">
        ${["courgettes", "runner beans", "sweetcorn", "blackberries", "plums", "leeks", "beetroot", "kale", "apples"]
          .map((x) => `<li>${x}</li>`)
          .join("")}
      </ul>`,
  },
  {
    id: "pantry",
    label: "Pantry",
    emoji: "🥫",
    status: "soon",
    summary: "not wired up yet",
    body: () => `
      <p class="mod-line">What's actually in the cupboard, so suggestions can
        lean on it.</p>
      <ul class="mod-chips ghost">
        <li>rice noodles</li><li>GF soy sauce</li><li>tinned toms</li><li>+ add</li>
      </ul>`,
  },
  {
    id: "shopping",
    label: "Shopping list",
    emoji: "🛒",
    status: "soon",
    summary: "not wired up yet",
    body: () => `
      <ul class="mod-check ghost">
        <li>runner beans</li><li>spring onions</li><li>a lime</li>
      </ul>`,
  },
  {
    id: "week",
    label: "Week plan",
    emoji: "🗓️",
    status: "soon",
    summary: "not wired up yet",
    body: () => `<p class="mod-line">Seven slots, filled from the chat.</p>`,
  },
];

// --- in-memory state (no persistence, on purpose) -------------------------
export const state = {
  target: ["Kiana"],
  enabled: MODULE_REGISTRY.map((m) => m.id),
  thinking: false,
  // Variants re-render wholesale, so the in-flight composer text lives here.
  draft: "",
  messages: [
    {
      from: "agent",
      text: "Hiii! I know what you two can and can't eat, and what's good right now. What are we making? ✨",
    },
  ],
};

export const enabledModules = () =>
  MODULE_REGISTRY.filter((m) => state.enabled.includes(m.id));

const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
export const emit = () => listeners.forEach((fn) => fn());

export async function send(text) {
  if (!text.trim() || state.thinking) return;
  // Which question this is, so the stub's canned replies come back in order
  // however many times the page has been reloaded.
  const turn = state.messages.filter((m) => m.from === "diner").length;

  state.draft = "";
  state.messages.push({ from: "diner", text: text.trim() });
  state.thinking = true;
  emit();

  const res = await fetch(`/api/chat?turn=${turn}`, { method: "POST" });
  const { reply } = await res.json();

  state.thinking = false;
  state.messages.push({ from: "agent", text: reply });
  emit();
}

export function toggleTarget(name) {
  state.target = state.target.includes(name)
    ? state.target.filter((n) => n !== name)
    : [...state.target, name];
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
