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
  const example = document.querySelector(".example");
  if (example) {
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

  const toggle = document.querySelector(".motion");
  if (toggle) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hero = document.querySelector(".hero");
    function motionPreference() {
      toggle.hidden = reduce.matches;
      hero.classList.toggle("moving", !reduce.matches);
    }
    toggle.addEventListener("click", () => {
      const label = hero.classList.toggle("paused") ? "Play sky animation" : "Pause sky animation";
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
    });
    reduce.addEventListener("change", motionPreference);
    motionPreference();
  }

  if (document.body.classList.contains("home")) {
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
})();
