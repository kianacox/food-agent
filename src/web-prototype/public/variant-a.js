// PROTOTYPE — Variant A: "Kawaii control room".
// Structure: chat is the page. Every other surface is a sticker card in a rail,
// which on a narrow screen becomes a drawer over the chat.
//
// Reshaped against what the agent actually does — see CAPABILITY-MAP.md:
//   · "Who's eating" is the target selector, required and never empty, because
//     buildSystemPrompt throws without one.
//   · No seasonal panel: check_seasonal_produce is a tool the model calls, not
//     a query this UI can make. The kitchen-rules card carries the real flag.
//   · Replies are recipes, so an agent message renders as a recipe card.
import {
  state,
  enabledModules,
  send,
  escape,
  dinerByName,
} from "./app.js";

// Is the rail showing? Only meaningful below the desktop breakpoint, where the
// rail is a drawer. Variant-local: it is a layout question, not app state.
let railOpen = false;

const CSS = `
.va {
  --ink: #35204d;
  --pink: #ff4fa3;
  --bubble: #ffd6ec;
  --lilac: #c6a4ff;
  --mint: #7defc8;
  --lemon: #ffe27a;
  --paper: #fff6fb;
  --line: 3px solid var(--ink);
  --shadow: 5px 5px 0 var(--ink);

  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 22px;
  height: 100vh;
  padding: 22px 22px 84px;
  color: var(--ink);
  background:
    radial-gradient(60% 50% at 8% 0%, #ffe9f6 0%, transparent 60%),
    radial-gradient(50% 45% at 100% 15%, #e6dcff 0%, transparent 55%),
    radial-gradient(45% 40% at 55% 100%, #d8fff1 0%, transparent 60%),
    #fffafc;
}
.va h1, .va h2, .va h3, .va .va-brand, .va-recipe h3 {
  font-family: "Baloo 2", Nunito, system-ui, sans-serif;
  font-weight: 800;
  letter-spacing: -0.01em;
}

/* ---------------- rail ---------------- */
.va-rail {
  display: flex; flex-direction: column; gap: 14px;
  overflow-y: auto; overflow-x: hidden; padding: 2px 8px 8px 2px;
}
.va-rail::-webkit-scrollbar { width: 10px; }
.va-rail::-webkit-scrollbar-thumb { background: var(--bubble); border-radius: 99px; border: 2px solid var(--paper); }
.va-scrim { display: none; }

.va-brand {
  display: flex; align-items: center; gap: 10px;
  background: var(--pink); color: #fff;
  border: var(--line); border-radius: 20px;
  padding: 12px 16px; box-shadow: var(--shadow);
  font-size: 20px;
}
.va-brand span:first-child { font-size: 24px; }

.va-card {
  background: var(--paper);
  border: var(--line); border-radius: 22px;
  box-shadow: var(--shadow);
  overflow: hidden; flex: none;
  transform: rotate(-0.5deg);
}
.va-card:nth-of-type(even) { transform: rotate(0.5deg); }
.va-card.va-flash { animation: va-flash 1.1s ease-out; }
@keyframes va-flash {
  0%, 100% { box-shadow: var(--shadow); }
  30% { box-shadow: 0 0 0 6px var(--lilac), var(--shadow); }
}
.va-card > header {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 14px; border-bottom: var(--line);
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 15px;
}
.va-card[data-status="live"] > header { background: var(--lemon); }
.va-card[data-status="soon"] > header { background: #efe7f7; color: #7a6a90; }
.va-card > header small {
  margin-left: auto; font-family: Nunito, sans-serif; font-weight: 900;
  font-size: 10px; letter-spacing: .06em; text-transform: uppercase;
  background: var(--ink); color: #fff; border-radius: 99px; padding: 3px 9px;
}
.va-card[data-status="soon"] > header small { background: #a294b8; }
.va-body { padding: 12px 14px; font-size: 13.5px; line-height: 1.55; }
.va-card[data-status="soon"] .va-body { opacity: .62; }

/* module innards */
.va .mod-note { color: #6c5680; font-size: 12.5px; line-height: 1.5; }
.va .mod-diners { display: flex; flex-direction: column; gap: 8px; margin: 10px 0 0; }
.va .mod-diner {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: left;
  background: #fff; border: 2px solid var(--ink); border-radius: 16px;
  padding: 8px 12px; cursor: pointer; box-shadow: 3px 3px 0 var(--ink);
}
.va .mod-diner[aria-pressed="true"] { background: var(--lilac); }
.va .mod-tick {
  flex: none; width: 22px; height: 22px; display: grid; place-items: center;
  border: 2px solid var(--ink); border-radius: 7px; background: #fff;
  color: var(--ink); font-weight: 900; font-size: 13px;
}
.va .mod-diner-text { display: grid; min-width: 0; }
.va .mod-diner-text b { font-size: 14.5px; }
.va .mod-diner-text small { font-size: 11.5px; opacity: .8; }
.va .mod-rules li { padding: 3px 0 3px 20px; position: relative; }
.va .mod-rules li::before { content: "♡"; position: absolute; left: 2px; color: var(--pink); }
.va .mod-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.va .mod-chips li { background: var(--mint); border: 2px solid var(--ink); border-radius: 99px; padding: 2px 9px; font-size: 12px; font-weight: 700; }
.va .mod-chips.ghost li { background: #fff; border-style: dashed; }
.va .mod-check { margin-top: 8px; }
.va .mod-check li { padding: 3px 0; }
.va .mod-check li::before { content: "☐ "; }

/* ---------------- chat ---------------- */
/* Flex, not grid: the notice comes and goes, and a column that does not care
   how many children it has is the one that survives adding a module later. */
.va-chat {
  display: flex; flex-direction: column; gap: 14px;
  min-width: 0;
  background: var(--paper);
  border: var(--line); border-radius: 28px;
  box-shadow: 7px 7px 0 var(--ink);
  padding: 18px;
}
.va-head, .va-stream, .va-composer, .va-notice {
  width: 100%; max-width: 880px; margin: 0 auto;
}
.va-head, .va-composer, .va-notice { flex: none; }
.va-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.va-head h1 { font-size: 26px; }

.va-menu {
  display: none; flex: none; align-items: center; justify-content: center;
  width: 44px; height: 44px; font-size: 20px;
  background: var(--lemon); border: var(--line); border-radius: 14px;
  box-shadow: 3px 3px 0 var(--ink); cursor: pointer;
}
.va-who {
  margin-left: auto; display: flex; align-items: center; gap: 8px;
  background: #fff; border: 2px solid var(--ink); border-radius: 99px;
  padding: 5px 6px 5px 14px; cursor: pointer; box-shadow: 3px 3px 0 var(--ink);
  font-weight: 800; font-size: 13px; max-width: 100%;
}
.va-who small { font-weight: 900; font-size: 9px; letter-spacing: .1em; text-transform: uppercase; opacity: .5; }
.va-who b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.va-who span { background: var(--lilac); color: #fff; border-radius: 99px; padding: 4px 10px; font-size: 11px; font-weight: 900; }

.va-notice {
  background: var(--lemon); border: 2px solid var(--ink); border-radius: 14px;
  padding: 8px 14px; font-weight: 800; font-size: 13px;
}

.va-stream { flex: 1 1 auto; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 16px; padding: 4px 6px 4px 2px; }
.va-stream > * { flex: none; }
.va-msg { max-width: 82%; display: flex; gap: 10px; align-items: flex-end; }
.va-msg .va-face {
  flex: none; width: 38px; height: 38px; display: grid; place-items: center;
  font-size: 20px; background: var(--lemon);
  border: var(--line); border-radius: 50%; box-shadow: 3px 3px 0 var(--ink);
}
.va-msg .va-said {
  min-width: 0; border: var(--line); border-radius: 20px; padding: 12px 16px;
  font-size: 15px; line-height: 1.55; box-shadow: 4px 4px 0 var(--ink);
}
.va-msg[data-from="agent"] .va-said { background: #fff; border-bottom-left-radius: 6px; }
.va-msg[data-from="diner"] { align-self: flex-end; flex-direction: row-reverse; max-width: 72%; }
.va-msg[data-from="diner"] .va-said { background: var(--bubble); border-bottom-right-radius: 6px; }
.va-msg[data-from="diner"] .va-face { background: var(--lilac); }
.va-for {
  align-self: flex-end; font-size: 10px; font-weight: 900; letter-spacing: .06em;
  text-transform: uppercase; color: #8a76a0; margin: -8px 52px 0 0;
}

/* ---------------- the recipe ---------------- */
/* Replies arrive as why-it-fits, dish, Serves N, Ingredients, numbered Method.
   Rendered as a card so the steps breathe instead of arriving as a wall. */
.va-recipe { display: grid; gap: 14px; }
.va-lead { font-size: 15.5px; line-height: 1.55; }
.va-dish {
  display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;
  padding-bottom: 12px; border-bottom: 2px dashed #e3cfe0;
}
.va-dish h3 { font-size: 21px; line-height: 1.2; }
.va-serves {
  flex: none; background: var(--mint); border: 2px solid var(--ink);
  border-radius: 99px; padding: 3px 11px; font-size: 11px; font-weight: 900;
  letter-spacing: .04em; text-transform: uppercase;
}
.va-sec { font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 12px; letter-spacing: .16em; text-transform: uppercase; color: var(--pink); }
.va-ings { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 4px 22px; margin-top: -6px; }
.va-ings li { padding: 4px 0 4px 20px; position: relative; font-size: 14.5px; }
.va-ings li::before { content: "✿"; position: absolute; left: 0; color: var(--lilac); font-size: 12px; top: 6px; }
.va-steps { display: grid; gap: 12px; margin-top: -4px; counter-reset: step; }
.va-steps li {
  display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 12px;
  align-items: start; font-size: 14.5px; line-height: 1.6;
}
.va-steps li::before {
  counter-increment: step; content: counter(step);
  width: 32px; height: 32px; display: grid; place-items: center;
  background: var(--bubble); border: 2px solid var(--ink); border-radius: 50%;
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 15px;
}
.va-aside {
  background: #fdf3fa; border-left: 4px solid var(--lilac); border-radius: 0 12px 12px 0;
  padding: 9px 13px; font-size: 13px; line-height: 1.55; color: #5d4670;
}

.va-typing .va-said { background: #fff; }
.va-typing i { display: inline-block; width: 7px; height: 7px; margin: 0 1px; border-radius: 50%; background: var(--pink); animation: va-bounce 1s infinite; }
.va-typing i:nth-child(2) { animation-delay: .15s; }
.va-typing i:nth-child(3) { animation-delay: .3s; }
@keyframes va-bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }

/* ---------------- composer ---------------- */
.va-composer { display: flex; gap: 10px; }
.va-composer input {
  flex: 1; min-width: 0; border: var(--line); border-radius: 99px; padding: 13px 20px;
  background: #fff; box-shadow: 4px 4px 0 var(--ink); outline: none; font-size: 15px;
}
.va-composer input:focus { background: #fffdf3; }
.va-composer button {
  flex: none; border: var(--line); border-radius: 99px; padding: 12px 24px; cursor: pointer;
  background: var(--pink); color: #fff; font-weight: 900; font-size: 15px;
  box-shadow: 4px 4px 0 var(--ink);
}
.va-composer button:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--ink); }

/* ---------------- tablet: rail becomes a drawer ---------------- */
@media (max-width: 1079px) {
  .va { grid-template-columns: minmax(0, 1fr); padding: 16px 16px 78px; }
  .va-menu { display: flex; }
  .va-rail {
    position: fixed; z-index: 20; inset: 0 auto 0 0;
    width: min(330px, 86vw); padding: 16px;
    background: #fffafc; border-right: var(--line);
    box-shadow: 10px 0 40px rgb(53 32 77 / 25%);
    transform: translateX(-102%); transition: transform .22s ease;
  }
  .va[data-rail="open"] .va-rail { transform: none; }
  .va[data-rail="open"] .va-scrim {
    display: block; position: fixed; inset: 0; z-index: 10;
    background: rgb(53 32 77 / 35%);
  }
  .va-chat { border-radius: 24px; }
}

/* ---------------- mobile ---------------- */
@media (max-width: 719px) {
  .va { padding: 10px 10px 72px; height: 100dvh; }
  .va-chat { padding: 12px; border-radius: 20px; gap: 10px; box-shadow: 4px 4px 0 var(--ink); }
  .va-head { gap: 8px; }
  .va-head h1 { font-size: 19px; order: 2; }
  .va-who { order: 3; margin-left: auto; font-size: 12px; }
  .va-msg, .va-msg[data-from="diner"] { max-width: 100%; }
  .va-msg .va-face { width: 30px; height: 30px; font-size: 16px; border-width: 2px; }
  .va-msg .va-said { padding: 10px 13px; font-size: 14.5px; border-radius: 16px; }
  .va-for { margin-right: 40px; }
  .va-dish h3 { font-size: 18px; }
  .va-ings { grid-template-columns: minmax(0, 1fr); }
  .va-composer input { padding: 11px 16px; font-size: 16px; } /* 16px: no iOS zoom */
  .va-composer button { padding: 11px 16px; font-size: 0; }
  .va-composer button::after { content: "💖"; font-size: 19px; }
}
`;

// --- reply rendering ------------------------------------------------------
// The agent's answer arrives as plain text in the shape system-prompt.ts fixes:
// a why-it-fits line, the dish, "Serves N", "Ingredients", a numbered "Method",
// then any closing note. Parsed loosely — anything unrecognised stays a
// paragraph, so a reply that breaks the shape still reads fine.
function renderReply(text) {
  const lines = text.split("\n").map((l) => l.trim());
  const out = [];
  let ings = [];
  let steps = [];
  let seenSection = false;

  const flush = () => {
    if (ings.length) {
      out.push(
        `<p class="va-sec">Ingredients</p><ul class="va-ings">${ings.join("")}</ul>`,
      );
      ings = [];
    }
    if (steps.length) {
      out.push(
        `<p class="va-sec">Method</p><ol class="va-steps">${steps.join("")}</ol>`,
      );
      steps = [];
    }
  };

  for (const line of lines) {
    if (!line) continue;

    if (/^ingredients$/i.test(line) || /^method$/i.test(line)) {
      seenSection = true;
      continue;
    }
    if (/^serves\b/i.test(line)) {
      // Attaches to the dish heading printed just before it.
      const dish = out.pop() ?? "";
      out.push(
        `<div class="va-dish">${dish}<span class="va-serves">${escape(line)}</span></div>`,
      );
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      ings.push(`<li>${escape(line.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      steps.push(`<li>${escape(line.replace(/^\d+[.)]\s+/, ""))}</li>`);
      continue;
    }

    flush();
    // First line is the why-it-fits lead; a line before any list that has no
    // sentence-ending punctuation reads as the dish name; anything after the
    // method is a closing note.
    if (out.length === 0) out.push(`<p class="va-lead">${escape(line)}</p>`);
    else if (!seenSection) out.push(`<h3>${escape(line)}</h3>`);
    else out.push(`<p class="va-aside">${escape(line)}</p>`);
  }
  flush();

  return `<div class="va-recipe">${out.join("")}</div>`;
}

export function mount(root) {
  inject();

  const modules = enabledModules()
    .map(
      (m) => `
      <section class="va-card" data-status="${m.status}" data-module="${m.id}">
        <header><span>${m.emoji}</span> ${m.label}<small>${m.summary()}</small></header>
        <div class="va-body">${m.body()}</div>
      </section>`,
    )
    .join("");

  const stream = state.messages
    .map((m) => {
      const said =
        m.from === "agent"
          ? renderReply(m.text)
          : `<p>${escape(m.text)}</p>`;
      const stamp =
        m.from === "diner" && m.target
          ? `<p class="va-for">for ${m.target.join(" + ")}</p>`
          : "";
      return `
        <article class="va-msg" data-from="${m.from}">
          <div class="va-face">${m.from === "agent" ? "🍳" : "💅"}</div>
          <div class="va-said">${said}</div>
        </article>
        ${stamp}`;
    })
    .join("");

  const typing = state.thinking
    ? `<article class="va-msg va-typing" data-from="agent">
         <div class="va-face">🍳</div>
         <div class="va-said"><i></i><i></i><i></i></div>
       </article>`
    : "";

  const target = state.target
    .map((n) => dinerByName(n)?.name ?? n)
    .join(" + ");

  root.className = "va";
  root.dataset.rail = railOpen ? "open" : "shut";
  root.innerHTML = `
    <div class="va-scrim"></div>

    <aside class="va-rail">
      <div class="va-brand"><span>🍒</span><span>food agent</span></div>
      ${modules}
    </aside>

    <main class="va-chat">
      <div class="va-head">
        <button class="va-menu" type="button" aria-label="Open the kitchen">🍒</button>
        <h1>What are we making? ✨</h1>
        <button class="va-who" type="button">
          <small>for</small><b>${escape(target)}</b><span>change</span>
        </button>
      </div>

      ${state.notice ? `<p class="va-notice">⚠️ ${escape(state.notice)}</p>` : ""}

      <div class="va-stream">${stream}${typing}</div>

      <form class="va-composer">
        <input placeholder="ask me anything, bestie…" value="${escape(state.draft)}" />
        <button type="submit">send 💖</button>
      </form>
    </main>
  `;

  wire(root);
}

function wire(root) {
  // Each module attaches its own behaviour to its own card.
  enabledModules().forEach((m) => {
    const card = root.querySelector(`[data-module="${m.id}"] .va-body`);
    if (card) m.wire?.(card);
  });

  const setRail = (open) => {
    railOpen = open;
    root.dataset.rail = open ? "open" : "shut";
  };
  root.querySelector(".va-menu").addEventListener("click", () => setRail(true));
  root.querySelector(".va-scrim").addEventListener("click", () => setRail(false));

  // One control, two placements: the header summary sends you to the card that
  // actually owns the choice, opening the drawer first if it is hidden.
  root.querySelector(".va-who").addEventListener("click", () => {
    const card = root.querySelector('[data-module="household"]');
    if (!card) return;
    if (getComputedStyle(root.querySelector(".va-menu")).display !== "none") {
      setRail(true);
    }
    card.scrollIntoView({ block: "nearest" });
    card.classList.remove("va-flash");
    void card.offsetWidth; // restart the animation
    card.classList.add("va-flash");
  });

  const input = root.querySelector(".va-composer input");
  input.addEventListener("input", () => (state.draft = input.value));
  root.querySelector(".va-composer").addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  if (!railOpen) input.focus();

  const stream = root.querySelector(".va-stream");
  stream.scrollTop = stream.scrollHeight;
}

function inject() {
  if (document.getElementById("va-css")) return;
  const style = document.createElement("style");
  style.id = "va-css";
  style.textContent = CSS;
  document.head.append(style);
}
