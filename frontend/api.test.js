import { describe, it, expect } from "vitest";
import { readResponse } from "./api.js";

describe("readResponse", () => {
  it("returns the parsed body of a successful reply", () => {
    expect(
      readResponse({ ok: true, status: 200, body: '{"reply":"Courgette risotto."}' }),
    ).toEqual({ ok: true, data: { reply: "Courgette risotto." } });
  });

  it("uses the server's own message when it sends one", () => {
    expect(
      readResponse({ ok: false, status: 400, body: '{"error":"Somebody has to be eating."}' }),
    ).toEqual({ ok: false, message: "Somebody has to be eating." });
  });

  // The host serves the API as a function behind a CDN. A timeout, a cold-start
  // failure or a body over the size limit is answered by the platform, not by
  // express, and the platform answers in HTML. Parsing that as JSON threw, and
  // the diner was shown "Unexpected token '<'".
  it("survives an HTML error page from the host", () => {
    const result = readResponse({
      ok: false,
      status: 504,
      body: "<!DOCTYPE html><html><body><h1>Gateway Timeout</h1></body></html>",
    });
    expect(result.ok).toBe(false);
    expect(result.message).not.toContain("<");
    expect(result.message).toContain("504");
  });

  it("survives an empty error body", () => {
    const result = readResponse({ ok: false, status: 502, body: "" });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("502");
  });

  it("survives a body that is JSON but carries no error field", () => {
    const result = readResponse({ ok: false, status: 500, body: '{"detail":"nope"}' });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("500");
  });

  it("treats an unreadable success body as a failure rather than throwing", () => {
    const result = readResponse({ ok: true, status: 200, body: "not json at all" });
    expect(result.ok).toBe(false);
    expect(result.message).toBeTruthy();
  });

  it("never throws, whatever it is handed", () => {
    for (const body of ["", "<html>", "null", "[]", "{", "undefined"]) {
      expect(() => readResponse({ ok: false, status: 500, body })).not.toThrow();
      expect(() => readResponse({ ok: true, status: 200, body })).not.toThrow();
    }
  });
});
