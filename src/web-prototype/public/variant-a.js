// PROTOTYPE — Variant A: "Kawaii control room".
// Structure: a permanent left rail of module cards, one wide chat column.
// Chat is the star; every other surface is a sticker card stacked in the rail,
// so adding pantry inventory is "one more card in the rail".
import { state, enabledModules, send, toggleTarget, escape } from "./app.js";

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
.va h1, .va h2, .va h3, .va .brand {
  font-family: "Baloo 2", Nunito, system-ui, sans-serif;
  font-weight: 800;
  letter-spacing: -0.01em;
}

/* --- rail --- */
.va-rail { display: flex; flex-direction: column; gap: 14px; overflow-y: auto; overflow-x: hidden; padding: 2px 8px 8px 2px; }
.va-rail::-webkit-scrollbar { width: 10px; }
.va-rail::-webkit-scrollbar-thumb { background: var(--bubble); border-radius: 99px; border: 2px solid var(--paper); }

.va-brand {
  display: flex; align-items: center; gap: 10px;
  background: var(--pink); color: #fff;
  border: var(--line); border-radius: 20px;
  padding: 12px 16px; box-shadow: 5px 5px 0 var(--ink);
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 20px;
}
.va-brand span:first-child { font-size: 24px; }

.va-card {
  background: var(--paper);
  border: var(--line); border-radius: 22px;
  box-shadow: 5px 5px 0 var(--ink);
  overflow: hidden;
}
.va-card:nth-child(even) { transform: rotate(-0.6deg); }
.va-card:nth-child(odd) { transform: rotate(0.5deg); }
.va-card > header {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 14px;
  border-bottom: var(--line);
  font-family: "Baloo 2", Nunito, sans-serif; font-weight: 800; font-size: 15px;
}
.va-card[data-status="live"] > header { background: var(--lemon); }
.va-card[data-status="soon"] > header { background: #efe7f7; color: #7a6a90; }
.va-card > header .va-pill {
  margin-left: auto; font-family: Nunito, sans-serif; font-weight: 900;
  font-size: 9px; letter-spacing: .1em; text-transform: uppercase;
  background: var(--ink); color: #fff; border-radius: 99px; padding: 3px 8px;
}
.va-card[data-status="soon"] .va-pill { background: #a294b8; }
.va-body { padding: 12px 14px; font-size: 13.5px; line-height: 1.55; }
.va-card[data-status="soon"] .va-body { opacity: .62; }

.va .mod-line { margin-bottom: 8px; }
.va .mod-line:last-child { margin-bottom: 0; }
.va .mod-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.va .mod-chips li {
  background: var(--mint); border: 2px solid var(--ink); border-radius: 99px;
  padding: 2px 9px; font-size: 12px; font-weight: 700;
}
.va .mod-chips.ghost li { background: #fff; border-style: dashed; }
.va .mod-check li { padding: 3px 0; }
.va .mod-check li::before { content: "☐ "; }

/* --- chat --- */
.va-chat {
  display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 14px;
  background: var(--paper);
  border: var(--line); border-radius: 28px;
  box-shadow: 7px 7px 0 var(--ink);
  padding: 18px;
}
.va-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; width: 100%; max-width: 880px; margin: 0 auto; }
.va-head h1 { font-size: 26px; }
.va-targets { display: flex; gap: 6px; margin-left: auto; align-items: center; }
.va-targets small { font-weight: 900; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; opacity: .55; }
.va-target {
  border: 2px solid var(--ink); border-radius: 99px; padding: 5px 13px;
  font-weight: 800; font-size: 13px; cursor: pointer; background: #fff;
  box-shadow: 2px 2px 0 var(--ink);
}
.va-target[aria-pressed="true"] { background: var(--lilac); color: #fff; }

.va-stream { overflow: auto; display: flex; flex-direction: column; gap: 14px; padding: 4px 6px 4px 2px; width: 100%; max-width: 880px; margin: 0 auto; }
.va-msg { max-width: 78%; display: flex; gap: 10px; align-items: flex-end; }
.va-msg .va-face {
  flex: none; width: 38px; height: 38px; display: grid; place-items: center;
  font-size: 20px; background: var(--lemon);
  border: var(--line); border-radius: 50%; box-shadow: 3px 3px 0 var(--ink);
}
.va-msg p {
  border: var(--line); border-radius: 20px; padding: 11px 15px;
  font-size: 15px; line-height: 1.5; box-shadow: 4px 4px 0 var(--ink);
}
.va-msg[data-from="agent"] p { background: #fff; border-bottom-left-radius: 6px; }
.va-msg[data-from="diner"] { align-self: flex-end; flex-direction: row-reverse; }
.va-msg[data-from="diner"] p { background: var(--bubble); border-bottom-right-radius: 6px; }
.va-msg[data-from="diner"] .va-face { background: var(--lilac); }

.va-typing p { background: #fff; }
.va-typing i { display: inline-block; width: 7px; height: 7px; margin: 0 1px; border-radius: 50%; background: var(--pink); animation: va-bounce 1s infinite; }
.va-typing i:nth-child(2) { animation-delay: .15s; }
.va-typing i:nth-child(3) { animation-delay: .3s; }
@keyframes va-bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }

.va-composer { display: flex; gap: 10px; width: 100%; max-width: 880px; margin: 0 auto; }
.va-composer input {
  flex: 1; border: var(--line); border-radius: 99px; padding: 13px 20px;
  background: #fff; box-shadow: 4px 4px 0 var(--ink); outline: none; font-size: 15px;
}
.va-composer input:focus { background: #fffdf3; }
.va-composer button {
  border: var(--line); border-radius: 99px; padding: 12px 24px; cursor: pointer;
  background: var(--pink); color: #fff; font-weight: 900; font-size: 15px;
  box-shadow: 4px 4px 0 var(--ink);
}
.va-composer button:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--ink); }
`;

export function mount(root) {
  inject();

  const modules = enabledModules()
    .map(
      (m) => `
      <section class="va-card" data-status="${m.status}">
        <header><span>${m.emoji}</span> ${m.label}
          <span class="va-pill">${m.status === "live" ? "on" : "soon"}</span>
        </header>
        <div class="va-body">${m.body()}</div>
      </section>`,
    )
    .join("");

  const stream = state.messages
    .map(
      (m) => `
      <article class="va-msg" data-from="${m.from}">
        <div class="va-face">${m.from === "agent" ? "🍳" : "💅"}</div>
        <p>${escape(m.text)}</p>
      </article>`,
    )
    .join("");

  const typing = state.thinking
    ? `<article class="va-msg va-typing" data-from="agent">
         <div class="va-face">🍳</div>
         <p><i></i><i></i><i></i></p>
       </article>`
    : "";

  root.className = "va";
  root.innerHTML = `
    <aside class="va-rail">
      <div class="va-brand"><span>🍒</span><span>food agent</span></div>
      ${modules}
    </aside>

    <main class="va-chat">
      <div class="va-head">
        <h1>What are we making? ✨</h1>
        <div class="va-targets">
          <small>cooking for</small>
          ${["Kiana", "Wednesday"]
            .map(
              (n) => `<button class="va-target" data-target="${n}"
                 aria-pressed="${state.target.includes(n)}">${n}</button>`,
            )
            .join("")}
        </div>
      </div>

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
  root.querySelectorAll("[data-target]").forEach((b) =>
    b.addEventListener("click", () => toggleTarget(b.dataset.target)),
  );

  const input = root.querySelector(".va-composer input");
  input.addEventListener("input", () => (state.draft = input.value));
  root.querySelector(".va-composer").addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  input.focus();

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
