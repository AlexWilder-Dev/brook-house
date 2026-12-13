// Brook House — small progressive enhancements. The site works without this file.
{
  // Resy booking widget: the same venue and public widget key the old site embedded.
  const RESY = { venueId: 7536, apiKey: "iFT04ApuYe5MiHpkdhGqzH8Wm9s1qrdF" };
  const RESY_SRC = "https://widgets.resy.com/embed.js";

  // Dates and weekdays in London, whatever the visitor's own time zone.
  const londonParts = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return { iso: `${get("year")}-${get("month")}-${get("day")}`, weekday: get("weekday").toLowerCase().slice(0, 3) };
  };
  const today = londonParts();

  // 1. Mark today's row in every opening-hours table (<tr data-day="mon">).
  for (const row of document.querySelectorAll(`tr[data-day="${today.weekday}"]`)) {
    row.classList.add("today");
    row.setAttribute("aria-current", "date");
  }

  // 2. Remove dated notices once they have passed (<div data-until="2026-12-27">).
  for (const el of document.querySelectorAll("[data-until]")) {
    if (today.iso > el.dataset.until) el.remove();
  }

  // 3. Footer year.
  for (const el of document.querySelectorAll("[data-year]")) el.textContent = today.iso.slice(0, 4);

  // 4. Booking buttons (<a data-resy href="...">): load Resy only when someone asks to book,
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
