// The browser side: it holds the conversation and who the meal is for, and
// nothing else. Every decision about what to cook belongs to the agent.
//
// No framework, on purpose. Only the stream, one rail card and the notice line
// change after load, so each is updated in place — a full re-render would cost
// the composer its focus and caret on every keystroke.
import { renderReply, escapeHtml } from "./reply.js";
import { readResponse } from "./api.js";
import {
  withQuestion,
  withReply,
  withoutPendingQuestion,
  isUsableReply,
} from "./conversation.js";
import {
  storedToken,
  rememberToken,
  forgetToken,
  isRejection,
  tokenHeader,
} from "./access.js";

const el = {
  app: document.querySelector(".app"),
  gate: document.querySelector(".gate"),
  gateForm: document.querySelector(".gate-card"),
  gateToken: document.querySelector(".gate-token"),
  gateNotice: document.querySelector(".gate-notice"),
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
  target: [],
  /** Sent whole on every request: this array is the conversation's only memory. */
  conversation: [],
  sending: false,
};

/**
 * Where the device will keep the token. Touching `localStorage` at all throws
 * in a browser set to block site data, so it is probed once here rather than
 * discovered mid-send — and where it is refused, the token lives in memory for
 * the visit, which beats a gate that can never be got past.
 */
const store = (() => {
  try {
    const probe = "food-agent.probe";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const held = new Map();
    return {
      getItem: (key) => held.get(key) ?? null,
      setItem: (key, value) => held.set(key, value),
      removeItem: (key) => held.delete(key),
    };
  }
})();

const CONSTRAINT_TEXT = {
  exclude: (ingredient) => `no ${ingredient} at all`,
  substitute: (ingredient) => `${ingredient}-free, by swapping not dropping`,
  avoid_as_primary: (ingredient) => `${ingredient} never the main event`,
};

// A fourth kind added to the household names its ingredient rather than
// throwing, which would take the whole rail down with it.
const describeConstraint = ({ type, ingredient }) =>
  CONSTRAINT_TEXT[type]?.(ingredient) ?? `${ingredient}: ask the kitchen`;

/**
 * The rail renders whatever is in here and knows nothing about any particular
 * module, so a surface that does not exist yet — a pantry, a shopping list — is
 * one more entry rather than a change to the layout.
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
              .map(describeConstraint)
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
    // What is in season is not shown: that is a tool the model calls mid-loop,
    // not something this page can ask for.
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
 * Refuses to remove the last diner: the agent cannot be asked for a meal for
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

  MODULE_REGISTRY.forEach((module) =>
    module.wire?.(
      el.rail.querySelector(`[data-module="${module.id}"] .card-body`),
    ),
  );
}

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

/** Returns the elements it added, so a send that fails can take them back out. */
function appendMessage({ from, html, target }) {
  const before = el.stream.childElementCount;
  el.stream.insertAdjacentHTML(
    "beforeend",
    `<article class="msg" data-from="${from}">
       <div class="face">${from === "agent" ? "🍳" : "💅"}</div>
       <div class="said">${html}</div>
     </article>` +
      // Stamped with the target it was sent for: that target is baked into the
      // call's prompt, so a later change does not apply retroactively.
      (target ? `<p class="for">for ${escapeHtml(target.join(" + "))}</p>` : ""),
  );
  el.stream.scrollTop = el.stream.scrollHeight;
  return [...el.stream.children].slice(before);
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

// --- the gate --------------------------------------------------------------

/** Raises the gate, optionally with the reason the last token was no good. */
function openGate(reason) {
  el.gate.hidden = false;
  el.gateToken.value = "";
  el.gateNotice.hidden = !reason;
  if (reason) el.gateNotice.textContent = `⚠️ ${reason}`;
  el.gateToken.focus();
}

function closeGate() {
  el.gate.hidden = true;
  el.gateNotice.hidden = true;
}

// --- talking to the agent --------------------------------------------------

/**
 * One call to the API, with every failure arriving as an Error worth showing.
 *
 * The body is read as text and parsed by `readResponse`, never parsed before
 * the status is known: deployed, a timeout or an oversized body is answered by
 * the host in HTML, and `response.json()` on that threw a parse error the diner
 * then saw instead of the real problem.
 *
 * The household token rides on every call, in a header. It is read from the
 * device on each one rather than captured once, so a token corrected at the
 * gate is in force from the very next request.
 */
async function callApi(path, init = {}) {
  let response;
  let body;
  try {
    response = await fetch(path, {
      ...init,
      headers: { ...init.headers, ...tokenHeader(storedToken(store)) },
    });
    body = await response.text();
  } catch {
    throw new Error("Couldn't reach the kitchen — check your connection.");
  }

  const result = readResponse({
    ok: response.ok,
    status: response.status,
    body,
  });

  // A refused token is the one failure the diner can do something about. The
  // stored one goes — it has stopped working — and the gate comes back up
  // carrying the server's own words, so it is corrected in place rather than
  // by clearing browser data.
  if (isRejection(response.status)) {
    forgetToken(store);
    openGate(result.ok ? undefined : result.message);
  }

  if (!result.ok) throw new Error(result.message);
  return result.data;
}

async function send(text) {
  const question = text.trim();
  if (!question || state.sending) return;

  clearNotice();
  el.input.value = "";
  const target = [...state.target];
  state.conversation = withQuestion(state.conversation, question);
  const asked = appendMessage({
    from: "diner",
    html: `<p>${escapeHtml(question)}</p>`,
    target,
  });
  setThinking(true);

  // Only the call is guarded. Once a reply is in hand the question did happen,
  // and rolling it back because the rendering threw would delete an exchange
  // the agent has already had — and ask it again on the next send.
  let reply;
  try {
    ({ reply } = await callApi("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ target, conversation: state.conversation }),
    }));
    if (!isUsableReply(reply)) {
      throw new Error("The kitchen didn't say anything — ask again?");
    }
  } catch (error) {
    setThinking(false);
    // The agent never saw the question, so it comes back out of both the
    // conversation and the stream. It goes back in the composer instead, so
    // nothing typed is lost and sending again asks once rather than twice.
    state.conversation = withoutPendingQuestion(state.conversation);
    asked.forEach((node) => node.remove());
    el.input.value = question;
    showNotice(error.message);
    return;
  }

  state.conversation = withReply(state.conversation, reply);
  setThinking(false);
  appendMessage({ from: "agent", html: renderReply(reply) });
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

el.gateForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const token = rememberToken(store, el.gateToken.value);
  if (!token) {
    openGate("A token, please — it's the one the household shares.");
    return;
  }

  closeGate();
  // The household loads once. A token corrected part-way through a
  // conversation only needs the gate out of the way: the question that was
  // refused is already back in the composer, waiting to be sent again.
  if (!state.household) start();
});

function failToStart(message) {
  showNotice(message);
  el.send.disabled = true;
  el.input.disabled = true;
}

// Two phases, caught separately. Fetching has messages worth showing the diner;
// rendering does not — a render that throws must still say something, but not
// by putting its own exception text on the page.
async function start() {
  try {
    state.household = await callApi("/api/household");
    if (!state.household.diners?.length) {
      throw new Error("There is nobody in the household to cook for.");
    }
  } catch (error) {
    failToStart(error.message);
    return;
  }

  try {
    // A starting point rather than a default: it is shown in the header and
    // changeable before anything is sent.
    state.target = [state.household.diners[0].name];
    renderRail();
    renderTargetChip();
  } catch {
    failToStart("Couldn't lay the kitchen out — it may hold something this page doesn't understand yet.");
    return;
  }

  // The composer ships disabled: until here there is no target, and a question
  // sent without one is refused with "Somebody has to be eating" — an odd thing
  // to tell a diner who never chose.
  el.send.disabled = false;
  el.input.disabled = false;
  el.input.focus();
}

// Asked once per device: with a token already stored the page opens straight
// into the kitchen, and without one it opens at the gate. Either way nothing
// about the diners is fetched until the token is in hand.
if (storedToken(store)) start();
else openGate();
