// For Bre: everything on this page is driven by where she is in the scroll.
// No libraries, no trackers, no requests to anyone.
(() => {
  "use strict";

  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) root.classList.add("still");

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (p, a, b) => (b <= a ? (p >= b ? 1 : 0) : clamp((p - a) / (b - a)));
  const ease = (t) => t * t * (3 - 2 * t);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---- Scene progress -------------------------------------------------------
  // Each [data-scene] gets --p from 0 (its top reaches the top of the screen)
  // to 1 (its bottom reaches the bottom of the screen).
  const scenes = $$("[data-scene]");
  const handlers = {};

  function sceneProgress(el) {
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    if (span <= 0) return clamp((innerHeight - r.top) / (innerHeight + r.height));
    return clamp(-r.top / span);
  }

  // Elements with data-in="a b" fade in between a and b; data-out="c d" fades them out.
  function layers(scene, p) {
    for (const el of scene._layers) {
      const [a, b] = (el.dataset.in || "-1 -1").split(" ").map(Number);
      const [c, d] = (el.dataset.out || "2 2").split(" ").map(Number);
      const inn = ease(ramp(p, a, b));
      const out = ease(ramp(p, c, d));
      const o = inn * (1 - out);
      el.style.opacity = o.toFixed(3);
      if (!still) el.style.transform = `translateY(${((1 - inn) * 28 - out * 28).toFixed(1)}px)`;
      el.style.visibility = o < 0.01 ? "hidden" : "visible";
    }
  }
  scenes.forEach((s) => (s._layers = $$("[data-in], [data-out]", s)));

  // ---- 2. Words light up one by one ----------------------------------------
  const wordBox = $("[data-words]");
  if (wordBox) {
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else {
              const span = document.createElement("span");
              span.className = "w";
              span.textContent = part;
              frag.appendChild(span);
            }
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) wrap(child);
      });
    };
    wrap(wordBox);
    const words = $$(".w", wordBox);
    handlers.words = (scene, p) => {
      const n = words.length;
      words.forEach((w, i) => {
        const t = (i / n) * 0.82 + 0.04;
        w.style.opacity = (0.14 + 0.86 * ramp(p, t, t + 0.06)).toFixed(3);
      });
    };
  }

  // ---- 3. The Mac window tilts up into place ------------------------------
  handlers.meet = (scene, p) => {
    scene.style.setProperty("--e", ease(ramp(p, 0, 0.55)).toFixed(4));
  };

  // ---- 5. Pillars scroll sideways ------------------------------------------
  const pillarScene = $(".pillars");
  const track = $(".track");
  function sizePillars() {
    if (!pillarScene || !track || still) return;
    const extra = Math.max(0, track.scrollWidth - innerWidth);
    pillarScene.style.height = `${extra + innerHeight}px`;
    pillarScene._extra = extra;
  }
  handlers.pillars = (scene, p) => {
    if (still) return;
    track.style.transform = `translate3d(${(-p * (scene._extra || 0)).toFixed(1)}px,0,0)`;
  };

  // ---- 6. Questions type themselves ----------------------------------------
  const questions = [
    { n: 1, section: "The Vision", photo: 0,
      text: "Describe the woman you want to become by December&nbsp;31, <em>2027.</em>",
      help: "How does she live, think, work and carry herself?",
      answer: "I want to become a woman who keeps every promise she makes to herself. Calm, booked, rested, and completely unbothered." },
    { n: 4, section: "The Expiration List", photo: 1,
      text: "What are you leaving behind in <em>2026?</em>",
      help: "Habits, excuses, behaviors, beliefs or situations.",
      answer: "In 2026 I'm leaving behind\nwaiting until I feel ready\nsaying yes when I mean no\nmy phone in bed" },
    { n: 13, section: "Body", photo: 2,
      text: "What do you want your body to feel like, and be able to do, by <em>December?</em>",
      help: "Strength, energy, a race, a feeling. Numbers help, and so does joy.",
      answer: "Strong and rested. Reformer three times a week, a 10K in the fall, and sleep by 10:30 like it's my job." },
    { n: 19, section: "An Ordinary Tuesday", photo: 3,
      text: "Walk through an ordinary Tuesday in December <em>2027.</em>",
      help: "Hour by hour, from waking to sleep. Ordinary days build the year.",
      answer: "5:30 Wake, pray and journal\n6:15 Pilates\n8:00 Deep work, phone in a drawer\n12:30 Lunch with someone I love" },
  ];
  const q = {
    section: $("#q-section"), num: $("#q-num"), rule: $("#q-rule"), text: $("#q-text"),
    help: $("#q-help"), typed: $("#q-typed"), photos: $$(".q-photo img"), current: -1,
  };
  handlers.questions = (scene, p) => {
    const seg = clamp(p * questions.length, 0, questions.length - 0.0001);
    const i = Math.floor(seg);
    const local = seg - i;
    const item = questions[i];
    if (i !== q.current) {
      q.current = i;
      q.section.textContent = item.section;
      q.num.textContent = item.n;
      q.rule.style.width = `${(item.n / 20) * 100}%`;
      q.text.innerHTML = item.text;
      q.help.textContent = item.help;
      q.photos.forEach((img, k) => img.classList.toggle("on", k === item.photo));
    }
    const shown = Math.round(ease(ramp(local, 0.08, 0.72)) * item.answer.length);
    q.typed.textContent = item.answer.slice(0, shown);
  };

  // ---- 7. The whole section changes theme ----------------------------------
  const themes = [
    { name: "Paper &amp; Burgundy", face: "", bg: "#F7F2EA", surface: "#EFE6D8", ink: "#17120F", ink2: "#5A4F47", accent: "#4A0E18", line: "#DCD0BE" },
    { name: "Champagne &amp; Cognac", face: "Georgia, 'Times New Roman', serif", bg: "#F3EBDD", surface: "#E8DAC2", ink: "#1C140E", ink2: "#5C4A3A", accent: "#7A4519", line: "#D6C3A3" },
    { name: "After Hours", face: "'Avenir Next', 'Helvetica Neue', Arial, sans-serif", bg: "#14100D", surface: "#1E1712", ink: "#F7F2EA", ink2: "#CBB8A6", accent: "#D9BE93", line: "#3A2E24" },
    { name: "Blush &amp; Gold", face: "", bg: "#F8E9E4", surface: "#F2DCD4", ink: "#2A1418", ink2: "#6B474D", accent: "#97374F", line: "#E4C3BA" },
  ];
  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(",")})`;
  };
  const stage = $(".theme-stage");
  const mock = $(".mock");
  const themeName = $("#theme-name");
  const mockItems = $$(".mock-list li");
  const mockRule = $("#mock-rule");
  let themeShown = -1;
  handlers.themes = (scene, p) => {
    const pos = clamp(p * 1.08 - 0.02, 0, 1) * (themes.length - 1);
    const i = Math.min(themes.length - 2, Math.floor(pos));
    const t = ease(ramp(pos - i, 0.3, 0.7));
    const A = themes[i], B = themes[i + 1];
    for (const key of ["bg", "surface", "ink", "ink2", "accent", "line"]) {
      stage.style.setProperty(`--t-${key}`, mix(A[key], B[key], t));
    }
    const which = t > 0.5 ? i + 1 : i;
    if (which !== themeShown) {
      themeShown = which;
      themeName.innerHTML = themes[which].name;
      stage.style.setProperty("--mock-face", themes[which].face || "var(--display)");
      mock.classList.toggle("cute", which === themes.length - 1);
    }
    const done = Math.floor(clamp(p * 1.15) * (mockItems.length + 0.999));
    mockItems.forEach((li, k) => li.classList.toggle("done", k < done));
    mockRule.style.width = `${(Math.min(done, mockItems.length) / mockItems.length) * 100}%`;
  };

  // ---- 10. The last photograph settles -------------------------------------
  handlers.finale = () => {};

  // ---- Frame loop -----------------------------------------------------------
  const bar = $(".progress span");
  let queued = false;
  function frame() {
    queued = false;
    for (const s of scenes) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) continue;
      const p = sceneProgress(s);
      s.style.setProperty("--p", p.toFixed(4));
      if (s._layers.length) layers(s, p);
      const h = handlers[s.dataset.scene];
      if (h) h(s, p);
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? (scrollY / max).toFixed(4) : 0})`;
  }
  const request = () => {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { sizePillars(); request(); });
  addEventListener("load", () => { sizePillars(); request(); });
  sizePillars();
  // Run every scene once so nothing starts half-drawn.
  scenes.forEach((s) => {
    const p = sceneProgress(s);
    s.style.setProperty("--p", p.toFixed(4));
    if (s._layers.length) layers(s, p);
    const h = handlers[s.dataset.scene];
    if (h) h(s, p);
  });
  frame();

  // ---- 4. The tour: the screen follows the step you're reading ------------
  const shots = $$(".screens img");
  const tourCount = $("#tour-n");
  const tourRule = $(".tour-count");
  const steps = $$(".step");
  const stepWatch = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const k = Number(e.target.dataset.step);
      steps.forEach((s, j) => s.classList.toggle("on", j === k));
      shots.forEach((img, j) => img.classList.toggle("on", j === k));
      tourCount.textContent = String(k + 1).padStart(2, "0");
      tourRule.style.setProperty("--tp", k + 1);
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach((s) => stepWatch.observe(s));

  // ---- Gentle reveals -------------------------------------------------------
  const revealWatch = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealWatch.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  $$(".reveal").forEach((el) => revealWatch.observe(el));

  // ---- Hide "skip ahead" once she's there ---------------------------------
  const skip = $(".chrome a");
  const begin = $("#begin");
  new IntersectionObserver((entries) => {
    entries.forEach((e) => skip.classList.toggle("away", e.isIntersecting || e.boundingClientRect.top < 0));
  }).observe(begin);
  skip.addEventListener("click", (ev) => {
    ev.preventDefault();
    begin.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    begin.focus({ preventScroll: true });
  });

  // ---- Copying ---------------------------------------------------------------
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }
  const status = $("#status");
  const promptText = $("#prompt-text").textContent.trim();
  $("#copy-prompt").addEventListener("click", async () => {
    const ok = await copy(promptText);
    status.textContent = ok
      ? "Copied. Now paste it into Claude or ChatGPT. I'll wait."
      : "Your browser blocked copying. Open “Read the prompt first” below and copy it from there.";
    if (!ok) $(".peek").open = true;
  });
  const cmd = $("#install-cmd").textContent.trim();
  $("#copy-cmd").addEventListener("click", async (ev) => {
    const ok = await copy(cmd);
    ev.currentTarget.textContent = ok ? "Copied" : "Select it and copy";
  });

  // On a phone, YearOS still lives on her Mac: offer to send the page over.
  const phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
  if (phone) $(".phone-note").classList.add("show");
  $("#send-to-mac").addEventListener("click", async () => {
    const data = { title: "For Bre", text: "Open this on my Mac.", url: location.href };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch { /* she closed the sheet */ }
    }
    const ok = await copy(location.href);
    $("#send-to-mac").textContent = ok ? "Link copied" : location.href;
  });
})();
