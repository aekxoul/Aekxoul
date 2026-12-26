(() => {
  "use strict";
  const menu = document.querySelector(".menu"),
    nav = document.querySelector("#navigation");
  function toggleMenu(show) {
    menu.setAttribute("aria-expanded", String(show));
    menu.setAttribute("aria-label", show ? "Close menu" : "Open menu");
    nav.classList.toggle("visible", show);
  }
  menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("visible")));
  nav.addEventListener("click", () => toggleMenu(false));
  document.addEventListener("pointerdown", (e) => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("visible")) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("focusin", (e) => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
  });
  matchMedia("(max-width:800px)").addEventListener("change", () => toggleMenu(false));

  const filters = document.querySelectorAll("[data-filter]");
  const jobs = document.querySelectorAll(".timeline .role");
  const status = document.querySelector("#showing");
  for (const button of filters) {
    button.addEventListener("click", () => {
      const selected = button.dataset.filter;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      let count = 0;
      jobs.forEach((job) => {
        job.hidden = selected !== "all" && job.dataset.period !== selected;
        if (!job.hidden) count++;
      });
      document.querySelectorAll(".employer").forEach((org) => {
        org.hidden = !org.querySelector(".role:not([hidden])");
      });
      status.textContent = count + " roles shown";
    });
  }
  const more = document.querySelector(".more"),
    extra = document.querySelector("#additional-work");
  const count = extra.children.length;
  function reveal(show) {
    more.setAttribute("aria-expanded", String(show));
    more.querySelector("span").textContent = show
      ? "Show fewer projects"
      : "Show " + count + " more projects";
    extra.hidden = !show;
  }
  reveal(false);
  more.addEventListener("click", () => {
    reveal(extra.hidden);
    if (extra.hidden) more.scrollIntoView({ block: "nearest" });
    else if (more.matches(":focus-visible")) extra.querySelector("a").focus();
  });

  const rail = document.querySelector(".rail"),
    track = rail.querySelector(".track");
  const list = track.firstElementChild,
    motion = document.querySelector(".motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pixelsPerSecond = 32;
  let offset = 0,
    width = 0,
    visible = false,
    paused = reduced.matches,
    pointer = null;
  let frame = 0,
    previous = 0;
  // Duplicate only the presentation. Screen readers encounter the list once.
  rail.classList.add("loop");
  const copy = list.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  track.append(copy);
  function paint() {
    if (!width) return;
    offset = ((offset % width) + width) % width;
    track.style.transform = "translateX(" + -offset + "px)";
  }
  function measure() {
    const next = list.getBoundingClientRect().width;
    if (width) offset *= next / width;
    width = next;
    paint();
  }
  function tick(t) {
    offset += (Math.min(64, t - previous) * pixelsPerSecond) / 1000;
    previous = t;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (!paused && visible && !document.hidden && !pointer) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function pause(value) {
    paused = value;
    motion.classList.toggle("paused", paused);
    motion.setAttribute("aria-label", paused ? "Play scrolling logos" : "Pause scrolling logos");
    schedule();
  }
  rail.addEventListener("pointerdown", (e) => {
    if (pointer || !e.isPrimary || e.button !== 0) return;
    rail.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX };
    rail.classList.add("dragging");
    schedule();
  });
  rail.addEventListener("pointermove", (e) => {
    if (pointer?.id !== e.pointerId) return;
    offset += pointer.x - e.clientX;
    pointer.x = e.clientX;
    paint();
  });
  rail.addEventListener("lostpointercapture", (e) => {
    if (pointer?.id !== e.pointerId) return;
    pointer = null;
    rail.classList.remove("dragging");
    schedule();
  });
  rail.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      pause(!paused);
      return;
    }
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    pause(true);
    offset += e.key === "ArrowRight" ? 160 : -160;
    paint();
  });
  motion.addEventListener("click", () => pause(!paused));
  reduced.addEventListener("change", () => pause(reduced.matches));
  document.addEventListener("visibilitychange", schedule);
  new ResizeObserver(measure).observe(list);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(rail);
  measure();
  pause(paused);
})();
