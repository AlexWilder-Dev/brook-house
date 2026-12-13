// Brook House — small progressive enhancements. The site works without this file.
{
  // Resy booking widget: the same venue and public widget key the old site embedded.
  const RESY = { venueId: 7536, apiKey: "iFT04ApuYe5MiHpkdhGqzH8Wm9s1qrdF" };
  const RESY_SRC = "https://widgets.resy.com/embed.js";
  const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  // The date, weekday and time in London, whatever the visitor's own time zone.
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

  // 1. Mark today's row in every opening-hours table (<tr data-day="mon">).
  for (const row of document.querySelectorAll(`tr[data-day="${now.weekday}"]`)) {
    row.classList.add("today");
    row.setAttribute("aria-current", "date");
  }

  // 2. Live "open now" line (<p data-status>), read from the hours table on the page:
  //    <tr data-day="mon" data-open="16:00" data-close="23:00">. Closures come from
  //    the notice: <div data-closed-from="2026-12-24" data-closed-until="2026-12-27">.
  const status = document.querySelector("[data-status]");
  if (status) {
    const mins = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
    const say = (hm) => {
      const [h, m] = hm.split(":").map(Number);
      if (h % 24 === 0 && m === 0) return "midnight";
      const h12 = h % 12 || 12, ap = h % 24 >= 12 ? "pm" : "am";
      return m ? `${h12}:${String(m).padStart(2, "0")}${ap}` : `${h12}${ap}`;
    };
    const row = (day) => document.querySelector(`tr[data-day="${day}"][data-open]`);
    const closedToday = [...document.querySelectorAll("[data-closed-from]")]
      .some((el) => now.iso >= el.dataset.closedFrom && now.iso <= el.dataset.closedUntil);
    const today = row(now.weekday);
    let text = null, open = false;
    if (closedToday) {
      text = "Closed today for Christmas";
    } else if (today) {
      const o = today.dataset.open, c = today.dataset.close;
      if (now.minutes < mins(o)) text = `Opens today at ${say(o)}`;
      else if (now.minutes < mins(c)) { text = `Open now until ${say(c)}`; open = true; }
      else {
        const next = row(DAYS[(DAYS.indexOf(now.weekday) + 1) % 7]);
        text = next ? `Closed now. Opens tomorrow at ${say(next.dataset.open)}` : "Closed now";
      }
    }
    if (text) {
      status.querySelector("[data-status-text]").textContent = text;
      status.classList.toggle("open", open);
    }
  }

  // 3. Remove dated notices once they have passed (<div data-until="2026-12-27">).
  for (const el of document.querySelectorAll("[data-until]")) {
    if (now.iso > el.dataset.until) el.remove();
  }

  // 4. Footer year.
  for (const el of document.querySelectorAll("[data-year]")) el.textContent = now.iso.slice(0, 4);

  // 5. Booking buttons (<a data-resy href="...">): load Resy only when someone asks to book,
  //    then open its booking window. If Resy can't load, follow the link's own href instead.
  let resyLoading = null;
  const loadResy = () => {
    if (window.resyWidget) return Promise.resolve(window.resyWidget);
    if (!resyLoading) {
      resyLoading = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = RESY_SRC;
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
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // let new-tab clicks through
      e.preventDefault();
      btn.setAttribute("aria-busy", "true");
      loadResy()
        .then((w) => w.openModal({ ...RESY }))
        .catch(() => { window.location.href = btn.dataset.fallback || btn.href; })
        .finally(() => btn.removeAttribute("aria-busy"));
    });
  }
}
