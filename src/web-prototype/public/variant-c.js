// PROTOTYPE — Variant C: "Pocket companion".
// Structure: phone-shaped single column, no permanent panels anywhere. A mascot
// header carries the agent's state, live modules surface as cards slid *into*
// the conversation, and everything else becomes a tab in the bottom bar. Adding
// pantry inventory means one more tab + one more inline card, no layout change.
import { state, enabledModules, send, toggleTarget, escape } from "./app.js";

// Which tab is open. Variant-local on purpose: it is a look-and-feel question,
// not app state.
let tab = "chat";

// A tab label has to fit in ~7 characters, which is this layout's problem and
// not the registry's. Anything unknown falls back to its first word.
const SHORT = { household: "who's", kitchen: "rules", shopping: "list" };
const short = (m) => SHORT[m.id] ?? m.label.split(" ")[0].toLowerCase();

const CSS = `
.vc {
  --ink: #241326;
  --hot: #ff3d8b;
  --peach: #ffd9c7;
  --candy: #ffe6f2;
  --sky: #bfe9ff;
  --mint: #b9f5dd;
  --cream: #fffdf8;

  min-height: 100vh; display: grid; place-items: center; padding: 20px 16px 92px;
  color: var(--ink);
  background:
    repeating-linear-gradient(115deg, #ffe9f4 0 26px, #fff5fa 26px 52px);
}
.vc h1, .vc h2, .vc h3, .vc .vc-name {
  font-family: "Baloo 2", Nunito, system-ui, sans-serif; font-weight: 800;
}

.vc-phone {
  width: min(430px, 100%); height: min(880px, calc(100vh - 112px));
  display: grid; grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  background: var(--cream);
  border: 4px solid var(--ink); border-radius: 38px;
  box-shadow: 10px 12px 0 var(--ink), 0 30px 60px rgb(36 19 38 / 25%);
  overflow: hidden;
}

/* --- mascot header --- */
.vc-head {
  padding: 18px 20px 14px; border-bottom: 4px solid var(--ink);
  background: linear-gradient(170deg, var(--candy), var(--peach));
  display: flex; align-items: center; gap: 14px;
}
.vc-face {
  width: 62px; height: 62px; flex: none; display: grid; place-items: center;
  font-size: 34px; background: var(--cream);
  border: 4px solid var(--ink); border-radius: 50%;
  box-shadow: 4px 4px 0 var(--ink); animation: vc-wobble 3.2s ease-in-out infinite;
}
.vc[data-busy="true"] .vc-face { animation-duration: .7s; }
@keyframes vc-wobble { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
.vc-name { font-size: 21px; line-height: 1.1; }
.vc-status { font-size: 12px; font-weight: 800; color: #8a5f77; }
.vc-who { margin-left: auto; display: flex; }
.vc-who button {
  width: 36px; height: 36px; margin-left: -8px; border-radius: 50%;
  border: 3px solid var(--ink); background: #fff; font-weight: 900; font-size: 14px;
  cursor: pointer; box-shadow: 2px 2px 0 var(--ink);
}
.vc-who button[aria-pressed="true"] { background: var(--hot); color: #fff; }

/* --- stream --- */
.vc-stream { min-width: 0; overflow: auto; padding: 18px 18px 8px; display: flex; flex-direction: column; gap: 14px; }
/* Once the stream overflows, flex would squash the cards flat. */
.vc-stream > * { flex: none; }
.vc-bubble {
  max-width: 84%; border: 3px solid var(--ink); border-radius: 22px;
  padding: 11px 15px; font-size: 15px; line-height: 1.5;
  box-shadow: 3px 3px 0 var(--ink);
}
.vc-bubble[data-from="agent"] { background: #fff; border-bottom-left-radius: 5px; }
.vc-bubble[data-from="diner"] { align-self: flex-end; background: var(--sky); border-bottom-right-radius: 5px; }

/* a module, slid into the conversation */
.vc-slide {
  border: 3px solid var(--ink); border-radius: 22px; background: var(--mint);
  box-shadow: 4px 4px 0 var(--ink); overflow: hidden; transform: rotate(-.7deg);
}
.vc-slide:nth-of-type(even) { transform: rotate(.7deg); }
.vc-slide > header {
  display: flex; align-items: center; gap: 8px; padding: 9px 14px;
  border-bottom: 3px solid var(--ink); background: #fff;
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 14px;
}
.vc-slide > header small { margin-left: auto; font-family: Nunito, sans-serif; font-weight: 800; font-size: 11px; color: #8a5f77; }
.vc-slide .vc-slide-body { padding: 12px 14px; font-size: 13.5px; line-height: 1.5; }

.vc .mod-line { margin-bottom: 8px; }
.vc .mod-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.vc .mod-chips li { background: #fff; border: 2px solid var(--ink); border-radius: 99px; padding: 2px 9px; font-size: 12px; font-weight: 700; }
.vc .mod-chips.ghost li { border-style: dashed; opacity: .7; }
.vc .mod-check li { padding: 3px 0; } .vc .mod-check li::before { content: "☐ "; }

.vc-typing { display: flex; gap: 4px; align-items: center; }
.vc-typing i { width: 8px; height: 8px; border-radius: 50%; background: var(--hot); animation: vc-b .95s infinite; }
.vc-typing i:nth-child(2) { animation-delay: .15s; } .vc-typing i:nth-child(3) { animation-delay: .3s; }
@keyframes vc-b { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }

/* --- module tab, full column --- */
.vc-panel { min-width: 0; overflow: auto; padding: 20px; }
.vc-panel h2 { font-size: 24px; margin-bottom: 4px; }
.vc-panel .vc-sub { font-size: 12px; font-weight: 800; color: #8a5f77; margin-bottom: 16px; }
.vc-panel .vc-inner { border: 3px solid var(--ink); border-radius: 20px; padding: 16px; background: #fff; box-shadow: 4px 4px 0 var(--ink); font-size: 14px; line-height: 1.55; }

/* --- foot: quick replies, composer, tabs --- */
.vc-foot { min-width: 0; border-top: 4px solid var(--ink); background: #fff; }
.vc-quick { display: flex; gap: 7px; overflow-x: auto; padding: 11px 14px 3px; }
.vc-quick button {
  flex: none; border: 2px solid var(--ink); border-radius: 99px; background: var(--candy);
  padding: 6px 13px; font-size: 13px; font-weight: 800; cursor: pointer; white-space: nowrap;
}
.vc-composer { display: flex; gap: 9px; padding: 10px 14px 12px; }
.vc-composer input {
  flex: 1; border: 3px solid var(--ink); border-radius: 99px; padding: 11px 17px;
  outline: none; font-size: 15px; background: var(--cream);
}
.vc-composer button {
  width: 48px; border: 3px solid var(--ink); border-radius: 50%; background: var(--hot);
  color: #fff; font-size: 19px; cursor: pointer; box-shadow: 3px 3px 0 var(--ink);
}
.vc-composer button:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }

.vc-tabs { display: flex; overflow-x: auto; border-top: 3px solid var(--ink); background: var(--candy); }
.vc-tabs button {
  flex: 1 0 auto; min-width: 62px; border: 0; background: transparent; cursor: pointer;
  padding: 9px 2px 11px; display: grid; gap: 2px; justify-items: center;
  font-size: 10px; font-weight: 900; color: #8a5f77;
}
.vc-tabs button span { font-size: 19px; }
.vc-tabs button[aria-selected="true"] { background: #fff; color: var(--hot); box-shadow: inset 0 3px 0 var(--hot); }
.vc-tabs button i { font-style: normal; font-size: 9px; opacity: .55; }
`;

export function mount(root) {
  inject();

  const modules = enabledModules();
  if (tab !== "chat" && !modules.some((m) => m.id === tab)) tab = "chat";
  const open = modules.find((m) => m.id === tab);

  root.className = "vc";
  root.dataset.busy = String(state.thinking);
  root.innerHTML = `
    <div class="vc-phone">
      <header class="vc-head">
        <div class="vc-face">${state.thinking ? "🤔" : "🍓"}</div>
        <div>
          <div class="vc-name">Mochi</div>
          <div class="vc-status">${state.thinking ? "having a think…" : "ready when you are ♡"}</div>
        </div>
        <div class="vc-who">
          ${["Kiana", "Wednesday"]
            .map(
              (n) => `<button data-target="${n}" title="${n}"
                 aria-pressed="${state.target.includes(n)}">${n[0]}</button>`,
            )
            .join("")}
        </div>
      </header>

      ${open ? panel(open) : stream(modules)}

      <div class="vc-foot">
        ${
          open
            ? ""
            : `<div class="vc-quick">
                 ${["something quicker ⚡", "make it for two 👯", "what do I need? 🛒", "swap the noodles"]
                   .map((q) => `<button type="button">${q}</button>`)
                   .join("")}
               </div>
               <form class="vc-composer">
                 <input placeholder="type to Mochi…" value="${escape(state.draft)}" />
                 <button type="submit">➤</button>
               </form>`
        }
        <nav class="vc-tabs">
          <button data-tab="chat" aria-selected="${tab === "chat"}">
            <span>💬</span>chat
          </button>
          ${modules
            .map(
              (m) => `<button data-tab="${m.id}" aria-selected="${tab === m.id}">
                 <span>${m.emoji}</span>${short(m)}
                 ${m.status === "soon" ? "<i>soon</i>" : ""}
               </button>`,
            )
            .join("")}
        </nav>
      </div>
    </div>
  `;

  wire(root);
}

// Live modules ride inside the conversation; "soon" ones only exist as tabs.
function stream(modules) {
  const cards = modules
    .filter((m) => m.status === "live")
    .map(
      (m) => `
      <section class="vc-slide">
        <header><span>${m.emoji}</span> ${m.label}<small>${m.summary()}</small></header>
        <div class="vc-slide-body" data-module="${m.id}">${m.body()}</div>
      </section>`,
    )
    .join("");

  const [first, ...rest] = state.messages;
  const bubble = (m) =>
    `<p class="vc-bubble" data-from="${m.from}">${escape(m.text)}</p>`;

  return `
    <div class="vc-stream">
      ${first ? bubble(first) : ""}
      ${cards}
      ${rest.map(bubble).join("")}
      ${
        state.thinking
          ? `<p class="vc-bubble vc-typing" data-from="agent"><i></i><i></i><i></i></p>`
          : ""
      }
    </div>`;
}

function panel(m) {
  return `
    <div class="vc-panel">
      <h2>${m.emoji} ${m.label}</h2>
      <p class="vc-sub">${m.status === "soon" ? "COMING SOON · " : ""}${m.summary()}</p>
      <div class="vc-inner" data-module="${m.id}">${m.body()}</div>
    </div>`;
}

function wire(root) {
  root.querySelectorAll("[data-target]").forEach((b) =>
    b.addEventListener("click", () => toggleTarget(b.dataset.target)),
  );

  // Interactive modules attach their own behaviour to their own markup.
  enabledModules().forEach((m) => {
    const el = root.querySelector(`[data-module="${m.id}"]`);
    if (el) m.wire?.(el);
  });

  root.querySelectorAll("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      tab = b.dataset.tab;
      mount(root);
    }),
  );

  const form = root.querySelector(".vc-composer");
  if (form) {
    const input = form.querySelector("input");
    input.addEventListener("input", () => (state.draft = input.value));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      send(input.value);
    });
    input.focus();
    root.querySelectorAll(".vc-quick button").forEach((b) =>
      b.addEventListener("click", () => send(b.textContent.trim())),
    );
  }

  const s = root.querySelector(".vc-stream");
  if (s) s.scrollTop = s.scrollHeight;
}

function inject() {
  if (document.getElementById("vc-css")) return;
  const style = document.createElement("style");
  style.id = "vc-css";
  style.textContent = CSS;
  document.head.append(style);
}
