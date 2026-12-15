import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { logoMarkup } from "../components/layout.js";
import { store } from "../core/store.js";

const FEATURES = [
  ["sparkle", "AI Study Planner", "Turns deadlines, difficulty and your free hours into a day-by-day schedule, and explains every decision."],
  ["book", "Assignment manager", "Add, edit, search, filter and sort every assignment with progress tracking built in."],
  ["calendar", "Interactive calendar", "Month and week views with deadlines, study sessions and overloaded days at a glance."],
  ["alert", "Workload alerts", "Spots overlapping deadlines and overloaded days early, and suggests what to move."],
  ["today", "Today view", "Opens on exactly what to work on next, and how much study time you have left."],
  ["timer", "Focus Mode", "A calm 25/5 timer with Hoot the owl keeping you company. Every session counts."],
  ["flame", "Streaks & progress", "Weekly charts and streaks built only from study you actually completed."],
  ["trophy", "Achievements", "Earn badges for real milestones, with a little owl celebration for each."],
];

export default {
  render(root, { user }) {
    const loggedIn = !!user;
    const cta = loggedIn ? (store.state?.profile.onboarded ? "#/app/dashboard" : "#/onboarding") : "#/signup";
    root.innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="landing">
      <header class="l-nav" id="top">
        <div class="l-wrap l-nav-inner">
          <a href="#/" class="l-logo" aria-label="StudyFlow AI home">${logoMarkup(false)}</a>
          <nav class="l-links" aria-label="Homepage sections">
            <a href="#features" data-scroll>Features</a><a href="#planner" data-scroll>AI Planner</a><a href="#how" data-scroll>How it works</a>
          </nav>
          <div class="l-actions">
            ${loggedIn ? `<a class="btn btn-dark" href="${cta}">Open dashboard ${icon("arrowRight", 16)}</a>` : `<a class="btn btn-ghost" href="#/login">Log in</a><a class="btn btn-primary" href="#/signup">Get Started</a>`}
          </div>
        </div>
      </header>

      <main id="main">
        <section class="hero">
          <div class="l-wrap hero-inner">
            <div class="hero-copy">
              <p class="eyebrow pill">${icon("sparkle", 14)} Plan Smarter. Study Better. Achieve More.</p>
              <h1>Take Control of Your <em>Study Life.</em></h1>
              <p class="lead">StudyFlow AI brings every assignment, deadline and study hour into one calm place. It prioritizes what matters, warns you before weeks get overloaded and builds a personal study schedule that fits the time you actually have.</p>
              <div class="hero-ctas">
                <a class="btn btn-primary btn-lg" href="${cta}" id="hero-start">Get Started ${icon("arrowRight", 18)}</a>
                <a class="btn btn-secondary btn-lg" href="#features" data-scroll>Explore Features</a>
              </div>
              <ul class="hero-trust"><li>${icon("check", 16)} Free, no credit card</li><li>${icon("check", 16)} Try instantly in demo mode</li><li>${icon("check", 16)} Your data stays in your browser</li></ul>
            </div>
            <div class="hero-art" aria-label="Illustration: Hoot the owl with a sample study plan">
              <div class="art-circle"></div>
              <div class="art-owl">${owlMarkup({ size: 260, label: "Hoot, the StudyFlow AI owl" })}</div>
              <div class="float f1" aria-hidden="true"><span class="f-ic pink">${icon("clock", 16)}</span><div><strong>Calculus II</strong><span>Due Thursday · 3h left</span></div></div>
              <div class="float f2" aria-hidden="true"><span class="f-ic">${icon("sparkle", 16)}</span><div><strong>Today’s plan</strong><span>3 sessions · 2.5h</span></div></div>
              <div class="float f3" aria-hidden="true"><span class="f-ic pink">${icon("flame", 16)}</span><div><strong>5-day streak</strong><span>Keep it going!</span></div></div>
            </div>
          </div>
        </section>

        <section class="l-section problem" aria-labelledby="problem-h">
          <div class="l-wrap">
            <p class="eyebrow">The student workload problem</p>
            <h2 id="problem-h">Five courses. Twelve deadlines. One brain.</h2>
            <p class="section-lead">College workloads don’t arrive neatly. Assignments pile up in the same week, estimates are a guess, and it’s hard to know what to start first, so the work gets pushed to the night before.</p>
            <div class="pain-grid">
              ${[["layers", "Overlapping deadlines", "Three assignments due the same week, each from a different professor who doesn’t know about the others."],
                 ["clock", "Last-minute cramming", "Without a plan, big tasks feel far away until they suddenly aren’t."],
                 ["target", "Unclear priorities", "Hard to tell whether the essay or the problem set should come first today."],
                 ["coffee", "Limited study time", "Classes, work and life leave only a few real hours a day to study."]]
                .map(([i, t, d]) => `<article class="pain"><span class="icon-tile">${icon(i, 20)}</span><h3>${t}</h3><p>${d}</p></article>`).join("")}
            </div>
          </div>
        </section>

        <section class="l-section planner-intro" id="planner" aria-labelledby="planner-h">
          <div class="l-wrap split">
            <div>
              <p class="eyebrow">The smart study planner</p>
              <h2 id="planner-h">A study plan that explains itself.</h2>
              <p class="section-lead">Tell StudyFlow when you can study and how long each assignment will take. The AI Study Planner prototype weighs deadlines, difficulty and effort, then spreads the work across your preferred days without going over your daily limit.</p>
              <ul class="check-list">
                <li>${icon("checkCircle", 20)} Urgent and difficult work is scheduled first</li>
                <li>${icon("checkCircle", 20)} Big assignments are split into focused sessions</li>
                <li>${icon("checkCircle", 20)} Overloaded days are flagged before they happen</li>
                <li>${icon("checkCircle", 20)} Every session says <em>why</em> it was scheduled there</li>
              </ul>
              <a class="btn btn-dark" href="${cta}">Build my study plan ${icon("arrowRight", 16)}</a>
            </div>
            <div class="plan-mock" aria-label="Example of a generated study plan">
              <div class="pm-head"><span class="badge badge-pink">${icon("sparkle", 12)} AI Study Planner Prototype</span><span class="muted small">Example</span></div>
              ${[["Mon", "Binary Search Tree", "Data Structures", "1.5h", false], ["Mon", "Integration Problem Set", "Calculus II", "1.5h", false], ["Tue", "Esterification Lab Report", "Organic Chemistry", "1.5h", true], ["Wed", "Cold War Essay", "World History", "2h", false]]
                .map(([d, t, s, h, over]) => `<div class="pm-row ${over ? "over" : ""}"><span class="pm-day">${d}</span><div><strong>${t}</strong><span>${s}</span></div><span class="pm-h">${h}</span></div>`).join("")}
              <div class="pm-why">${icon("info", 16)}<p><strong>Why Monday?</strong> Due Wednesday, hard difficulty, 5h left. Split into 3 sessions so it’s done a day early.</p></div>
            </div>
          </div>
        </section>

        <section class="l-section features" id="features" aria-labelledby="features-h">
          <div class="l-wrap">
            <p class="eyebrow">Features</p>
            <h2 id="features-h">Everything a busy student needs. Nothing they don’t.</h2>
            <div class="feature-grid">${FEATURES.map(([i, t, d]) => `<article class="feature"><span class="icon-tile">${icon(i, 20)}</span><h3>${t}</h3><p>${d}</p></article>`).join("")}</div>
          </div>
        </section>

        <section class="l-section how" id="how" aria-labelledby="how-h">
          <div class="l-wrap">
            <p class="eyebrow">How it works</p>
            <h2 id="how-h">From overwhelmed to on track in three steps.</h2>
            <div class="psb">
              <article class="psb-card"><span class="psb-tag">Problem</span><p>College students struggle to manage multiple assignments, overlapping deadlines and limited study time.</p></article>
              <article class="psb-card dark"><span class="psb-tag">Solution</span><p>StudyFlow AI organizes assignments, prioritizes academic tasks and generates personalized study schedules.</p></article>
              <article class="psb-card"><span class="psb-tag">Benefits</span><ul><li>Better time management</li><li>Reduced last-minute workload</li><li>Clear academic priorities</li><li>Improved study consistency</li><li>Better assignment tracking</li></ul></article>
            </div>
            <ol class="steps">
              <li><span class="step-n">1</span><h3>Add your assignments</h3><p>Title, subject, due date, difficulty and an estimate of the hours it needs.</p></li>
              <li><span class="step-n">2</span><h3>Generate your plan</h3><p>Set your daily study hours and preferred days. StudyFlow builds the schedule.</p></li>
              <li><span class="step-n">3</span><h3>Study, tick off, repeat</h3><p>Follow Today’s tasks, use Focus Mode and watch your streak grow.</p></li>
            </ol>
          </div>
        </section>

        <section class="l-section final-cta" aria-labelledby="cta-h">
          <div class="l-wrap">
            <div class="cta-card">
              <div class="cta-owl">${owlMarkup({ size: 150, bubble: false })}</div>
              <div><h2 id="cta-h">Your calmest semester starts today.</h2><p>Set up in two minutes. Or jump straight in with demo mode and sample assignments.</p></div>
              <div class="cta-actions"><a class="btn btn-primary btn-lg" href="${cta}">Get Started</a>${loggedIn ? "" : `<a class="btn btn-ghost on-dark btn-lg" href="#/login?demo=1">Try demo mode</a>`}</div>
            </div>
          </div>
        </section>
      </main>

      <footer class="l-footer">
        <div class="l-wrap footer-inner">
          <div class="f-brand">${logoMarkup(true)}<p>Plan Smarter. Study Better. Achieve More.</p></div>
          <nav class="f-cols" aria-label="Footer">
            <div><h4>Product</h4><a href="#features" data-scroll>Features</a><a href="#planner" data-scroll>AI Study Planner</a><a href="#how" data-scroll>How it works</a></div>
            <div><h4>Account</h4><a href="#/login">Log in</a><a href="#/signup">Sign up</a><a href="#/login?demo=1">Demo mode</a></div>
            <div><h4>Privacy</h4><p>Your data is stored locally in your browser. Passwords are saved only as salted hashes.</p></div>
          </nav>
        </div>
        <div class="l-wrap f-bottom"><span>© ${new Date().getFullYear()} StudyFlow AI</span><span>Built for students, with Hoot the owl.</span></div>
      </footer>
    </div>`;

    const owls = mountOwls(root);
    const hero = owls[0];
    hero.say("Hi! I’m Hoot. Let’s plan your week.", "info", 5000);
    const start = root.querySelector("#hero-start");
    start.addEventListener("mouseenter", () => hero.setState("success", { revertAfter: 1600 }));
    root.querySelector(".art-owl").addEventListener("click", () => { hero.setState("celebrate", { revertAfter: 2400 }); hero.say("Hoo-ray! Ready when you are.", "celebrate", 2600); });
    root.querySelectorAll("[data-scroll]").forEach((a) => (a.onclick = (e) => {
      e.preventDefault();
      document.querySelector(a.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    window.scrollTo(0, 0);
  },
};
