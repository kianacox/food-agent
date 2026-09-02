// PROTOTYPE — Variant B: "Sticker bento board".
// Structure: chat is NOT the page. The page is a board of tiles; the chat is a
// command bar at the top and two tiles among many (latest answer + transcript).
// Adding pantry inventory means one more tile on the board, not a new screen.
import { state, enabledModules, send, toggleTarget, escape } from "./app.js";

// Layout hint lives here, not in the registry — the registry stays layout-blind,
// and anything it doesn't know about gets the default 1x1 tile.
const SPAN = { seasonal: "wide", week: "wide" };

const CSS = `
.vb {
  --bg: #150a24;
  --tile: #22103a;
  --edge: #4a2670;
  --hot: #ff2e97;
  --cyan: #38e8ff;
  --lime: #c9ff4d;
  --cream: #fff0fa;

  min-height: 100vh;
  padding: 26px 26px 96px;
  color: var(--cream);
  background:
    radial-gradient(38% 30% at 12% 4%, #4a1060 0%, transparent 60%),
    radial-gradient(34% 30% at 88% 10%, #12414f 0%, transparent 60%),
    var(--bg);
}
.vb::before {
  content: ""; position: fixed; inset: 0; pointer-events: none; opacity: .16;
  background-image: radial-gradient(#ff2e97 1px, transparent 1.4px);
  background-size: 16px 16px;
}
.vb h1, .vb h2, .vb h3 {
  font-family: "Baloo 2", Nunito, system-ui, sans-serif; font-weight: 800;
}

/* --- command bar: the only way in --- */
.vb-top {
  position: relative; z-index: 1;
  max-width: 1180px; margin: 0 auto 24px;
  display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
}
.vb-logo {
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 22px;
  color: var(--hot); text-shadow: 0 0 18px rgb(255 46 151 / 60%);
}
.vb-targets { display: flex; gap: 6px; margin-left: auto; }
.vb-target {
  background: transparent; border: 2px solid var(--edge); color: var(--cream);
  border-radius: 99px; padding: 5px 14px; font-weight: 800; font-size: 13px; cursor: pointer;
}
.vb-target[aria-pressed="true"] {
  background: var(--hot); border-color: var(--hot); color: #fff;
  box-shadow: 0 0 20px rgb(255 46 151 / 55%);
}

.vb-command {
  position: relative; z-index: 1;
  max-width: 1180px; margin: 0 auto 26px;
  display: flex; gap: 12px;
}
.vb-command input {
  flex: 1; background: #2c1449; border: 2px solid var(--edge);
  border-radius: 18px; padding: 18px 22px; font-size: 17px; font-weight: 700;
  color: var(--cream); outline: none;
  box-shadow: inset 0 0 30px rgb(0 0 0 / 35%);
}
.vb-command input::placeholder { color: #a184c4; }
.vb-command input:focus { border-color: var(--cyan); box-shadow: 0 0 26px rgb(56 232 255 / 30%); }
.vb-command button {
  background: linear-gradient(135deg, var(--hot), #ff7ad9);
  border: 0; border-radius: 18px; padding: 0 30px; cursor: pointer;
  color: #fff; font-weight: 900; font-size: 16px;
  box-shadow: 0 8px 26px rgb(255 46 151 / 45%);
}
.vb-command button:active { transform: translateY(2px); }

/* --- the board --- */
.vb-board {
  position: relative; z-index: 1;
  max-width: 1180px; margin: 0 auto;
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px;
}
.vb-tile {
  background: var(--tile); border: 2px solid var(--edge); border-radius: 22px;
  padding: 16px 18px; min-height: 150px;
  display: flex; flex-direction: column; gap: 10px;
}
.vb-tile.wide { grid-column: span 2; }
.vb-tile > header {
  display: flex; align-items: center; gap: 8px;
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 15px;
}
.vb-tile > header .vb-grip { margin-left: auto; color: #6d4f92; letter-spacing: 2px; cursor: grab; }
.vb-tile[data-status="soon"] { border-style: dashed; opacity: .72; }
.vb-body { font-size: 13.5px; line-height: 1.55; color: #e8d9f5; }

.vb .mod-line { margin-bottom: 8px; }
.vb .mod-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.vb .mod-chips li {
  background: rgb(201 255 77 / 12%); border: 1px solid var(--lime); color: var(--lime);
  border-radius: 99px; padding: 2px 10px; font-size: 12px; font-weight: 700;
}
.vb .mod-chips.ghost li { border-color: var(--edge); color: #a184c4; background: transparent; border-style: dashed; }
.vb .mod-check li { padding: 3px 0; } .vb .mod-check li::before { content: "☐ "; color: var(--cyan); }

/* the answer is a hero tile, not a bubble */
.vb-answer {
  grid-column: span 2; grid-row: span 2;
  background: linear-gradient(160deg, #ff2e97 0%, #8b2bd6 100%);
  border: 0; box-shadow: 0 18px 50px rgb(139 43 214 / 40%);
}
.vb-answer h2 { font-size: 13px; letter-spacing: .16em; text-transform: uppercase; opacity: .8; }
.vb-answer p { font-size: 19px; line-height: 1.45; font-weight: 700; }
.vb-answer .vb-foot { margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap; }
.vb-answer .vb-foot button {
  background: rgb(255 255 255 / 18%); border: 1px solid rgb(255 255 255 / 45%);
  color: #fff; border-radius: 99px; padding: 7px 15px; font-weight: 800; font-size: 13px; cursor: pointer;
}

.vb-log { grid-column: span 2; max-height: 320px; }
.vb-log ol { list-style: none; overflow: auto; display: flex; flex-direction: column; gap: 9px; padding-right: 4px; }
.vb-log li { font-size: 13px; line-height: 1.5; padding-left: 58px; position: relative; color: #d9c8ea; }
.vb-log li b {
  position: absolute; left: 0; top: 0; font-size: 10px; letter-spacing: .1em;
  text-transform: uppercase; color: var(--cyan);
}
.vb-log li[data-from="diner"] b { color: var(--hot); }

.vb-add {
  border: 2px dashed var(--edge); background: transparent; color: #a184c4;
  display: grid; place-items: center; text-align: center; font-weight: 800;
  border-radius: 22px; min-height: 150px; cursor: pointer; font-size: 14px;
}
.vb-add:hover { border-color: var(--hot); color: var(--hot); }

.vb-dots i { display: inline-block; width: 8px; height: 8px; margin-right: 3px; border-radius: 50%; background: #fff; animation: vb-p 1s infinite; }
.vb-dots i:nth-child(2) { animation-delay: .15s; } .vb-dots i:nth-child(3) { animation-delay: .3s; }
@keyframes vb-p { 0%, 60%, 100% { opacity: .35; } 30% { opacity: 1; } }
`;

export function mount(root) {
  inject();

  const last = [...state.messages].reverse().find((m) => m.from === "agent");
  const answer = state.thinking
    ? `<p class="vb-dots"><i></i><i></i><i></i></p>`
    : `<p>${escape(last?.text ?? "")}</p>`;

  const tiles = enabledModules()
    .map(
      (m) => `
      <section class="vb-tile ${SPAN[m.id] ?? ""}" data-status="${m.status}">
        <header><span>${m.emoji}</span> ${m.label}<span class="vb-grip">⠿</span></header>
        <div class="vb-body" data-module="${m.id}">${m.body()}</div>
      </section>`,
    )
    .join("");

  const log = state.messages
    .map(
      (m) => `<li data-from="${m.from}"><b>${m.from === "agent" ? "agent" : "you"}</b>${escape(m.text)}</li>`,
    )
    .join("");

  root.className = "vb";
  root.innerHTML = `
    <div class="vb-top">
      <div class="vb-logo">✧ food agent</div>
      <div class="vb-targets">
        ${["Kiana", "Wednesday"]
          .map(
            (n) => `<button class="vb-target" data-target="${n}"
               aria-pressed="${state.target.includes(n)}">${n}</button>`,
          )
          .join("")}
      </div>
    </div>

    <form class="vb-command">
      <input placeholder="tell me what you fancy…" value="${escape(state.draft)}" />
      <button type="submit">go ✧</button>
    </form>

    <div class="vb-board">
      <section class="vb-tile vb-answer">
        <h2>Latest</h2>
        ${answer}
        <div class="vb-foot">
          <button type="button">something quicker</button>
          <button type="button">make it for two</button>
          <button type="button">what do I need?</button>
        </div>
      </section>

      ${tiles}

      <section class="vb-tile vb-log">
        <header><span>💬</span> Transcript<span class="vb-grip">⠿</span></header>
        <ol>${log}</ol>
      </section>

      <button class="vb-add" type="button">＋<br />add a panel</button>
    </div>
  `;

  wire(root);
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

  const input = root.querySelector(".vb-command input");
  input.addEventListener("input", () => (state.draft = input.value));
  root.querySelector(".vb-command").addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  input.focus();

  root.querySelectorAll(".vb-foot button").forEach((b) =>
    b.addEventListener("click", () => send(b.textContent)),
  );

  const log = root.querySelector(".vb-log ol");
  log.scrollTop = log.scrollHeight;
}

function inject() {
  if (document.getElementById("vb-css")) return;
  const style = document.createElement("style");
  style.id = "vb-css";
  style.textContent = CSS;
  document.head.append(style);
}
