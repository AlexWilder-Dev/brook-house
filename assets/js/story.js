// Brook House — "An evening at Brook House".
// Each pinned scene holds still while a scroll-linked timeline plays, and the clock in
// the top bar keeps the story's time. Everything readable is in the HTML; this only
// animates it. Without GSAP, or with reduced motion, the page shows finished scenes.
{
  const root = document.documentElement;
  const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const RESY = { venueId: 7536, apiKey: "iFT04ApuYe5MiHpkdhGqzH8Wm9s1qrdF" };

  // ---------- Practical things that work with or without motion ----------
  const london = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return {
      iso: `${get("year")}-${get("month")}-${get("day")}`,
      weekday: get("weekday").toLowerCase().slice(0, 3),
      minutes: Number(get("hour")) * 60 + Number(get("minute")),
    };
  };
  const now = london();
  const say = (hm) => {
    const [h, m] = hm.split(":").map(Number);
    if (h % 24 === 0 && m === 0) return "midnight";
    const h12 = h % 12 || 12, ap = h % 24 >= 12 ? "pm" : "am";
    return m ? `${h12}:${String(m).padStart(2, "0")}${ap}` : `${h12}${ap}`;
  };
  const mins = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };

  for (const row of document.querySelectorAll(`tr[data-day="${now.weekday}"]`)) {
    row.classList.add("today");
    row.setAttribute("aria-current", "date");
  }

  const status = document.querySelector("[data-status]");
  if (status) {
    const row = (d) => document.querySelector(`tr[data-day="${d}"][data-open]`);
    const closed = [...document.querySelectorAll("[data-closed-from]")]
      .some((el) => now.iso >= el.dataset.closedFrom && now.iso <= el.dataset.closedUntil);
    const today = row(now.weekday);
    let text = null, open = false;
    if (closed) text = "Closed today for Christmas.";
    else if (today) {
      const o = today.dataset.open, c = today.dataset.close;
      if (now.minutes < mins(o)) text = `Opens today at ${say(o)}.`;
      else if (now.minutes < mins(c)) { text = `Open now, until ${say(c)}.`; open = true; }
      else {
        const next = row(DAYS[(DAYS.indexOf(now.weekday) + 1) % 7]);
        text = next ? `Closed now. Opens tomorrow at ${say(next.dataset.open)}.` : "Closed now.";
      }
    }
    if (text) { status.querySelector("[data-status-text]").textContent = text; status.classList.toggle("open", open); }
  }
  for (const el of document.querySelectorAll("[data-until]")) if (now.iso > el.dataset.until) el.remove();
  for (const el of document.querySelectorAll("[data-year]")) el.textContent = now.iso.slice(0, 4);

  // Booking: load Resy only when someone asks to book; if it can't load, follow the link.
  let resyLoading = null;
  const loadResy = () => {
    if (window.resyWidget) return Promise.resolve(window.resyWidget);
    if (!resyLoading) {
      resyLoading = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://widgets.resy.com/embed.js";
        s.async = true;
        const timer = setTimeout(() => reject(new Error("timeout")), 8000);
        s.onload = () => { clearTimeout(timer); window.resyWidget ? resolve(window.resyWidget) : reject(new Error("no widget")); };
        s.onerror = () => { clearTimeout(timer); reject(new Error("load failed")); };
        document.head.appendChild(s);
      }).catch((err) => { resyLoading = null; throw err; });
    }
    return resyLoading;
  };
  for (const btn of document.querySelectorAll("a[data-resy]")) {
    btn.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      btn.setAttribute("aria-busy", "true");
      loadResy()
        .then((w) => w.openModal({ ...RESY }))
        .catch(() => { window.location.href = btn.dataset.fallback || btn.href; })
        .finally(() => btn.removeAttribute("aria-busy"));
    });
  }

  // ---------- The story ----------
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { gsap, ScrollTrigger, Lenis } = window;
  if (reduce || !gsap || !ScrollTrigger) {
    root.classList.remove("motion");
  } else {
    root.classList.add("motion");
    gsap.registerPlugin(ScrollTrigger);

    // Smooth scrolling, driven by GSAP's ticker so scroll and animation share one clock.
    let lenis = null;
    if (Lenis) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    // In-page links glide instead of jumping.
    for (const a of document.querySelectorAll('a[href*="#"]:not([data-resy])')) {
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) continue;
      a.addEventListener("click", (e) => {
        const target = document.querySelector(url.hash);
        if (!target || !lenis) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -80, duration: 2.2 });
      });
    }

    // The clock: digital time, analogue hands and the chapter name.
    const clockText = document.querySelector("[data-clock]");
    const chapterText = document.querySelector("[data-chapter]");
    const hHand = document.querySelector(".clock .h"), mHand = document.querySelector(".clock .m");
    const setClock = (label, chapter, minutes) => {
      if (clockText && clockText.textContent !== label) clockText.textContent = label;
      if (chapterText && chapterText.textContent !== chapter) chapterText.textContent = chapter;
      if (hHand) hHand.setAttribute("transform", `rotate(${((minutes / 60) % 12) * 30} 15 15)`);
      if (mHand) mHand.setAttribute("transform", `rotate(${(minutes % 60) * 6} 15 15)`);
    };
    const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

    // The top bar's colour follows the scene underneath it.
    // The top bar gets a solid backing only over sections that scroll underneath it.
    const theme = (fg, bg = "rgba(0, 0, 0, 0)") => gsap.to(root, { "--fg": fg, "--top-bg": bg, duration: 0.6, overwrite: "auto" });

    const scene = (sel, build) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el, start: "top top", end: "bottom bottom", scrub: 0.7,
          onToggle: (st) => st.isActive && theme(el.dataset.fg),
          onUpdate: (st) => {
            const p = st.progress;
            if (el.dataset.label) setClock(el.dataset.label, el.dataset.chapter, el.dataset.label === "1891" ? 0 : 720);
            else {
              const t = Number(el.dataset.t0) + (Number(el.dataset.t1) - Number(el.dataset.t0)) * p;
              setClock(hhmm(t), el.dataset.chapter, t);
            }
          },
        },
      });
      build(tl, (s) => el.querySelector(s), (s) => el.querySelectorAll(s));
      tl.to({}, { duration: 0.0001 }, 1); // every timeline spans 0 → 1
      return tl;
    };
    const fadeIn = (tl, t, at, d = 0.07) => tl.fromTo(t, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: d, ease: "power2.out" }, at);
    const fadeOut = (tl, t, at, d = 0.06) => tl.to(t, { autoAlpha: 0, y: -30, duration: d, ease: "power2.in" }, at);

    // 1. Prologue: zoom into King's Road on the 1891 map.
    scene(".s-map", (tl, q) => {
      gsap.set([q(".b1"), q(".b2")], { autoAlpha: 0 });
      tl.fromTo(q(".map img"), { scale: 1.04 }, { scale: 2.5, duration: 0.92, ease: "power1.inOut" }, 0)
        .to(q(".veil"), { opacity: 0.55, duration: 0.4 }, 0.05)
        .to(q(".title"), { autoAlpha: 0, y: -50, duration: 0.14, ease: "power2.in" }, 0.08);
      fadeIn(tl, q(".b1"), 0.26); fadeOut(tl, q(".b1"), 0.48);
      fadeIn(tl, q(".b2"), 0.56); fadeOut(tl, q(".b2"), 0.82);
      tl.to(q(".whiteout"), { opacity: 1, duration: 0.1 }, 0.9);
    });

    // 2. Midday: the doors swing open onto the bar.
    scene(".s-doors", (tl, q) => {
      gsap.set([q(".b2"), q(".b3")], { autoAlpha: 0 });
      fadeOut(tl, q(".b1"), 0.14);
      tl.to(q(".door.l"), { rotationY: -108, duration: 0.42, ease: "power2.inOut" }, 0.18)
        .to(q(".door.r"), { rotationY: 108, duration: 0.42, ease: "power2.inOut" }, 0.18)
        .to(q(".doors"), { autoAlpha: 0, duration: 0.04 }, 0.58)
        .fromTo(q(".room"), { scale: 1 }, { scale: 1.14, duration: 0.8 }, 0.2);
      fadeIn(tl, q(".b2"), 0.22); fadeOut(tl, q(".b2"), 0.5);
      fadeIn(tl, q(".b3"), 0.64, 0.08);
    });

    // 3. Lunch: the kitchen ticket prints, then the rosettes are stamped on it.
    scene(".s-lunch", (tl, q) => {
      gsap.set(q(".b2"), { autoAlpha: 0 });
      tl.fromTo(q(".ticket"), { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% -20px 0%)", duration: 0.56 }, 0.04)
        .fromTo(q(".ticket"), { y: -40 }, { y: 0, duration: 0.56 }, 0.04)
        .fromTo(q(".stamp"), { autoAlpha: 0, scale: 2.4, rotation: -28 }, { autoAlpha: 1, scale: 1, rotation: -9, duration: 0.08, ease: "back.out(1.6)" }, 0.62);
      fadeOut(tl, q(".b1"), 0.6);
      fadeIn(tl, q(".b2"), 0.68);
    });

    // 4. Half five: the tap pours a pint, then a glass of wine; the wine list counts up.
    scene(".s-drink", (tl, q, qa) => {
      const level = q(".level"), stream = q(".stream");
      gsap.set(level, { attr: { y: 400, height: 0 } });
      gsap.set(q(".wlevel"), { attr: { y: 262, height: 0 } });
      gsap.set(q(".wine"), { autoAlpha: 0, x: 60 });
      gsap.set(q(".b2"), { autoAlpha: 0 });
      gsap.set(q(".handle"), { svgOrigin: "100 6", rotation: 0 });
      const syncStream = () => {
        const y = Number(level.getAttribute("y"));
        stream.setAttribute("height", Math.max(0, y - 62));
      };
      tl.to(q(".handle"), { rotation: -30, duration: 0.05, ease: "power2.out" }, 0.02)
        .fromTo(stream, { opacity: 0 }, { opacity: 0.9, duration: 0.02 }, 0.05)
        .to(level, { attr: { y: 96, height: 304 }, duration: 0.36, ease: "power1.inOut", onUpdate: syncStream }, 0.06)
        .to(stream, { opacity: 0, duration: 0.03 }, 0.4)
        .to(q(".handle"), { rotation: 0, duration: 0.05 }, 0.4);
      fadeOut(tl, q(".b1"), 0.44);
      tl.to(q(".pint"), { autoAlpha: 0, x: -70, duration: 0.08, ease: "power2.in" }, 0.46)
        .to(q(".wine"), { autoAlpha: 1, x: 0, duration: 0.08, ease: "power2.out" }, 0.5)
        .to(q(".wlevel"), { attr: { y: 180, height: 82 }, duration: 0.22, ease: "power1.out" }, 0.56);
      fadeIn(tl, q(".b2"), 0.5);
      for (const b of qa("[data-count]")) {
        const n = { v: 0 }, end = Number(b.dataset.count);
        tl.to(n, { v: end, duration: 0.2, ease: "power1.out", onUpdate: () => { b.textContent = Math.round(n.v); } }, 0.62);
      }
    });

    // 5. Six o'clock: sunset turns to dusk while the scale weighs each steak.
    scene(".s-dinner", (tl, q) => {
      const cuts = [
        { w: 220, cut: "Bavette", gr: "220g", pr: "25" },
        { w: 300, cut: "Rump", gr: "300g", pr: "33" },
        { w: 500, cut: "Ribeye", gr: "500g", pr: "70" },
        { w: 1000, cut: "Côte de boeuf", gr: "1kg", pr: "110" },
      ];
      const cutEl = q("[data-cut]"), grEl = q("[data-gr]"), prEl = q("[data-pr]");
      const needle = q(".needle");
      const angle = (w) => -135 + (270 * w) / 1000;
      gsap.set(needle, { svgOrigin: "200 232", rotation: -135 });
      gsap.set(q(".b2"), { autoAlpha: 0 });
      let shown = -1;
      const readout = () => {
        const r = Number(gsap.getProperty(needle, "rotation"));
        const w = ((r + 135) / 270) * 1000;
        let i = -1;
        cuts.forEach((c, k) => { if (w >= c.w - 12) i = k; });
        if (i !== shown && i >= 0) {
          shown = i;
          cutEl.textContent = cuts[i].cut; grEl.textContent = cuts[i].gr; prEl.textContent = cuts[i].pr;
          gsap.fromTo([cutEl, grEl, prEl], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, overwrite: true });
        }
      };
      tl.to(q(".dusk"), { opacity: 1, duration: 1 }, 0);
      fadeOut(tl, q(".b1"), 0.14);
      fadeIn(tl, q(".b2"), 0.2);
      const stops = [[0.22, 0.32], [0.42, 0.5], [0.6, 0.68], [0.78, 0.9]];
      cuts.forEach((c, k) => {
        tl.to(needle, { rotation: angle(c.w), duration: stops[k][1] - stops[k][0], ease: "elastic.out(1, 0.55)", onUpdate: readout }, stops[k][0]);
      });
    });

    // 6. Nine o'clock: the same room, darker, and the lamps come on one by one.
    scene(".s-night", (tl, q, qa) => {
      gsap.set(q(".b2"), { autoAlpha: 0 });
      tl.fromTo(q(".dark"), { opacity: 0.86 }, { opacity: 0.5, duration: 0.6 }, 0.1)
        .fromTo(q(".room"), { scale: 1.06 }, { scale: 1.12, duration: 1 }, 0)
        .to(q(".warm"), { opacity: 1, duration: 0.4 }, 0.3);
      qa(".lamp").forEach((l, i) => {
        tl.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "steps(4)" }, 0.12 + i * 0.07);
      });
      fadeOut(tl, q(".b1"), 0.4);
      fadeIn(tl, q(".b2"), 0.48);
    });

    // 7. Sunday: the plate fills, piece by piece, each one labelled.
    scene(".s-sunday", (tl, q) => {
      gsap.set(q(".b2"), { autoAlpha: 0 });
      const drop = (items, labels, at) => {
        tl.fromTo(q(items), { autoAlpha: 0, scale: 1.3, y: -40, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.07, ease: "back.out(1.4)" }, at)
          .fromTo(labels.map((l) => q(l)), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, at + 0.04);
      };
      tl.fromTo([q(".pl-plate"), q(".pl-shadow")], { autoAlpha: 0, scale: 0.85, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.08, ease: "power2.out" }, 0.02);
      drop(".it-jus", [], 0.12);
      drop(".it-beef", [".l-beef", ".l-jus"], 0.16);
      drop(".it-pot", [".l-pot"], 0.28);
      drop(".it-car", [".l-car"], 0.4);
      drop(".it-greens", [".l-greens"], 0.52);
      drop(".it-york", [".l-york"], 0.64);
      fadeOut(tl, q(".b1"), 0.76);
      fadeIn(tl, q(".b2"), 0.82);
    });

    // 8. Last orders: the clock runs on to closing; the close section rises in.
    const close = document.querySelector(".s-close");
    if (close) {
      ScrollTrigger.create({
        trigger: close, start: "top 70%", end: "bottom bottom",
        onToggle: (st) => st.isActive && theme("#f3ecdd", "rgba(17, 25, 21, 0.94)"),
        onEnterBack: () => theme("#f3ecdd", "rgba(17, 25, 21, 0.94)"),
        onUpdate: (st) => { const t = 1365 + 15 * st.progress; setClock(hhmm(t), "Last orders", t); },
      });
      gsap.from(close.querySelectorAll(".wrap > .say, .wrap > .actions, .wrap > .status"), {
        autoAlpha: 0, y: 50, duration: 1.1, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: close, start: "top 65%" },
      });
      const page = document.querySelector(".page");
      if (page) ScrollTrigger.create({ trigger: page, start: "top top", end: "bottom 70%", onToggle: (st) => st.isActive && theme("#1b211d", "rgba(242, 236, 224, 0.95)") });
    }
    window.addEventListener("load", () => ScrollTrigger.refresh());
  }
}
