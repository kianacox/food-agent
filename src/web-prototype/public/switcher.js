// PROTOTYPE — the floating variant switcher, plus two panels that surface the
// state each variant is rendering from. Not part of the design being judged.
import { MODULE_REGISTRY, state, emit, onChange, html } from "./app.js";
import { VARIANTS } from "./variants.js";

const KEYS = Object.keys(VARIANTS);

function go(key) {
  const url = new URL(location.href);
  url.searchParams.set("variant", key);
  location.href = url.toString(); // full reload: variants own the whole document
}

const cycle = (current, step) =>
  KEYS[(KEYS.indexOf(current) + step + KEYS.length) % KEYS.length];

export function mountSwitcher(current) {
  const bar = html`
    <div class="proto-bar">
      <button data-act="prev" title="previous variant">◀</button>
      <span class="proto-label">
        <b>${current}</b> · ${VARIANTS[current].name}
      </span>
      <button data-act="next" title="next variant">▶</button>
      <button data-act="modules">modules</button>
      <button data-act="state">state</button>
    </div>
  `;
  document.body.append(bar);

  let panel = null;
  const closePanel = () => {
    panel?.remove();
    panel = null;
  };

  const openPanel = (which) => {
    const wasOpen = panel?.dataset.which === which;
    closePanel();
    if (wasOpen) return;
    panel = which === "modules" ? modulesPanel() : statePanel();
    panel.dataset.which = which;
    document.body.append(panel);
  };

  bar.addEventListener("click", (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (act === "prev") go(cycle(current, -1));
    if (act === "next") go(cycle(current, 1));
    if (act === "modules" || act === "state") openPanel(act);
  });

  // Keep an open state panel honest as the conversation moves.
  onChange(() => {
    if (panel?.dataset.which !== "state") return;
    const fresh = statePanel();
    fresh.dataset.which = "state";
    panel.replaceWith(fresh);
    panel = fresh;
  });

  // Arrow keys cycle too — but never while the diner is typing.
  addEventListener("keydown", (e) => {
    const t = document.activeElement;
    if (t && (t.matches("input, textarea") || t.isContentEditable)) return;
    if (e.key === "ArrowLeft") go(cycle(current, -1));
    if (e.key === "ArrowRight") go(cycle(current, 1));
  });
}

// Add/remove modules at runtime — the point being that every variant redraws
// itself from the registry without knowing what a "pantry" is.
function modulesPanel() {
  const panel = html`
    <div class="proto-panel">
      <h4>Modules — tick to add, untick to remove</h4>
      <div>
        ${MODULE_REGISTRY.map(
          (m) => `
          <label>
            <input type="checkbox" value="${m.id}"
              ${state.enabled.includes(m.id) ? "checked" : ""}
              ${m.required ? "disabled" : ""} />
            ${m.emoji} ${m.label}
            <span style="color:#8d84a0">(${m.required ? "required" : m.status})</span>
          </label>`,
        ).join("")}
      </div>
      <p class="proto-hint">
        Each variant renders whatever is ticked. A new surface later = one entry
        in MODULE_REGISTRY, no layout work.
      </p>
    </div>
  `;
  panel.addEventListener("change", (e) => {
    const { value, checked } = e.target;
    state.enabled = checked
      ? [...state.enabled, value]
      : state.enabled.filter((id) => id !== value);
    emit();
  });
  return panel;
}

function statePanel() {
  return html`
    <div class="proto-panel">
      <h4>State</h4>
      <pre>${JSON.stringify(
        {
          target: state.target,
          enabled: state.enabled,
          thinking: state.thinking,
          messages: state.messages.map((m) => `${m.from}: ${m.text.slice(0, 60)}…`),
        },
        null,
        2,
      )}</pre>
    </div>
  `;
}
