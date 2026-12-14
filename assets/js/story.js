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

    // ---------- Scenes ----------
    // Each scene declares:
    //   rests — scroll positions (0 → 1 through the scene) where it is meant to be seen at rest.
    //           The pacing below always settles on one of these, never between them.
    //   beats — its lines of text, each visible over a window of progress. Text switches at
    //           those points with a short timed fade; it is never left half-faded by scrolling.
    // Everything else (camera moves, the doors, the light) follows the scroll exactly.
    const restPoints = []; // { el, p } pairs, turned into pixels by measureRests()
    const scene = (sel, { rests = [0], beats = [] }, build) => {
      const el = document.querySelector(sel);
      if (!el) return;
      for (const p of rests) restPoints.push({ el, p });
      const beatEls = beats.map(([s, from, to]) => ({ node: el.querySelector(s), from, to, shown: null }));
      const showBeats = (p, instant) => {
        for (const b of beatEls) {
          const want = p >= b.from && p < b.to;
          if (want === b.shown || !b.node) continue;
          b.shown = want;
          gsap.killTweensOf(b.node);
          if (instant) gsap.set(b.node, { autoAlpha: want ? 1 : 0, y: 0 });
          else if (want) gsap.fromTo(b.node, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.75, delay: 0.12, ease: "power3.out" });
          else gsap.to(b.node, { autoAlpha: 0, y: -18, duration: 0.35, ease: "power2.in" });
        }
      };
      showBeats(0, true);
      // The top bar takes this scene's colours once it fills most of the screen, so it is
      // always right when a scene comes to rest on its first frame.
      ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 45%", onToggle: (st) => st.isActive && theme(el.dataset.fg) });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6,
          onUpdate: (st) => {
            const p = st.progress;
            showBeats(p, false);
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

    // 1. Prologue: zoom into King's Road on the 1891 map.
    scene(".s-map", { rests: [0, 0.38, 0.72], beats: [[".title", 0, 0.18], [".b1", 0.2, 0.54], [".b2", 0.56, 0.86]] }, (tl, q) => {
      tl.fromTo(q(".map img"), { scale: 1.04 }, { scale: 2.5, duration: 0.92, ease: "power1.inOut" }, 0)
        .to(q(".veil"), { opacity: 0.55, duration: 0.4 }, 0.05)
        .to(q(".whiteout"), { opacity: 1, duration: 0.1 }, 0.9);
    });

    // 2. Midday: the green paintwork parts down the middle, taking the wordmark with it.
    scene(".s-doors", { rests: [0, 0.8], beats: [[".b1", 0, 0.15], [".b2", 0.17, 0.56], [".b3", 0.6, 1.01]] }, (tl, q) => {
      tl.to(q(".half.l"), { xPercent: -100, duration: 0.44, ease: "power3.inOut" }, 0.18)
        .to(q(".half.r"), { xPercent: 100, duration: 0.44, ease: "power3.inOut" }, 0.18)
        .fromTo(q(".room"), { scale: 1.18 }, { scale: 1.02, duration: 0.5, ease: "power2.out" }, 0.18)
        .to(q(".room"), { scale: 1.1, duration: 0.4 }, 0.6);
    });

    // 3. Lunch: the dining room opens out from a small frame to the whole screen.
    scene(".s-lunch", { rests: [0, 0.5, 0.84], beats: [[".b1", 0, 0.6], [".b2", 0.62, 1.01]] }, (tl, q) => {
      tl.fromTo(q(".aperture"), { clipPath: matchMedia("(max-width: 860px)").matches ? "inset(18% 14% 46% 14% round 4px)" : "inset(20% 8% 20% 52% round 4px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.42, ease: "power2.inOut" }, 0.04)
        .fromTo(q(".aperture img"), { scale: 1.35 }, { scale: 1.04, duration: 0.96, ease: "power1.out" }, 0.04)
        .fromTo(q(".scrim-left"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.26);
    });

    // 4. Half five: start close on the taps, then drift across the bar to the wine.
    scene(".s-drink", { rests: [0, 0.9], beats: [[".b1", 0, 0.44], [".b2", 0.5, 1.01]] }, (tl, q, qa) => {
      tl.fromTo(q(".pan"), { xPercent: -14, scale: 1.22 }, { xPercent: -8, scale: 1.12, duration: 0.42, ease: "power1.inOut" }, 0)
        .to(q(".pan"), { xPercent: 12, scale: 1.04, duration: 0.5, ease: "power2.inOut" }, 0.44);
      for (const b of qa("[data-count]")) {
        const n = { v: 0 }, end = Number(b.dataset.count);
        tl.to(n, { v: end, duration: 0.2, ease: "power1.out", onUpdate: () => { b.textContent = Math.round(n.v); } }, 0.6);
      }
    });

    // 5. Six o'clock: the same dining room, sunset turning to dusk; the cuts arrive one by one.
    scene(".s-dinner", { rests: [0, 0.86], beats: [[".b1", 0, 0.16], [".b2", 0.2, 1.01]] }, (tl, q, qa) => {
      tl.fromTo(q(".frame img"), { scale: 1.04 }, { scale: 1.16, duration: 1 }, 0)
        .to(q(".sunset"), { opacity: 0.25, duration: 0.7 }, 0.15)
        .to(q(".dusk"), { opacity: 1, duration: 0.7 }, 0.2);
      qa(".cuts li").forEach((li, i) => {
        tl.fromTo(li, { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: 0.07, ease: "power2.out" }, 0.3 + i * 0.13);
      });
    });

    // 6. Nine o'clock: the same bar, darker, and the lamps come on one by one.
    scene(".s-night", { rests: [0, 0.78], beats: [[".b1", 0, 0.4], [".b2", 0.46, 1.01]] }, (tl, q, qa) => {
      tl.fromTo(q(".dark"), { opacity: 0.86 }, { opacity: 0.5, duration: 0.6 }, 0.1)
        .fromTo(q(".room"), { scale: 1.06 }, { scale: 1.12, duration: 1 }, 0)
        .to(q(".warm"), { opacity: 1, duration: 0.4 }, 0.3);
      qa(".lamp").forEach((l, i) => {
        tl.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "steps(4)" }, 0.12 + i * 0.07);
      });
    });

    // 7. Sunday: the kitchen in soft focus; the roast is set down a line at a time.
    scene(".s-sunday", { rests: [0, 0.6, 0.9], beats: [[".b1", 0, 0.7], [".b2", 0.76, 1.01]] }, (tl, q, qa) => {
      tl.fromTo(q(".still img"), { scale: 1.18 }, { scale: 1.02, duration: 1 }, 0);
      qa(".parts li").forEach((li, i) => {
        tl.fromTo(li, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: "power2.out" }, 0.12 + i * 0.1);
      });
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

    // ---------- Pacing ----------
    // Not a scroll hijack: wheel, trackpad, touch and keys all scroll normally, with their
    // own momentum. When the scroll comes to rest, it settles on the next rest point in the
    // direction of travel. A nudge past COMMIT (a fraction of the screen) carries on to the
    // next beat; anything smaller springs back, so a stray twitch never moves the story.
    // Below the last rest (the "Last orders" section and beyond) scrolling is entirely free.
    if (lenis && restPoints.length) {
      const COMMIT = 0.08;   // of the viewport height
      const IDLE = 140;      // ms without input before settling
      let rests = [], freeFrom = Infinity, dir = 1, timer = 0, snapping = false, touching = false;
      const closeEl = document.querySelector(".s-close");
      const measureRests = () => {
        const vh = window.innerHeight;
        rests = restPoints.map(({ el, p }) => Math.round(el.offsetTop + p * (el.offsetHeight - vh)));
        if (closeEl) rests.push(closeEl.offsetTop);
        rests = [...new Set(rests)].sort((x, y) => x - y);
        freeFrom = rests[rests.length - 1] + 2;
      };
      ScrollTrigger.addEventListener("refresh", measureRests);
      measureRests();

      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const glideTo = (target) => {
        const from = lenis.scroll, dist = Math.abs(target - from);
        if (dist < 2) return;
        snapping = true;
        const duration = Math.min(1.6, Math.max(0.7, (dist / window.innerHeight) * 0.75));
        lenis.scrollTo(target, { duration, easing: ease, onComplete: () => { snapping = false; } });
      };
      const settle = () => {
        if (touching) return;
        const y = typeof lenis.targetScroll === "number" ? lenis.targetScroll : lenis.scroll;
        if (y >= freeFrom) return;
        const commit = window.innerHeight * COMMIT;
        let prev = rests[0], next = rests[rests.length - 1];
        for (const r of rests) { if (r <= y) prev = r; if (r > y) { next = r; break; } }
        if (Math.abs(y - prev) < 2) return glideTo(prev);
        const target = dir > 0 ? (y - prev > commit ? next : prev) : (next - y > commit ? prev : next);
        glideTo(target);
      };
      const later = () => { clearTimeout(timer); timer = setTimeout(settle, IDLE); };

      // Wheel and trackpad: Lenis knows where the scroll is heading, so settle from there as
      // soon as input pauses. Touch: iOS/Android momentum is native, so wait for it to end.
      let input = "wheel", lastY = window.scrollY;
      window.addEventListener("wheel", (e) => {
        input = "wheel"; snapping = false;
        if (e.deltaY) dir = Math.sign(e.deltaY);
        later();
      }, { passive: true });
      window.addEventListener("touchstart", () => {
        input = "touch"; touching = true; clearTimeout(timer);
        if (snapping) { snapping = false; lenis.scrollTo(window.scrollY, { immediate: true, force: true }); }
      }, { passive: true });
      window.addEventListener("touchend", () => { touching = false; later(); }, { passive: true });
      window.addEventListener("scroll", () => {
        const y = window.scrollY;
        if (!snapping && input === "touch" && y !== lastY) dir = Math.sign(y - lastY);
        lastY = y;
        if (input === "touch" && !touching && !snapping) later();
      }, { passive: true });

      // Keys step one beat at a time while in the story; normal scrolling below it.
      window.addEventListener("keydown", (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName))) return;
        const y = lenis.scroll;
        const down = ["PageDown", "ArrowDown"].includes(e.key) || (e.key === " " && !e.shiftKey);
        const up = ["PageUp", "ArrowUp"].includes(e.key) || (e.key === " " && e.shiftKey);
        if (!down && !up) return;
        if (down && y >= freeFrom - 2) return;
        if (up && y > freeFrom + window.innerHeight * 0.5) return;
        e.preventDefault();
        input = "key"; dir = down ? 1 : -1;
        const target = down ? rests.find((r) => r > y + 4) : [...rests].reverse().find((r) => r < y - 4);
        if (target !== undefined) glideTo(target);
      });
      window.__rests = () => rests;
    }
    window.addEventListener("load", () => ScrollTrigger.refresh());
  }
}
