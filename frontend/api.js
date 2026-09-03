// Reading what came back from the API.
//
// Deployed, the API is a function behind a CDN, and not everything that answers
// is the agent's server. A timeout, a cold-start failure or an oversized body
// is answered by the platform in HTML. So the body is read as text and parsed
// defensively — never parsed before the status is known.

/** The message shown when the body carries none of its own. */
function fallbackMessage(status) {
  return `The kitchen didn't answer properly (${status}) — try again in a moment.`;
}

function parse(body) {
  try {
    const parsed = JSON.parse(body);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Turns a response into one of two outcomes, and never throws: every caller of
 * this is inside a send the diner is waiting on.
 *
 * Takes the already-read body rather than the response, so the decision is a
 * plain function of three values and needs no browser to test.
 */
export function readResponse({ ok, status, body }) {
  const data = parse(body);

  if (!ok) {
    return {
      ok: false,
      message:
        typeof data?.error === "string" && data.error
          ? data.error
          : fallbackMessage(status),
    };
  }

  return data
    ? { ok: true, data }
    : { ok: false, message: fallbackMessage(status) };
}
