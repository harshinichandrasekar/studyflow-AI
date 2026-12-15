/**
 * Local accounts. Passwords are never stored: we keep a PBKDF2-SHA256 hash
 * (210,000 iterations, random 16-byte salt) made with the browser's Web Crypto API.
 * Accounts live only in this browser. Demo mode needs no password and is labelled
 * as such. Google sign-in only runs when CONFIG.GOOGLE_CLIENT_ID is set.
 */
import { storage } from "./storage.js";
import { uid } from "./utils.js";
import { CONFIG } from "../config.js";

const ITERATIONS = 210000;
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hashPassword(password, salt, iterations = ITERATIONS) {
  if (!crypto?.subtle) throw new Error("Secure password hashing needs https or localhost.");
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return b64(bits);
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const accounts = () => storage.getGlobal("accounts", []);
const saveAccounts = (list) => storage.setGlobal("accounts", list);
const norm = (email) => String(email || "").trim().toLowerCase();

export const DEMO_USER = { id: "demo", email: "demo@studyflow.local", name: "", mode: "demo" };

export const auth = {
  session() {
    const s = storage.getGlobal("session", null) || safeSession();
    if (!s || !s.userId) return null;
    if (s.mode === "demo") return { ...DEMO_USER };
    if (s.mode === "google") return { id: s.userId, email: s.email, name: s.name, mode: "google" };
    const acc = accounts().find((a) => a.id === s.userId);
    return acc ? { id: acc.id, email: acc.email, name: acc.name, mode: "local" } : null;
  },

  async signUp({ name, email, password }) {
    const list = accounts();
    if (list.some((a) => a.email === norm(email))) {
      return { ok: false, field: "email", message: "An account with this email already exists on this device. Try logging in instead." };
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashPassword(password, salt);
    const acc = { id: uid("u"), name: name.trim(), email: norm(email), salt: b64(salt), hash, iterations: ITERATIONS, createdAt: new Date().toISOString() };
    saveAccounts([...list, acc]);
    startSession({ userId: acc.id, mode: "local" }, true);
    return { ok: true, user: { id: acc.id, name: acc.name, email: acc.email, mode: "local" } };
  },

  async logIn({ email, password, remember }) {
    const acc = accounts().find((a) => a.email === norm(email));
    // Hash even when the account is missing so timing does not reveal which emails exist.
    const hash = await hashPassword(password, acc ? unb64(acc.salt) : new Uint8Array(16), acc ? acc.iterations : ITERATIONS);
    if (!acc || !constantTimeEqual(hash, acc.hash)) {
      return { ok: false, field: "password", message: "That email and password don’t match an account on this device. Check for typos, or create an account." };
    }
    startSession({ userId: acc.id, mode: "local" }, remember);
    return { ok: true, user: { id: acc.id, name: acc.name, email: acc.email, mode: "local" } };
  },

  startDemo() {
    startSession({ userId: DEMO_USER.id, mode: "demo" }, true);
    return { ...DEMO_USER };
  },

  googleConfigured: () => Boolean(CONFIG.GOOGLE_CLIENT_ID),

  /** Called with a verified Google ID token payload ({ sub, email, name }). */
  startGoogle(payload) {
    startSession({ userId: `g_${payload.sub}`, mode: "google", email: payload.email, name: payload.name || "" }, true);
  },

  logOut() {
    storage.removeGlobal("session");
    try { sessionStorage.removeItem("sf:v1:session"); } catch {}
  },

  /** Deletes a local account and its data (used by "Forgot password" on a local-only device). */
  deleteLocalAccount(email) {
    const list = accounts();
    const acc = list.find((a) => a.email === norm(email));
    if (!acc) return false;
    saveAccounts(list.filter((a) => a.id !== acc.id));
    storage.clearUser(acc.id);
    return true;
  },
  hasLocalAccount: (email) => accounts().some((a) => a.email === norm(email)),
};

function safeSession() {
  try { return JSON.parse(sessionStorage.getItem("sf:v1:session") || "null"); } catch { return null; }
}
function startSession(s, remember) {
  const value = { ...s, startedAt: new Date().toISOString() };
  if (remember) storage.setGlobal("session", value);
  else {
    storage.removeGlobal("session");
    sessionStorage.setItem("sf:v1:session", JSON.stringify(value));
  }
}
