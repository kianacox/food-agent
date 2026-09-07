import { describe, it, expect } from "vitest";
import {
  storedToken,
  rememberToken,
  forgetToken,
  tokenWasRefused,
  usableStorage,
  tokenHeader,
  HOUSEHOLD_TOKEN_HEADER,
} from "./access.js";

/**
 * Stands in for `localStorage`. Injected rather than mocked globally, so these
 * run under node with no DOM and nothing to tear down between tests.
 */
const fakeStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};

describe("storedToken", () => {
  it("has nothing on a device that has never been given a token", () => {
    expect(storedToken(fakeStorage())).toBe(null);
  });

  it("gives back the token this device was given", () => {
    const storage = fakeStorage();
    rememberToken(storage, "a-shared-household-token");

    expect(storedToken(storage)).toBe("a-shared-household-token");
  });
});

describe("tokenWasRefused", () => {
  it("recognises the refusal that means the token is wrong", () => {
    expect(tokenWasRefused(401)).toBe(true);
  });

  it("leaves every other failure alone", () => {
    // A 400 is a bad question and a 500 is the kitchen being closed; throwing
    // the token away for either would make the diner re-enter a working one.
    for (const status of [200, 400, 404, 500, 502, 504]) {
      expect(tokenWasRefused(status)).toBe(false);
    }
  });
});

describe("forgetToken", () => {
  it("leaves the device with nothing stored, so it is asked again", () => {
    const storage = fakeStorage();
    rememberToken(storage, "a-shared-household-token");

    forgetToken(storage);

    expect(storedToken(storage)).toBe(null);
  });

  it("is fine on a device that had none to begin with", () => {
    const storage = fakeStorage();

    expect(() => forgetToken(storage)).not.toThrow();
    expect(storedToken(storage)).toBe(null);
  });
});

describe("tokenHeader", () => {
  it("puts the token in the header the server reads", () => {
    // Pinned to the literal: the server names this header in its own code, and
    // the two are only the same wire contract if the strings match.
    expect(HOUSEHOLD_TOKEN_HEADER).toBe("x-household-token");
    expect(tokenHeader("a-shared-household-token")).toEqual({
      "x-household-token": "a-shared-household-token",
    });
  });

  it("sends no header at all when the device has no token", () => {
    // Better an absent header than an empty one: the request is refused either
    // way, and nothing is claimed that isn't true.
    expect(tokenHeader(null)).toEqual({});
  });
});

describe("a token that is not really a token", () => {
  it("is not remembered when it is blank", () => {
    const storage = fakeStorage();

    expect(rememberToken(storage, "   ")).toBe(null);
    expect(storedToken(storage)).toBe(null);
  });

  it("loses the spaces around a token pasted from a password manager", () => {
    const storage = fakeStorage();

    expect(rememberToken(storage, "  a-shared-household-token  ")).toBe(
      "a-shared-household-token",
    );
    expect(storedToken(storage)).toBe("a-shared-household-token");
  });

  it("counts a blank stored value as nothing stored", () => {
    const storage = fakeStorage();
    storage.setItem("food-agent.household-token", "  ");

    expect(storedToken(storage)).toBe(null);
  });
});

describe("storage that gives out part-way through the visit", () => {
  // A drawer that opened fine and then stops — a full quota, most often. The
  // gate has to keep working for this visit rather than taking the page down
  // with it.
  const hostileStorage = () => ({
    getItem: () => {
      throw new Error("access denied");
    },
    setItem: () => {
      throw new Error("access denied");
    },
    removeItem: () => {
      throw new Error("access denied");
    },
  });

  it("reads as nothing stored rather than throwing", () => {
    expect(storedToken(hostileStorage())).toBe(null);
  });

  it("still hands back the token it could not save", () => {
    // Storing is the convenience; carrying the token through this visit is the
    // point, so the caller gets a usable value either way.
    expect(rememberToken(hostileStorage(), "a-shared-household-token")).toBe(
      "a-shared-household-token",
    );
  });

  it("forgets without throwing", () => {
    expect(() => forgetToken(hostileStorage())).not.toThrow();
  });
});

describe("usableStorage", () => {
  it("keeps the device's own storage when the browser allows it", () => {
    const real = fakeStorage();
    const store = usableStorage(() => real);

    rememberToken(store, "a-shared-household-token");

    // The same drawer, so the token is still there on the next visit.
    expect(storedToken(real)).toBe("a-shared-household-token");
  });

  it("still remembers the token for the visit when storage is blocked", () => {
    // Reaching for `localStorage` at all throws where site data is blocked, so
    // even the reaching is guarded. The token then lives in memory: asked for
    // once a visit beats a gate that can never be got past.
    const store = usableStorage(() => {
      throw new Error("access denied");
    });

    rememberToken(store, "a-shared-household-token");

    expect(storedToken(store)).toBe("a-shared-household-token");
  });

  it("falls back when storage is there but refuses to be written to", () => {
    const store = usableStorage(() => ({
      getItem: () => null,
      setItem: () => {
        throw new Error("quota exceeded");
      },
      removeItem: () => {},
    }));

    rememberToken(store, "a-shared-household-token");

    expect(storedToken(store)).toBe("a-shared-household-token");
  });
});
