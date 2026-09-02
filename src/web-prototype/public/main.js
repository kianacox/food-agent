// PROTOTYPE — the route. Reads ?variant=, mounts that variant, mounts the
// switcher. Nothing else is shared between variants.
import { onChange } from "./app.js";
import { VARIANTS } from "./variants.js";
import { mountSwitcher } from "./switcher.js";

const key = (
  new URLSearchParams(location.search).get("variant") ?? "A"
).toUpperCase();
const active = VARIANTS[key] ? key : "A";

const root = document.getElementById("root");
const variant = await import(VARIANTS[active].file);

document.body.dataset.variant = active;
const render = () => variant.mount(root);
onChange(render);
render();

mountSwitcher(active);
