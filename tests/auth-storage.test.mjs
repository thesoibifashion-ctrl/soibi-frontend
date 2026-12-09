import assert from "node:assert/strict";
import { test } from "node:test";

const values = new Map();
const storage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: (key) => values.delete(key),
};
const listeners = new Map();
globalThis.window = {
  localStorage: storage,
  atob: globalThis.atob,
  setTimeout: () => 1,
  clearTimeout: () => undefined,
  dispatchEvent: () => true,
  addEventListener: (name, listener) => listeners.set(name, listener),
};
process.env.NEXT_PUBLIC_API_BASE_URL = "";

const encodedPayload = (exp) => Buffer.from(JSON.stringify({ exp })).toString("base64url");
const makeToken = (exp) => `header.${encodedPayload(exp)}.signature`;

test("access-token session persists, restores, and expires from its JWT exp", async () => {
  const first = await import("../src/lib/auth-storage.ts?first");
  const token = makeToken(Math.floor(Date.now() / 1000) + 24 * 60 * 60);
  const user = { id: "profile-1", role: "customer" };

  assert.equal(first.authStorage.setToken(token, user), true);
  assert.equal(storage.getItem("soibi.access-token"), token);
  assert.deepEqual(JSON.parse(storage.getItem("soibi.auth-user")), user);

  const afterReload = await import("../src/lib/auth-storage.ts?after-reload");
  assert.equal(await afterReload.initializeAuth(), true);
  assert.equal(afterReload.authStorage.getToken(), token);
  assert.deepEqual(afterReload.authStorage.getUser(), user);

  values.set("soibi.access-token", makeToken(Math.floor(Date.now() / 1000) - 1));
  values.set("soibi.auth-user", JSON.stringify(user));
  const afterExpiry = await import("../src/lib/auth-storage.ts?after-expiry");
  assert.equal(await afterExpiry.initializeAuth(), false);
  assert.equal(storage.getItem("soibi.access-token"), null);
  assert.equal(storage.getItem("soibi.auth-user"), null);

  values.set("soibi.access-token", "malformed");
  const afterMalformed = await import("../src/lib/auth-storage.ts?after-malformed");
  assert.equal(afterMalformed.authStorage.getToken(), null);
  assert.equal(storage.getItem("soibi.access-token"), null);

  first.authStorage.setToken(token, user);
  await first.logout();
  assert.equal(first.authStorage.getToken(), null);
  assert.equal(storage.getItem("soibi.auth-user"), null);
});
