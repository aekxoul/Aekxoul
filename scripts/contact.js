(() => {
  "use strict";
  const clock = document.querySelector(".nepal-time");
  const localTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kathmandu",
    hour: "numeric",
    minute: "2-digit",
  });
  let timer;
  function displayTime() {
    clearTimeout(timer);
    if (document.hidden) return;
    clock.textContent = localTime.format(new Date()) + " NPT";
    timer = setTimeout(displayTime, 60015 - (Date.now() % 60000));
  }
  displayTime();
  document.addEventListener("visibilitychange", displayTime);
  const btn = document.querySelector(".copy-email");
  const email = btn.parentElement.querySelector("a");
  const feedback = btn.nextElementSibling;
  let clear;
  if (navigator.clipboard?.writeText || document.queryCommandSupported?.("copy")) {
    btn.classList.add("ready");
    btn.addEventListener("click", async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(email.textContent);
        copied = true;
      } catch {
        // Some browsers do not allow clipboard writes from local HTML files.
        const range = document.createRange(),
          selection = window.getSelection();
        range.selectNodeContents(email);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
          copied = document.execCommand("copy");
        } catch {}
        if (copied) selection.removeAllRanges();
      }
      feedback.textContent = copied
        ? "Email address copied"
        : "Email selected. Use your device’s copy command.";
      btn.classList.toggle("copied", copied);
      clearTimeout(clear);
      clear = setTimeout(() => {
        btn.classList.remove("copied");
        feedback.textContent = "";
      }, 2300);
    });
  }
})();
