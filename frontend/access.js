// The household's shared token, as the browser holds it.
//
// Only the decisions live here — is one stored, was the last request refused,
// what does a request have to carry — over a storage object handed in, so this
// runs under node with no DOM. The asking and the wiring stay in app.js.
//
// The token never comes from the bundle: it is typed in on the device and kept
// on the device, and only ever exists elsewhere as a variable on the server.

const KEY = "food-agent.household-token";

/**
 * Must match the header the server reads. Two runtimes, so the name is written
 * twice; both sides pin the literal in a test.
 */
export const HOUSEHOLD_TOKEN_HEADER = "x-household-token";

/**
 * Storage is not always there to be had: a private window, or a browser set to
 * block site data, throws on the first touch. Remembering the token is the
 * convenience — being able to ask at all is the point — so a refusal reads as
 * an empty drawer and the visit carries on.
 */
function attempt(read, fallback = null) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

/** A token with nothing in it is no token, however it got here. */
const clean = (token) =>
  typeof token === "string" && token.trim() ? token.trim() : null;

/** The token this device was given, or null if it has none. */
export function storedToken(storage) {
  return clean(attempt(() => storage.getItem(KEY)));
}

/**
 * Keeps `token` on this device, so it is entered once rather than every visit,
 * and hands back the value now in force — null if there was nothing to keep.
 *
 * Trimmed, because a token arrives pasted at least as often as typed.
 */
export function rememberToken(storage, token) {
  const kept = clean(token);
  if (kept) attempt(() => storage.setItem(KEY, kept));
  return kept;
}

/**
 * Drops the stored token, so the page asks for one again.
 *
 * Used when the server refuses it: a token that has stopped working is
 * corrected in place, rather than by clearing browser data.
 */
export function forgetToken(storage) {
  attempt(() => storage.removeItem(KEY));
}

/**
 * Whether a response means the token was refused, as opposed to the question
 * being wrong (400) or the kitchen being closed (500).
 */
export function isRejection(status) {
  return status === 401;
}

/**
 * What a request has to carry. Nothing at all when the device has no token: an
 * empty header claims something untrue, and is refused just the same.
 */
export function tokenHeader(token) {
  return token ? { [HOUSEHOLD_TOKEN_HEADER]: token } : {};
}
