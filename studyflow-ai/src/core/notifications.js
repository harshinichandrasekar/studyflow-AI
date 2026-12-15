/** Deadline reminders: in-app toast once per session and optional browser notifications once per day. */
import { todayKey, diffDays, relativeDue } from "./dates.js";
import { toast } from "../components/ui.js";
import { storage } from "./storage.js";

export function dueSoon(state, today = todayKey()) {
  return state.assignments.filter((a) => !a.completed && diffDays(today, a.dueDate) >= 0 && diffDays(today, a.dueDate) <= 1);
}

export function checkDeadlineNotifications(state) {
  const soon = dueSoon(state);
  if (!soon.length) return;
  const today = todayKey();
  if (state.prefs.notify.deadlines && !sessionStorage.getItem("sf:v1:deadline-toast")) {
    sessionStorage.setItem("sf:v1:deadline-toast", "1");
    toast({
      title: soon.length === 1 ? `“${soon[0].title}” is ${relativeDue(soon[0].dueDate).toLowerCase()}` : `${soon.length} assignments due within a day`,
      text: soon.length === 1 ? "Open Today to see what to work on first." : soon.map((a) => a.title).join(" · "),
      tone: "warning", iconName: "bell", timeout: 7000,
    });
  }
  if (state.prefs.notify.browser && "Notification" in window && Notification.permission === "granted") {
    if (storage.getGlobal("lastNotified", "") === today) return;
    storage.setGlobal("lastNotified", today);
    try { new Notification("StudyFlow AI: deadlines coming up", { body: soon.map((a) => `${a.title} (${relativeDue(a.dueDate)})`).join("\n") }); } catch {}
  }
}
