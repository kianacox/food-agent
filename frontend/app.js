// The whole browser side of the food agent. It holds the conversation and who
// the meal is for, and it holds nothing else: every decision about what to cook
// belongs to the agent behind /api/chat.
//
// No framework, on purpose. The only things that change after load are the
// stream (append-only), one card in the rail, and the notice line — so each is
// updated in place. A full re-render would cost the composer its focus and
// caret on every keystroke, which is the usual reason to reach for one.
import { renderReply, escapeHtml } from "./reply.js";

const el = {
  app: document.querySelector(".app"),
  rail: document.querySelector(".rail-modules"),
  scrim: document.querySelector(".scrim"),
  menu: document.querySelector(".menu"),
  who: document.querySelector(".who b"),
  whoButton: document.querySelector(".who"),
  notice: document.querySelector(".notice"),
  stream: document.querySelector(".stream"),
  composer: document.querySelector(".composer"),
  input: document.querySelector(".composer input"),
  send: document.querySelector(".composer button"),
};

const state = {
  household: null,
  /** Who the meal is for. Never empty — buildSystemPrompt refuses an empty target. */
  target: [],
  /**
   * The conversation as the API takes it: user and assistant turns, oldest
   * first, sent whole on every request. The server keeps no session, so this
   * array is the only memory the conversation has — a reload starts afresh.
   */
  conversation: [],
  sending: false,
};

// How each constraint type reads to a person. The wording follows the domain:
// substitute rescues the dish, avoid_as_primary is about the main role only.
const CONSTRAINT_TEXT = {
  exclude: (ingredient) => `no ${ingredient} at all`,
  substitute: (ingredient) => `${ingredient}-free, by swapping not dropping`,
  avoid_as_primary: (ingredient) => `${ingredient} never the main event`,
};

/**
 * The rail renders whatever is in here and knows nothing about any particular
 * module, so a surface that does not exist yet — a pantry, a shopping list — is
 * one more entry rather than a change to the layout.
 *
 * A module supplies `body()`, and `wire(el)` if it has behaviour of its own.
 */
const MODULE_REGISTRY = [
  {
    id: "target",
    label: "Who's eating",
    emoji: "👯",
    summary: () =>
      state.target.length > 1 ? "shared meal" : (state.target[0] ?? "nobody"),
    body: () => `
      <p class="mod-note">Pick everyone this meal is for. More than one makes it
        a <b>shared meal</b> — one dish that works for all of them.</p>
      <div class="mod-diners">
        ${state.household.diners
          .map((diner) => {
            const on = state.target.includes(diner.name);
            const rules = diner.constraints
              .map((c) => CONSTRAINT_TEXT[c.type](c.ingredient))
              .join(" · ");
            return `
              <button class="mod-diner" type="button" data-diner="${escapeHtml(diner.name)}" aria-pressed="${on}">
                <span class="mod-tick">${on ? "✓" : ""}</span>
                <span class="mod-diner-text">
                  <b>${escapeHtml(diner.name)}</b>
                  <small>${escapeHtml(rules || "eats anything")}</small>
                </span>
              </button>`;
          })
          .join("")}
      </div>`,
    wire: (body) =>
      body.querySelectorAll("[data-diner]").forEach((button) =>
        button.addEventListener("click", () =>
          toggleTarget(button.dataset.diner),
        ),
      ),
  },
  {
    id: "household-policy",
    label: "Kitchen rules",
    emoji: "🥄",
    summary: () => "always on",
    // The household policy flags — the real reason replies talk about what is
    // in season. What is in season is not shown: that is a tool the model calls
    // mid-loop, not something this page can ask for.
    body: () => `
      <ul class="mod-rules">
        ${[
          state.household.preferSeasonal && "Prefer what's in season",
          state.household.minimiseUltraProcessed &&
            "Go easy on ultra-processed stuff",
        ]
          .filter(Boolean)
          .map((rule) => `<li>${rule}</li>`)
          .join("")}
      </ul>
      <p class="mod-note">Applies to every meal, whoever it's for.</p>`,
  },
];

// --- the target ------------------------------------------------------------

/**
 * Add or remove a diner from the target.
 *
 * Refuses to remove the last one: the agent cannot be asked for a meal for
 * nobody, so it is a state this page must not be able to reach.
 */
function toggleTarget(name) {
  const on = state.target.includes(name);
  if (on && state.target.length === 1) {
    showNotice("Somebody has to be eating!");
    return;
  }

  // Household order, so the chips never reshuffle as you click.
  state.target = state.household.diners
    .map((diner) => diner.name)
    .filter((diner) =>
      on
        ? state.target.includes(diner) && diner !== name
        : state.target.includes(diner) || diner === name,
    );

  clearNotice();
  refreshModule("target");
  renderTargetChip();
}

function renderTargetChip() {
  el.who.textContent = state.target.join(" + ");
}

// --- the rail --------------------------------------------------------------

function renderRail() {
  el.rail.innerHTML = MODULE_REGISTRY.map(
    (module) => `
      <section class="card" data-module="${module.id}">
        <header>
          <span>${module.emoji}</span> ${module.label}
          <small>${escapeHtml(module.summary())}</small>
        </header>
        <div class="card-body">${module.body()}</div>
      </section>`,
  ).join("");

  // Each module attaches its own behaviour to its own card.
  MODULE_REGISTRY.forEach((module) =>
    module.wire?.(
      el.rail.querySelector(`[data-module="${module.id}"] .card-body`),
    ),
  );
}

/** Re-renders one card, leaving the rest of the rail alone. */
function refreshModule(id) {
  const module = MODULE_REGISTRY.find((m) => m.id === id);
  const card = el.rail.querySelector(`[data-module="${id}"]`);
  if (!module || !card) return;

  card.querySelector("header small").textContent = module.summary();
  const body = card.querySelector(".card-body");
  body.innerHTML = module.body();
  module.wire?.(body);
}

// --- the stream ------------------------------------------------------------

function appendMessage({ from, html, target }) {
  el.stream.insertAdjacentHTML(
    "beforeend",
    `<article class="msg" data-from="${from}">
       <div class="face">${from === "agent" ? "🍳" : "💅"}</div>
       <div class="said">${html}</div>
     </article>` +
      // Each question is stamped with the target it was sent for: the target is
      // baked into that call's system prompt, so a later change does not
      // retroactively apply to an answer already given.
      (target ? `<p class="for">for ${escapeHtml(target.join(" + "))}</p>` : ""),
  );
  el.stream.scrollTop = el.stream.scrollHeight;
}

function setThinking(thinking) {
  state.sending = thinking;
  el.send.disabled = thinking;
  el.input.disabled = thinking;

  el.stream.querySelector(".typing")?.remove();
  if (thinking) {
    appendMessage({ from: "agent", html: "<i></i><i></i><i></i>" });
    el.stream.lastElementChild.classList.add("typing");
  } else {
    el.input.focus();
  }
}

function showNotice(text) {
  el.notice.textContent = `⚠️ ${text}`;
  el.notice.hidden = false;
}

function clearNotice() {
  el.notice.hidden = true;
}

// --- talking to the agent --------------------------------------------------

async function send(text) {
  const question = text.trim();
  if (!question || state.sending) return;

  clearNotice();
  el.input.value = "";
  const target = [...state.target];
  state.conversation.push({ role: "user", content: question });
  appendMessage({
    from: "diner",
    html: `<p>${escapeHtml(question)}</p>`,
    target,
  });
  setThinking(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ target, conversation: state.conversation }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "That didn't work.");

    state.conversation.push({ role: "assistant", content: body.reply });
    setThinking(false);
    appendMessage({ from: "agent", html: renderReply(body.reply) });
  } catch (error) {
    setThinking(false);
    // The question stays in the conversation: it is still what was asked, and
    // the next attempt reads better with it than without it. (Two user turns in
    // a row are fine — the API folds them into one.) It goes back in the
    // composer too, so a failed send does not cost the diner what they typed.
    el.input.value = question;
    showNotice(error.message);
  }
}

// --- boot ------------------------------------------------------------------

function openRail(open) {
  el.app.dataset.rail = open ? "open" : "shut";
}

el.menu.addEventListener("click", () => openRail(true));
el.scrim.addEventListener("click", () => openRail(false));

// One control, two placements: the header summary sends you to the card that
// actually owns the choice, opening the drawer first if it is hidden.
el.whoButton.addEventListener("click", () => {
  const card = el.rail.querySelector('[data-module="target"]');
  if (!card) return;
  if (getComputedStyle(el.menu).display !== "none") openRail(true);
  card.scrollIntoView({ block: "nearest" });
  card.classList.remove("flash");
  void card.offsetWidth; // restart the animation
  card.classList.add("flash");
});

el.composer.addEventListener("submit", (event) => {
  event.preventDefault();
  send(el.input.value);
});

async function start() {
  try {
    const response = await fetch("/api/household");
    if (!response.ok) throw new Error();
    state.household = await response.json();
  } catch {
    showNotice("Couldn't reach the kitchen — is the server running?");
    el.send.disabled = true;
    return;
  }

  // Somebody is always eating, and the first diner is a starting point rather
  // than a default: it is shown in the header and changeable before anything
  // is sent, so nothing is ever cooked for an unstated target.
  state.target = [state.household.diners[0].name];
  renderRail();
  renderTargetChip();
  el.input.focus();
}

start();
