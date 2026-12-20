(() => {
  "use strict";

  const menu = document.querySelector(".menu");
  const nav = document.getElementById("primary");
  const bar = document.querySelector(".bar");
  const isOpen = () => menu.getAttribute("aria-expanded") === "true";

  // The links stay visible on small screens until this disclosure is ready.
  function showMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
  }

  menu.addEventListener("click", () => showMenu(!isOpen()));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      showMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!bar.contains(event.target) || event.target.closest("a")) showMenu(false);
  });
  bar.addEventListener("focusout", event => {
    if (event.relatedTarget && !bar.contains(event.relatedTarget)) showMenu(false);
  });
  menu.hidden = false;
  if ("ResizeObserver" in window) {
    const layout = new ResizeObserver(() => {
      if (menu.offsetWidth === 0) showMenu(false);
    });
    layout.observe(menu);
  }

  // Only collapse the examples once the controls work. With no script,
  // both sequences are plain ordered lists, like the print version.
  function enableExample(example) {
    const selector = example.querySelector("fieldset");
    const states = example.querySelectorAll(".example-state");
    function showScenario() {
      const choice = selector.querySelector("input:checked");
      states.forEach(state => { state.hidden = state.id !== choice.value; });
    }
    selector.addEventListener("change", showScenario);
    window.addEventListener("pageshow", showScenario);
    showScenario();
    selector.hidden = false;
    example.classList.add("interactive");
  }

  function trackSections() {
    const links = Array.from(nav.querySelectorAll("a"));
    const items = links.map(link => document.querySelector(link.hash));
    let current = 0;
    let updating = false;
    function indicateSection() {
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const index = atEnd ? items.length - 1 : items.reduce((idx, section, i) =>
        section.getBoundingClientRect().top <= window.innerHeight * 0.32 ? i : idx, 0);
      if (current !== index) {
        links[current].removeAttribute("aria-current");
        links[index].setAttribute("aria-current", "location");
        current = index;
      }
      updating = false;
    }
    function queueUpdate() {
      if (!updating) window.requestAnimationFrame(indicateSection);
      updating = true;
    }
    window.addEventListener("scroll", queueUpdate, { passive: true });
    window.addEventListener("resize", queueUpdate);
    indicateSection();
  }

  // The menu is ready before the hero is laid out. Other controls need
  // the project examples and section destinations farther down the page.
  document.addEventListener("DOMContentLoaded", () => {
    const example = document.querySelector(".example");
    if (example) enableExample(example);
    if (document.body.classList.contains("home")) trackSections();
  });
})();

// Resume is not published yet: the buttons stay, but they only show a note.
(() => {
  "use strict";
  const buttons = document.querySelectorAll("[data-resume]");
  if (!buttons.length) return;
  const note = document.createElement("div");
  note.className = "resume-note";
  note.setAttribute("role", "status");
  document.body.appendChild(note);
  let timer;
  buttons.forEach(button => button.addEventListener("click", event => {
    event.preventDefault();
    note.textContent = "";
    requestAnimationFrame(() => { note.textContent = "Resume coming soon"; });
    note.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => note.classList.remove("show"), 3500);
  }));
})();
