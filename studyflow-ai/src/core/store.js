/**
 * App state + actions. Components read `store.state` and call actions; every
 * action saves only the collections it changed, then notifies subscribers.
 */
import { storage } from "./storage.js";
import { uid, round1 } from "./utils.js";
import { todayKey } from "./dates.js";
import { buildDemoAssignments } from "./demoData.js";
import { newlyEarned } from "./achievements.js";
import { planStudySchedule } from "../planner/index.js";

export const DEFAULT_PREFS = {
  dailyHours: 3,
  studyDays: [1, 2, 3, 4, 5],
  maxSessionHours: 2,
  bufferDays: 1,
  weeklyGoalHours: 10,
  notify: { achievements: true, workload: true, deadlines: true, browser: false },
};
const DEFAULTS = {
  profile: () => ({ name: "", email: "", goals: [], onboarded: false, createdAt: new Date().toISOString() }),
  prefs: () => structuredClone(DEFAULT_PREFS),
  assignments: () => [],
  plan: () => null,
  focus: () => [],
  activity: () => [],
  achievements: () => ({}),
  meta: () => ({ plansGenerated: 0, planStale: false, demoLoaded: false }),
};
const COLLECTIONS = Object.keys(DEFAULTS);

function validate(name, v) {
  const d = DEFAULTS[name]();
  if (name === "plan") return v && Array.isArray(v.sessions) ? v : null;
  if (Array.isArray(d)) return Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && x.id) : d;
  if (v && typeof v === "object" && !Array.isArray(v)) {
    if (name === "prefs") return { ...d, ...v, notify: { ...d.notify, ...(v.notify || {}) }, studyDays: Array.isArray(v.studyDays) ? v.studyDays : d.studyDays };
    return { ...d, ...v };
  }
  return d;
}

const listeners = new Set();
const eventListeners = new Set();

export const store = {
  userId: null,
  user: null,
  state: null,

  load(user) {
    this.userId = user.id;
    this.user = user;
    const s = {};
    for (const c of COLLECTIONS) s[c] = validate(c, storage.get(user.id, c, DEFAULTS[c]()));
    if (!s.profile.email && user.email) s.profile.email = user.email;
    if (!s.profile.name && user.name) s.profile.name = user.name;
    this.state = s;
    return s;
  },
  unload() { this.userId = null; this.user = null; this.state = null; },

  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  onEvent(fn) { eventListeners.add(fn); return () => eventListeners.delete(fn); },
  emit(evt) { eventListeners.forEach((fn) => fn(evt)); },

  /** Replace collections immutably, persist just those, then check achievements. */
  commit(patch, { silent = false } = {}) {
    const next = { ...this.state, ...patch };
    const changed = Object.keys(patch);
    try {
      for (const c of changed) storage.set(this.userId, c, next[c]);
    } catch (err) {
      this.emit({ type: "error", message: "Couldn’t save to this browser’s storage. It may be full or blocked." });
      throw err;
    }
    this.state = next;
    const earned = newlyEarned(next);
    if (earned.length) {
      const achievements = { ...next.achievements };
      const at = new Date().toISOString();
      earned.forEach((id) => (achievements[id] = at));
      storage.set(this.userId, "achievements", achievements);
      this.state = { ...this.state, achievements };
      earned.forEach((id) => this.emit({ type: "achievement", id }));
    }
    if (!silent) listeners.forEach((fn) => fn(this.state, changed));
  },

  /* ---------------- Profile & preferences ---------------- */
  completeOnboarding({ name, dailyHours, studyDays, goals, weeklyGoalHours }) {
    this.commit({
      profile: { ...this.state.profile, name: name.trim(), goals, onboarded: true },
      prefs: { ...this.state.prefs, dailyHours, studyDays, weeklyGoalHours },
    });
  },
  updateProfile(patch) { this.commit({ profile: { ...this.state.profile, ...patch } }); },
  updatePrefs(patch) {
    const prefs = { ...this.state.prefs, ...patch, notify: { ...this.state.prefs.notify, ...(patch.notify || {}) } };
    const planAffecting = ["dailyHours", "studyDays", "maxSessionHours", "bufferDays"].some((k) => k in patch);
    this.commit(planAffecting && this.state.plan ? { prefs, meta: { ...this.state.meta, planStale: true } } : { prefs });
  },

  /* ---------------- Assignments ---------------- */
  addAssignment(data) {
    const now = new Date().toISOString();
    const a = { id: uid("as"), completed: false, completedAt: null, notes: "", createdAt: now, updatedAt: now, ...clean(data) };
    this.commit({ assignments: [...this.state.assignments, a], ...this.stale() });
    return a;
  },
  updateAssignment(id, data) {
    const assignments = this.state.assignments.map((a) => (a.id === id ? { ...a, ...clean(data), updatedAt: new Date().toISOString() } : a));
    this.commit({ assignments, ...this.stale() });
  },
  deleteAssignment(id) {
    const patch = { assignments: this.state.assignments.filter((a) => a.id !== id) };
    if (this.state.plan) patch.plan = { ...this.state.plan, sessions: this.state.plan.sessions.filter((s) => s.assignmentId !== id) };
    this.commit(patch);
  },
  setAssignmentComplete(id, done) {
    const a = this.state.assignments.find((x) => x.id === id);
    if (!a || a.completed === done) return;
    const today = todayKey();
    const assignments = this.state.assignments.map((x) => (x.id === id ? { ...x, completed: done, completedAt: done ? new Date().toISOString() : null } : x));
    const patch = { assignments };
    if (done) {
      patch.activity = [...this.state.activity, { id: uid("act"), type: "assignment", refId: id, date: today, at: new Date().toISOString(), hours: 0 }];
      // Unfinished sessions for a finished assignment are no longer needed.
      if (this.state.plan) patch.plan = { ...this.state.plan, sessions: this.state.plan.sessions.filter((s) => s.assignmentId !== id || s.completed) };
    } else {
      patch.activity = this.state.activity.filter((x) => !(x.type === "assignment" && x.refId === id));
      if (this.state.plan) patch.meta = { ...this.state.meta, planStale: true };
    }
    this.commit(patch);
    if (done) this.emit({ type: "assignment-complete", id });
  },
  stale() { return this.state.plan ? { meta: { ...this.state.meta, planStale: true } } : {}; },

  /* ---------------- Study plan ---------------- */
  async generatePlan() {
    const { assignments, prefs, plan } = this.state;
    const result = await planStudySchedule({ assignments, sessions: plan?.sessions || [], prefs, today: todayKey() });
    this.commit({ plan: result, meta: { ...this.state.meta, plansGenerated: (this.state.meta.plansGenerated || 0) + 1, planStale: false } });
    return result;
  },
  moveSession(id, date) {
    const sessions = this.state.plan.sessions
      .map((s) => (s.id === id ? { ...s, date, moved: true } : s))
      .sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
    this.commit({ plan: { ...this.state.plan, sessions } });
  },
  setSessionComplete(id, done) {
    const s = this.state.plan?.sessions.find((x) => x.id === id);
    if (!s || s.completed === done) return;
    const at = new Date().toISOString();
    const sessions = this.state.plan.sessions.map((x) => (x.id === id ? { ...x, completed: done, completedAt: done ? at : null } : x));
    const activity = done
      ? [...this.state.activity, { id: uid("act"), type: "session", refId: id, assignmentId: s.assignmentId, date: todayKey(), at, hours: s.hours }]
      : this.state.activity.filter((x) => !(x.type === "session" && x.refId === id));
    this.commit({ plan: { ...this.state.plan, sessions }, activity });
  },

  /* ---------------- Focus ---------------- */
  logFocusSession({ assignmentId, minutes }) {
    const at = new Date().toISOString();
    const entry = { id: uid("fs"), assignmentId: assignmentId || null, minutes, completedAt: at, date: todayKey() };
    this.commit({
      focus: [...this.state.focus, entry],
      activity: [...this.state.activity, { id: uid("act"), type: "focus", refId: entry.id, assignmentId: entry.assignmentId, date: entry.date, at, hours: round1(minutes / 60) }],
    });
  },

  /* ---------------- Data management ---------------- */
  loadDemoData() {
    const existing = new Set(this.state.assignments.filter((a) => a.demo).map((a) => a.title));
    const fresh = buildDemoAssignments(todayKey()).filter((a) => !existing.has(a.title));
    this.commit({ assignments: [...this.state.assignments, ...fresh], meta: { ...this.state.meta, demoLoaded: true, planStale: !!this.state.plan } });
    return fresh.length;
  },
  resetDemo() {
    this.commit({
      assignments: buildDemoAssignments(todayKey()),
      plan: null, focus: [], activity: [], achievements: {},
      meta: { ...DEFAULTS.meta(), demoLoaded: true },
    });
  },
  clearAllData() {
    storage.clearUser(this.userId);
    this.load(this.user);
    listeners.forEach((fn) => fn(this.state, COLLECTIONS));
  },
  exportData() {
    return JSON.stringify({ app: "StudyFlow AI", version: 1, exportedAt: new Date().toISOString(), data: this.state }, null, 2);
  },
};

function clean(d) {
  const out = {};
  if ("title" in d) out.title = String(d.title).trim();
  if ("subject" in d) out.subject = String(d.subject).trim();
  if ("dueDate" in d) out.dueDate = d.dueDate;
  if ("difficulty" in d) out.difficulty = ["easy", "medium", "hard"].includes(d.difficulty) ? d.difficulty : "medium";
  if ("estimatedHours" in d) out.estimatedHours = Math.max(0.5, Math.round(Number(d.estimatedHours) * 2) / 2 || 1);
  if ("notes" in d) out.notes = String(d.notes || "").trim();
  return out;
}
