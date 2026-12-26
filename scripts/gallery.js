(() => {
  "use strict";
  const grid = document.querySelector("#photo-grid");
  const dialog = document.querySelector("#photo-dialog");
  const full = dialog.querySelector("#photo-full");
  const allPhotos = window.eventPhotos || [];
  const campusGrid = document.querySelector("#campus-grid");
  const strip = dialog.querySelector("#album-strip");
  const events = new Map();
  const campus = [];
  for (const photo of allPhotos) {
    if (photo.collection === "campus") {
      campus.push(photo);
      continue;
    }
    const key = JSON.stringify([photo.title.trim(), photo.meta.trim()]);
    if (!events.has(key)) events.set(key, []);
    events.get(key).push(photo);
  }
  const albums = Array.from(events.values());
  if (campus.length) albums.push(campus);
  const photos = albums.flat();
  let currentGroup;
  let index = 0;
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function src(item) {
    return item.src.startsWith("data:image/") ? item.src : "assets/events/" + item.src;
  }
  // Keep the subject in frame on album covers. The full viewer always shows the original.
  function alignment(item) {
    const y = { top: 0, upper: 25, center: 50, lower: 75, bottom: 100 }[item.focus] ?? 50;
    return "50% " + y + "%";
  }
  function credit(item) {
    if (!item.credit) return document.createDocumentFragment();
    const linked = /^https?:\/\//i.test(item.url);
    const label = node(
      linked ? "a" : "span",
      "photo-source",
      /^https:\/\/(lnkd\.in|([a-z]+\.)?linkedin\.com)\//i.test(item.url)
        ? "View LinkedIn post ↗"
        : "Photo · " + item.credit + (linked ? " ↗" : ""),
    );
    if (linked) {
      label.href = item.url;
      label.target = "_blank";
      label.rel = "noopener noreferrer";
    }
    return label;
  }
  function syncStrip(item) {
    const group = albums.find((entries) => entries.includes(item));
    if (currentGroup !== group) {
      currentGroup = group;
      strip.replaceChildren();
      strip.hidden = group.length < 2;
      if (!strip.hidden)
        group.forEach((photo, j) => {
          const target = photos.indexOf(photo);
          const button = node("button");
          button.type = "button";
          button.setAttribute("aria-label", "View photo " + (j + 1) + " · " + photo.alt);
          const mini = new Image();
          mini.alt = "";
          mini.style.objectPosition = alignment(photo);
          mini.src = src(photo);
          button.append(mini);
          button.addEventListener("click", () => show(target));
          strip.append(button);
        });
    }
    if (strip.hidden) return;
    const selected = group.indexOf(item);
    for (const [j, btn] of Array.from(strip.children).entries()) {
      btn.setAttribute("aria-current", j === selected ? "true" : "false");
    }
    const active = strip.children[selected];
    strip.scrollLeft =
      active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }
  function show(i) {
    index = (i + photos.length) % photos.length;
    const item = photos[index];
    full.src = src(item);
    full.alt = item.alt;
    dialog.querySelector("#photo-index").textContent = index + 1 + " / " + photos.length;
    dialog.querySelector("#photo-title").textContent = item.title;
    dialog.querySelector("#photo-meta").textContent = item.meta;
    dialog.querySelector("#photo-caption").textContent = item.caption;
    dialog.querySelector("#photo-credit").replaceChildren(credit(item));
    if (!dialog.open) dialog.showModal();
    syncStrip(item);
    dialog.scrollTop = 0;
  }
  function thumbnail(item, count = 1) {
    const open = node("button", "thumbnail");
    open.type = "button";
    open.setAttribute(
      "aria-label",
      "View " + item.title + " · " + count + (count === 1 ? " photo" : " photos"),
    );
    open.setAttribute("aria-haspopup", "dialog");
    const img = new Image();
    img.loading = "lazy";
    img.style.objectPosition = alignment(item);
    img.alt = item.alt;
    img.addEventListener("load", () =>
      open.classList.toggle("wide", img.naturalWidth / img.naturalHeight > 2.05),
    );
    img.src = src(item);
    const icon = node("span", count > 1 ? "album-total" : "enlarge");
    icon.setAttribute("aria-hidden", "true");
    if (count > 1) {
      icon.innerHTML =
        '<svg class="ico" viewBox="0 0 24 24"><rect x="7" y="3" width="14" height="14" rx="2"/><path d="M3 7v12q0 2 2 2h12M8 14l4-4 3 3 2-2 3 3"/></svg>';
      icon.append(count + " photos");
    } else {
      icon.innerHTML =
        '<svg class="ico" viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
    }
    open.append(img, icon);
    open.addEventListener("click", () => show(photos.indexOf(item)));
    return open;
  }
  for (const group of events.values()) {
    const item = group[0];
    const card = node("article", "photo-card");
    card.append(
      thumbnail(item, group.length),
      node("p", "photo-meta", item.meta),
      node("h3", "", item.title),
      node("p", "photo-story", item.caption),
      credit(item),
    );
    grid.append(card);
  }
  if (campus.length) {
    document.querySelector("#campus").hidden = false;
    document.querySelector("#campus-count").textContent =
      campus.length + (campus.length === 1 ? " photo" : " photos");
    for (const item of campus) campusGrid.append(thumbnail(item));
  }
  if (!photos.length) grid.textContent = "Find my latest event updates on LinkedIn.";
  dialog.querySelector(".photo-controls").hidden = photos.length < 2;
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-next]").addEventListener("click", () => show(index + 1));
  dialog.querySelector("[data-prev]").addEventListener("click", () => show(index - 1));
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      show(index + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      dialog.close();
  });
  let start;
  full.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  full.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const x = e.changedTouches[0].clientX - start.clientX;
      const y = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) show(index + (x < 0 ? 1 : -1));
      start = null;
    },
    { passive: true },
  );
  window.addEventListener("hashchange", () => {
    if (dialog.open) dialog.close();
  });
})();
