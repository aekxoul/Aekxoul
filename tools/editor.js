(() => {
  "use strict";
  const select = (selector) => document.querySelector(selector);
  const picker = select("input[type=file]");
  const form = select("form");
  const list = select("#list");
  const status = select("#status");
  const undo = select("#undo");
  const download = select("button[type=submit]");
  const removed = [];
  const records = new Map();
  if (!Array.isArray(window.eventPhotos)) {
    status.textContent =
      "The photo list could not load. Keep tools and assets together in the extracted site folder.";
    picker.disabled = download.disabled = true;
    return;
  }

  function update() {
    const rows = [...list.children];
    rows.forEach((row, i) => {
      row.querySelector("[data-up]").disabled = i === 0;
      row.querySelector("[data-down]").disabled = i === rows.length - 1;
    });
    undo.disabled = !removed.length;
    status.textContent = rows.length + (rows.length === 1 ? " photo" : " photos");
  }

  function makeRow(photo, file) {
    const row = select("template").content.firstElementChild.cloneNode(true);
    records.set(row, { src: photo.src, file });
    row.querySelector("img").src = file
      ? URL.createObjectURL(file)
      : "../assets/events/" + photo.src;
    for (const field of row.querySelectorAll("[name]"))
      field.value =
        photo[field.name] || { collection: "featured", focus: "center" }[field.name] || "";
    row.querySelector("[data-up]").onclick = () => {
      const prev = row.previousElementSibling;
      if (prev) prev.before(row);
      update();
      row.scrollIntoView({ block: "nearest" });
    };
    row.querySelector("[data-down]").onclick = () => {
      const next = row.nextElementSibling;
      if (next) next.after(row);
      update();
      row.scrollIntoView({ block: "nearest" });
    };
    row.querySelector("[data-remove]").onclick = () => {
      removed.push({ row, index: [...list.children].indexOf(row) });
      row.remove();
      update();
    };
    return row;
  }
  for (const photo of window.eventPhotos) list.append(makeRow(photo));
  update();
  undo.onclick = () => {
    const { row, index } = removed.pop();
    list.insertBefore(row, list.children[index] || null);
    update();
  };
  picker.onchange = () => {
    const files = Array.from(picker.files);
    picker.value = "";
    const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    if (files.some((f) => !extensions[f.type] || !f.size || f.size > 20 * 1024 * 1024)) {
      status.textContent = "Choose valid JPG, PNG or WebP files of up to 20 MB each.";
      return;
    }
    const stamp = Date.now();
    list.prepend(
      ...files.map((f, i) =>
        makeRow(
          {
            src: "event-" + stamp + "-" + (i + 1) + "." + extensions[f.type],
          },
          f,
        ),
      ),
    );
    update();
    list.querySelector("input")?.focus();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const photos = [];
    const inputs = [];
    for (const row of list.children) {
      const { src, file } = records.get(row);
      const photo = { src };
      for (const field of row.querySelectorAll("[name]")) {
        photo[field.name] = field.value.trim();
        if (field.required && !photo[field.name]) {
          status.textContent = "Fill in each required field.";
          field.focus();
          return;
        }
      }
      if (photo.url && !photo.credit) {
        status.textContent = "Include a photo credit for the source link.";
        row.querySelector("[name=credit]").focus();
        return;
      }
      if (file) inputs.push([src, file]);
      photos.push(photo);
    }
    if (!photos.length && !confirm("Export an empty gallery?")) return;
    if (inputs.reduce((sum, [, file]) => sum + file.size, 0) > 100 * 1024 * 1024) {
      status.textContent = "Export the new photos in batches of up to 100 MB.";
      return;
    }
    download.disabled = true;
    try {
      const manifest = "window.eventPhotos = " + JSON.stringify(photos, null, 2) + ";\n";
      const files = [["assets/events/gallery.js", new TextEncoder().encode(manifest)]];
      for (const [src, file] of inputs)
        files.push(["assets/events/" + src, new Uint8Array(await file.arrayBuffer())]);
      const url = URL.createObjectURL(photoZip(files));
      const save = document.createElement("a");
      save.href = url;
      save.download = "gallery-update.zip";
      document.body.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status.textContent =
        "Update prepared. Merge the extracted assets folder into your website, keeping previous photos.";
    } catch {
      status.textContent =
        "Could not read a photo. Select the files again and try a smaller batch.";
    } finally {
      download.disabled = false;
    }
  };
})();
