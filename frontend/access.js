// The household's shared token, as the browser holds it.
//
// Only the decisions live here, over a storage object handed in, so they run
// under node with no DOM. The asking and the wiring stay in app.js.
//
// The token never comes from the bundle: it is typed in on the device and kept
// on the device, and only ever exists elsewhere as a variable on the server.

const KEY = "food-agent.household-token";

/** Must match the header the server reads: a wire contract, written twice. */
export const HOUSEHOLD_TOKEN_HEADER = "x-household-token";

/**
 * A drawer that opened fine can still stop part-way through a visit — a full
 * quota, most often. Remembering the token is the convenience; being able to
 * ask at all is the point, so a refusal reads as empty and the visit carries
 * on.
 */
function attempt(read, fallback = null) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

/**
 * The drawer this device will keep the token in.
 *
 * Takes a getter rather than the storage itself, because reading
 * `localStorage` at all throws in a browser set to block site data — even the
 * reaching for it has to be guarded. Where it is refused, the token lives in
 * memory instead: asked for once a visit beats a gate that can never be got
 * past.
 */
export function usableStorage(getStorage) {
  const probe = "food-agent.probe";
  const storage = attempt(() => {
    const candidate = getStorage();
    candidate.setItem(probe, "1");
    candidate.removeItem(probe);
    return candidate;
  });
  if (storage) return storage;

  const held = new Map();
  return {
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => held.set(key, value),
    removeItem: (key) => held.delete(key),
  };
}

/** A token with nothing in it is no token, however it got here. */
const clean = (token) =>
  typeof token === "string" && token.trim() ? token.trim() : null;

export function storedToken(storage) {
  return clean(attempt(() => storage.getItem(KEY)));
}

/**
 * Kept, so the token is entered once rather than every visit. Hands back the
 * value now in force, which the gate needs to know it has something to close
 * on. Trimmed, because a token arrives pasted at least as often as typed.
 */
export function rememberToken(storage, token) {
  const kept = clean(token);
  if (kept) attempt(() => storage.setItem(KEY, kept));
  return kept;
}

/**
 * Used when the server refuses the token: dropping it is what makes the page
 * ask again, so one that has stopped working is corrected in place rather than
 * by clearing browser data.
 */
export function forgetToken(storage) {
  attempt(() => storage.removeItem(KEY));
}

/** As opposed to the question being wrong, or the kitchen being closed. */
export function tokenWasRefused(status) {
  return status === 401;
}

/**
 * What a request has to carry. Nothing at all when the device has no token: an
 * empty header claims something untrue, and is refused just the same.
 */
export function tokenHeader(token) {
  return token ? { [HOUSEHOLD_TOKEN_HEADER]: token } : {};
}
