import { icon } from "../components/icons.js";
import { owlMarkup, Owl, caretPoint } from "../components/owl.js";
import { openModal, toast, confirmDialog } from "../components/ui.js";
import { logoMarkup } from "../components/layout.js";
import { auth } from "../core/auth.js";
import { store } from "../core/store.js";
import { CONFIG } from "../config.js";
import { esc } from "../core/utils.js";

const pwField = (id, name, label, placeholder, autocomplete) => `
  <div class="field"><label for="${id}">${label}</label>
    <div class="control pw-field">
      <input id="${id}" name="${name}" type="password" class="input" autocomplete="${autocomplete}" placeholder="${placeholder}" data-password required />
      <button type="button" class="pw-toggle" aria-label="Show password" aria-pressed="false" aria-controls="${id}">${icon("eye", 20, "i-show")}${icon("eyeOff", 20, "i-hide")}</button>
    </div></div>`;

export default {
  render(root, { mode, navigate }) {
    const demoHint = /demo=1/.test(location.hash);
    document.title = (mode === "signup" ? "Sign up" : "Log in") + " · StudyFlow AI";
    root.innerHTML = `
    <div class="auth-shell">
      <aside class="auth-brand">
        <a href="#/" aria-label="StudyFlow AI home">${logoMarkup(true)}</a>
        <div class="ab-copy">
          <h1>Plan smarter.<br /><em>Study better.</em><br />Achieve more.</h1>
          <p>Your study partner that organizes assignments, prioritizes deadlines and builds a schedule around your real free time.</p>
          <ul class="ab-features"><li>Day-by-day plans that explain themselves</li><li>Early warnings for overloaded weeks</li><li>Focus Mode, streaks and badges</li></ul>
        </div>
        <p class="ab-foot">© ${new Date().getFullYear()} StudyFlow AI</p>
      </aside>
      <main class="auth-side">
        <a href="#/" class="mobile-logo" aria-label="StudyFlow AI home">${logoMarkup(false)}</a>
        <div class="card-wrap">
          <div class="owl-perch">${owlMarkup({ size: 156, label: "Hoot the owl reacts as you fill in the form" })}</div>
          <section class="auth-card" aria-labelledby="auth-title">
            <div class="tabs" role="tablist" aria-label="Account" data-mode="${mode}">
              <span class="indicator" aria-hidden="true"></span>
              <button type="button" role="tab" id="tab-login" aria-controls="panel-login" aria-selected="${mode === "login"}" ${mode === "login" ? "" : 'tabindex="-1"'}>Log in</button>
              <button type="button" role="tab" id="tab-signup" aria-controls="panel-signup" aria-selected="${mode === "signup"}" ${mode === "signup" ? "" : 'tabindex="-1"'}>Sign up</button>
            </div>

            <div class="panel" id="panel-login" role="tabpanel" aria-labelledby="tab-login" ${mode === "login" ? "" : "hidden"}>
              <h2 id="auth-title">Welcome back</h2>
              <p class="sub">Pick up right where your last study session left off.</p>
              <form id="loginForm" data-mode="login" novalidate>
                <div class="field"><label for="login-email">Email address</label><div class="control"><input id="login-email" name="email" type="email" class="input" autocomplete="email" inputmode="email" placeholder="you@school.edu" data-watch required /></div></div>
                ${pwField("login-password", "password", "Password", "Your password", "current-password")}
                <div class="row"><label class="check"><input type="checkbox" name="remember" checked /> Remember me</label><button type="button" class="link-btn" id="forgot">Forgot password?</button></div>
                <div class="form-msg" role="alert"></div>
                <button class="btn btn-dark btn-lg btn-block submit" type="submit"><span class="btn-label">Log in</span>${icon("arrowRight", 18)}</button>
              </form>
            </div>

            <div class="panel" id="panel-signup" role="tabpanel" aria-labelledby="tab-signup" ${mode === "signup" ? "" : "hidden"}>
              <h2>Create your account</h2>
              <p class="sub">Build a study rhythm that actually sticks.</p>
              <form id="signupForm" data-mode="signup" novalidate>
                <div class="field"><label for="signup-name">Full name</label><div class="control"><input id="signup-name" name="name" type="text" class="input" autocomplete="name" placeholder="Alex Morgan" data-watch required /></div></div>
                <div class="field"><label for="signup-email">Email address</label><div class="control"><input id="signup-email" name="email" type="email" class="input" autocomplete="email" inputmode="email" placeholder="you@school.edu" data-watch required /></div></div>
                ${pwField("signup-password", "password", "Password", "At least 8 characters", "new-password")}
                ${pwField("signup-confirm", "confirm", "Confirm password", "Type it once more", "new-password")}
                <div class="form-msg" role="alert"></div>
                <button class="btn btn-dark btn-lg btn-block submit" type="submit"><span class="btn-label">Create account</span>${icon("arrowRight", 18)}</button>
              </form>
            </div>

            <div class="panel success-panel" id="panel-success" hidden>
              <h2>You’re in!</h2>
              <p class="sub" id="successText">Setting up your study space…</p>
              <div class="progress"><span></span></div>
            </div>

            <div class="alt" id="alt-auth">
              <div class="or"><span>or</span></div>
              <div id="google-slot">
                <button type="button" class="btn btn-secondary btn-block" id="google-btn" ${CONFIG.GOOGLE_CLIENT_ID ? "" : 'aria-disabled="true" aria-describedby="google-note"'}>${icon("google", 18)} Continue with Google</button>
                ${CONFIG.GOOGLE_CLIENT_ID ? "" : `<p class="google-note" id="google-note">Google sign-in isn’t configured for this copy. Add an OAuth client ID in <code>src/config.js</code> to enable it.</p>`}
              </div>
              <div class="demo-box ${demoHint ? "pulse" : ""}">
                <div><strong>${icon("zap", 16)} Demo access</strong><p>Explore everything without an account. Clearly labelled demo mode; data stays in this browser.</p></div>
                <button type="button" class="btn btn-primary" id="demo-btn">Continue in demo mode</button>
              </div>
              <p class="privacy-note">${icon("lock", 14)} Accounts are stored on this device. Passwords are kept only as salted PBKDF2 hashes, never as plain text.</p>
            </div>
          </section>
        </div>
      </main>
    </div>`;

    const owlWrap = root.querySelector(".owl-perch .owl-wrap");
    const owl = new Owl(owlWrap);
    let state = () => owl.state;
    const set = (s, o) => owl.setState(s, o);
    const BUBBLE = { success: "Welcome to StudyFlow AI!", error: "Hmm, let’s try that again" };
    const setS = (s, o = {}) => { set(s, o); owl.say(BUBBLE[s] || "", s); };

    // Name/email: owl reads along
    root.querySelectorAll("input[data-watch]").forEach((input) => {
      const follow = () => {
        if (["success", "thinking"].includes(state())) return;
        if (state() !== "watching") setS("watching");
        const p = caretPoint(input); owl.lookAt(p.x, p.y, 260);
      };
      input.addEventListener("focus", follow);
      input.addEventListener("input", () => { clearFieldError(input); follow(); });
      input.addEventListener("click", follow);
      input.addEventListener("blur", () => setTimeout(() => { if (state() === "watching" && !document.activeElement?.matches?.("input[data-watch]")) setS("idle"); }, 0));
    });

    // Passwords: cover / peek / curious / wink
    root.querySelectorAll(".pw-field").forEach((field) => {
      const input = field.querySelector("input");
      const toggle = field.querySelector(".pw-toggle");
      const visible = () => input.type === "text";
      const activity = () => {
        if (["success", "thinking"].includes(state())) return;
        if (visible()) { setS("peek"); const p = caretPoint(input); owl.lookAt(p.x, p.y, 260); }
        else if (state() !== "cover") setS("cover");
      };
      input.addEventListener("focus", () => { if (state() !== "error") activity(); });
      input.addEventListener("input", () => { clearFieldError(input); activity(); });
      input.addEventListener("blur", () => setTimeout(() => {
        if (document.activeElement?.matches?.("input[data-password]")) return;
        if (["success", "thinking"].includes(state())) return;
        if (!["cover", "peek"].includes(state())) return;
        if (input.value) setS("curious", { revertAfter: 3200 }); else setS("idle");
      }, 0));
      toggle.addEventListener("mousedown", (e) => e.preventDefault());
      toggle.addEventListener("click", () => {
        const show = !visible();
        input.type = show ? "text" : "password";
        field.classList.toggle("is-visible", show);
        toggle.setAttribute("aria-pressed", String(show));
        toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
        if (state() === "success") return;
        const focused = document.activeElement === input;
        if (show) { setS("peek", focused ? {} : { revertAfter: 2400 }); const p = caretPoint(input); owl.lookAt(p.x, p.y, 260); }
        else if (focused) setS("cover");
        else setS("wink", { revertAfter: 900 });
      });
    });

    // Tabs
    const tabs = root.querySelector(".tabs");
    const go = (m) => { if (m !== mode) navigate(`#/${m}`); };
    root.querySelector("#tab-login").onclick = () => go("login");
    root.querySelector("#tab-signup").onclick = () => go("signup");
    tabs.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = mode === "login" ? "signup" : "login";
      navigate(`#/${next}`);
      setTimeout(() => document.getElementById(`tab-${next}`)?.focus(), 0);
    });

    // Validation + messages
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    function clearFieldError(input) {
      input.removeAttribute("aria-invalid");
      const form = input.form;
      if (form?.querySelector(".form-msg").classList.contains("is-error")) clearFormError(form);
    }
    function clearFormError(form) {
      const msg = form.querySelector(".form-msg");
      msg.textContent = ""; msg.classList.remove("is-error");
      form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
      if (state() === "error") setS("idle");
    }
    function showError(form, message, fieldName) {
      const msg = form.querySelector(".form-msg");
      msg.textContent = message; msg.classList.add("is-error");
      if (fieldName && form.elements[fieldName]) form.elements[fieldName].setAttribute("aria-invalid", "true");
      setS("error");
    }
    function validate(m, d) {
      if (m === "signup" && !d.name.trim()) return { field: "name", message: "What should we call you? Add your name to continue." };
      if (!d.email.trim()) return { field: "email", message: "Add your email address so we can find your account." };
      if (!emailOk(d.email.trim())) return { field: "email", message: "That email looks a little off. Mind checking it?" };
      if (!d.password) return { field: "password", message: "Your password is still empty." };
      if (m === "signup" && d.password.length < 8) return { field: "password", message: "Use at least 8 characters for a strong password." };
      if (m === "signup" && d.password !== d.confirm) return { field: "confirm", message: "Those two passwords don’t quite match yet." };
      return null;
    }

    async function onSubmit(e) {
      e.preventDefault();
      const form = e.currentTarget;
      const m = form.dataset.mode;
      clearFormError(form);
      const d = Object.fromEntries(new FormData(form));
      d.name = d.name || ""; d.confirm = d.confirm || "";
      const problem = validate(m, d);
      if (problem) { showError(form, problem.message, problem.field); form.elements[problem.field]?.focus(); return; }
      const btn = form.querySelector(".submit");
      btn.disabled = true; btn.setAttribute("aria-busy", "true");
      const label = btn.querySelector(".btn-label").textContent;
      btn.querySelector(".btn-label").textContent = m === "login" ? "Checking…" : "Creating account…";
      document.activeElement?.blur();
      setS("thinking");
      try {
        const res = m === "login" ? await auth.logIn({ email: d.email, password: d.password, remember: !!d.remember }) : await auth.signUp({ name: d.name, email: d.email, password: d.password });
        if (res.ok) return onSuccess(m, res.user);
        showError(form, res.message, res.field);
      } catch (err) {
        showError(form, err.message || "Something went wrong. Please try again.");
      } finally {
        btn.disabled = false; btn.removeAttribute("aria-busy"); btn.querySelector(".btn-label").textContent = label;
      }
    }
    root.querySelectorAll("form").forEach((f) => f.addEventListener("submit", onSubmit));

    function onSuccess(m, user) {
      setS("success");
      store.load(user);
      const first = (user.name || store.state.profile.name || "").trim().split(/\s+/)[0];
      root.querySelector("#successText").textContent = m === "signup" ? `Great to meet you${first ? ", " + first : ""}! Setting up your study space…` : `Welcome back${first ? ", " + first : ""}! Loading your dashboard…`;
      tabs.hidden = true;
      root.querySelector("#panel-login").hidden = true;
      root.querySelector("#panel-signup").hidden = true;
      root.querySelector("#alt-auth").hidden = true;
      root.querySelector("#panel-success").hidden = false;
      setTimeout(() => navigate(store.state.profile.onboarded ? "#/app/dashboard" : "#/onboarding"), 1900);
    }

    // Demo access
    root.querySelector("#demo-btn").onclick = () => {
      const user = auth.startDemo();
      onSuccess("login", user);
      root.querySelector("#successText").textContent = "Demo mode is on. Your data stays in this browser.";
    };
    if (demoHint) setTimeout(() => root.querySelector("#demo-btn")?.focus(), 50);

    // Google sign-in (only when configured)
    const gbtn = root.querySelector("#google-btn");
    gbtn.onclick = () => {
      if (!CONFIG.GOOGLE_CLIENT_ID) {
        toast({ title: "Google sign-in isn’t set up", text: "Add your Google OAuth client ID in src/config.js. Until then, use an account or demo mode.", iconName: "info" });
        return;
      }
      startGoogle();
    };
    function startGoogle() {
      const run = () => {
        window.google.accounts.id.initialize({
          client_id: CONFIG.GOOGLE_CLIENT_ID,
          callback: (resp) => {
            try {
              const payload = JSON.parse(atob(resp.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
              auth.startGoogle(payload);
              onSuccess("login", auth.session());
            } catch { toast({ title: "Google sign-in failed", tone: "warning" }); }
          },
        });
        window.google.accounts.id.prompt();
      };
      if (window.google?.accounts?.id) return run();
      const sc = document.createElement("script");
      sc.src = "https://accounts.google.com/gsi/client"; sc.async = true; sc.onload = run;
      sc.onerror = () => toast({ title: "Couldn’t load Google sign-in", text: "Check your connection.", tone: "warning" });
      document.head.appendChild(sc);
    }

    // Forgot password: honest about local-only accounts
    root.querySelector("#forgot").onclick = () => {
      const email = root.querySelector("#login-email").value.trim();
      const { el, close } = openModal({
        title: "Forgot your password?", size: "sm",
        body: `<p class="muted" style="font-size:14.5px">StudyFlow accounts in this version live only on this device, so there is no email reset and nobody (including us) can read your password. You can remove the local account and create a new one. That also deletes its study data on this device.</p>
          <div class="field" style="margin-top:16px"><label for="fp-email">Account email</label><input id="fp-email" class="input" type="email" value="${esc(email)}" placeholder="you@school.edu" /></div>
          <p class="error" id="fp-err" hidden></p>`,
        footer: `<button class="btn btn-secondary" type="button" data-close>Cancel</button><button class="btn btn-danger" type="button" id="fp-go">Remove local account</button>`,
      });
      el.querySelector("#fp-go").onclick = async () => {
        const v = el.querySelector("#fp-email").value.trim();
        const err = el.querySelector("#fp-err");
        if (!auth.hasLocalAccount(v)) { err.textContent = "No account with that email exists on this device."; err.hidden = false; return; }
        close();
        if (await confirmDialog({ title: "Remove this account?", text: `The account ${v} and all of its study data on this device will be permanently deleted.`, confirmLabel: "Remove account", danger: true })) {
          auth.deleteLocalAccount(v);
          toast({ title: "Account removed", text: "You can sign up again with the same email.", tone: "success" });
          navigate("#/signup");
        }
      };
    };

    owl.say(mode === "signup" ? "Hi! I’ll cover my eyes for your password." : "", "info", mode === "signup" ? 3200 : 0);
    return () => owl.destroy();
  },
};
