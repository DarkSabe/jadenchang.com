(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector(".orbits");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const skyFrame = hero.querySelector(".sky");
  const art = skyFrame.querySelector("img");
  const controls = hero.querySelector(".sky-controls");
  const toggle = controls.querySelector(".motion");
  const preference = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
  let quiet = preference.matches;

  // Work in the painting's native coordinates with the origin at the eclipse.
  const width = 1817, height = 866, cx = 1322, cy = 293, radius = 160;
  const turn = 2 * Math.PI;
  const { sin, cos, sqrt, exp, min, max } = Math;
  const clamp = n => max(0, min(1, n));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));

  // Reuse four tiny light textures. No per-frame filters or shadow blurs.
  function light(color, rays) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = rays ? 128 : 64;
    const brush = tile.getContext("2d");
    const r = tile.width / 2;
    brush.translate(r, r);
    brush.scale(r, r);
    const glow = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(.07, color + "eb");
    glow.addColorStop(.22, color + "70");
    glow.addColorStop(.54, color + "1c");
    glow.addColorStop(1, color + "00");
    brush.fillStyle = glow;
    brush.fillRect(-1, -1, 2, 2);
    if (rays) {
      brush.fillStyle = "#fffdf2";
      for (let i = 0; i < 4; i++) {
        brush.beginPath();
        brush.moveTo(-.085, 0);
        brush.quadraticCurveTo(-.019, -.085, 0, i % 2 ? -.67 : -.99);
        brush.quadraticCurveTo(.019, -.085, .085, 0);
        brush.fill();
        brush.rotate(Math.PI / 2);
      }
    }
    return tile;
  }
  const gold = light("#ffae52"), ice = light("#8ebdff");
  const star = light("#ffca77", true), blue = light("#c7cdff", true);
  let sparse = false, slowFrames = 0;

  function shine(tile, x, y, size, opacity) {
    if (opacity <= 0) return;
    ctx.globalAlpha = min(1, opacity);
    if (sparse && size < 10) {
      const side = max(1.5, size * .24);
      ctx.fillStyle = tile === ice || tile === blue ? "#c7d4ff" : "#ffe7bd";
      ctx.fillRect(x - side / 2, y - side / 2, side, side);
      return;
    }
    ctx.drawImage(tile, x - size / 2, y - size / 2, size, size);
  }

  // Seeded so a resize, a pause or a replay never reshuffles the sky.
  let seed = 795;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 235 }, () => ({
    x: random() * width - cx, y: random() * 555 - cy,
    a: random() * turn, size: 2 + random() ** 5 * 10
  }));
  const dust = Array.from({ length: 150 }, () => ({
    phase: random(), spread: random() - .5, speed: .6 + random() * .9
  }));
  const fewStars = stars.filter((s, i) => s.size > 9 || i % 4 === 0);
  const fewMotes = dust.filter((_, i) => i % 3 === 0);

  function sky(t) {
    for (const s of sparse ? fewStars : stars) {
      if (s.x * s.x + s.y * s.y < 172 ** 2) continue;
      const twinkle = .5 + .45 * sin(s.a + t * (.5 + s.size / 15));
      const dim = s.x < -590 && s.y > -160 ? .28 : .8;
      shine(s.size > 9 ? blue : ice, s.x, s.y, s.size, dim * twinkle);
    }

    // Staggered falling stars across the open areas of the painting.
    for (let i = 0; i < 3; i++) {
      const u = (t + i * 5.6) % 16.8;
      if (u >= 1.35) continue;
      const x = [450, -305, 640][i] - u * 395;
      const y = [-255, -303, -108][i] + u * 156;
      const opacity = sin(u * Math.PI / 1.35) ** 2;
      if (x * x + y * y < 168 ** 2) continue;
      const streak = ctx.createLinearGradient(x, y, x + 128, y - 51);
      streak.addColorStop(0, "#ffecd7");
      streak.addColorStop(1, "#adaeff00");
      ctx.globalAlpha = opacity * .85;
      ctx.strokeStyle = streak;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 128, y - 51);
      ctx.stroke();
      shine(star, x, y, 25, opacity);
    }
  }

  // Fine engraved arcs echo the orbit through the JC monogram.
  function dial(t, surge) {
    ctx.save();
    ctx.rotate(t * .012 + .22 - .68 * surge);
    ctx.strokeStyle = "#ffdfac";
    ctx.lineWidth = 1;
    ctx.globalAlpha = .37;
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const a = i * turn / 120;
      const r = i % 10 === 0 ? 226 : i % 5 === 0 ? 221 : 217;
      ctx.moveTo(213 * cos(a), 213 * sin(a));
      ctx.lineTo(r * cos(a), r * sin(a));
    }
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.globalAlpha = .5;
      ctx.beginPath();
      ctx.arc(0, 0, 211, .032, 1.54);
      ctx.stroke();
      ctx.globalAlpha = .25;
      ctx.beginPath();
      ctx.arc(0, 0, 221, .17, 1.4);
      ctx.stroke();
      shine(star, 211, 0, 30 + 7 * sin(t + i), .96);
    }
    ctx.restore();
  }

  // Project a circle in 3D. Positive depth passes in front of the eclipse,
  // the far arc disappears behind its limb. Each trail follows its own plane.
  function orbit(r, tilt, roll, angle, surge, warm) {
    const depth = sqrt(1 - tilt * tilt);
    const glow = warm ? gold : ice;
    const color = warm ? "#ffdf9e" : "#c3caff";
    let x, y, z;
    function project(a, offset = 0) {
      const v = (r + offset) * sin(a);
      z = v * depth;
      const scale = 2400 / (2400 - z);
      x = scale * (r + offset) * cos(a);
      y = scale * v * tilt;
      return z > 0 || x * x + y * y > radius * radius;
    }

    ctx.save();
    ctx.rotate(roll);
    ctx.beginPath();
    let visible = false;
    for (let i = 0; i <= 220; i++) {
      if (project(i * turn / 220)) {
        if (visible) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        visible = true;
      } else visible = false;
    }
    ctx.lineWidth = warm ? 1.25 : .95;
    ctx.strokeStyle = color;
    ctx.globalAlpha = warm ? .54 : .35;
    ctx.stroke();

    // The leading light accelerates at the opening. Its tail follows the
    // curve and sheds a scatter of small motes as the scene settles.
    const span = (warm ? .95 : -.74) * (1 + surge * 2.6);
    for (const d of sparse ? fewMotes : dust) {
      const scatter = d.spread * (8 + 58 * d.phase) * (1 + .15 * sin(angle * d.speed));
      if (project(angle + span * d.phase, scatter)) {
        shine(glow, x, y, 2 + d.speed * 4, (.75 + surge) * (1 - d.phase));
      }
    }
    const segments = sparse ? 26 : 52;
    visible = false;
    ctx.lineCap = "round";
    let lastX, lastY;
    for (let i = segments; i >= 0; i--) {
      const u = i / segments;
      if (!project(angle + span * u)) {
        visible = false;
        continue;
      }
      const fade = (1 - u) ** 1.5;
      if (visible) {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.lineWidth = .8 + fade * (1.5 + surge);
        ctx.strokeStyle = u < .22 ? "#fffcef" : color;
        ctx.globalAlpha = fade;
        ctx.stroke();
      }
      shine(glow, x, y, 32 + surge * 15, fade * .32);
      visible = true;
      lastX = x;
      lastY = y;
    }
    if (visible) {
      const size = (warm ? 67 : 42) * (1 + z / 1450 + surge * .45);
      const intensity = z > 0 ? 1 : clamp((x * x + y * y - radius * radius) / 8600);
      shine(glow, x, y, size * 2, .66 * intensity);
      shine(warm ? star : blue, x, y, size, intensity);
    }
    ctx.restore();
  }

  const ascent = 1.28;
  // On entrance only, light from the beam runs around both sides of the
  // corona, shedding sparks. The two fronts meet at the top and die away.
  function corona(t) {
    const age = t - ascent;
    if (age < 0 || age > 2.6) return;
    const progress = smooth(age / 1.35);
    const intensity = 1 - smooth((age - 1.18) / .65);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * (progress - i * .015);
        if (a < 0) break;
        const x = 161 * sin(a) * side, y = 158 * cos(a);
        shine(gold, x, y, 86 - i, intensity * .48 * (1 - i / 26));
        if (!i) shine(star, x, y, 92, intensity);
      }
    }
    for (const d of sparse ? fewMotes : dust) {
      const u = (age - 1.35 * d.phase) / 1.25;
      if (u < 0 || u > 1) continue;
      const a = Math.PI * smooth(d.phase) * Math.sign(d.spread) + .36 * u * d.spread;
      const r = radius + 122 * d.speed * (2 - u) * u;
      shine(d.speed > 1.15 ? star : gold, r * sin(a), r * cos(a), 9 * d.speed, sin(u * Math.PI));
    }
  }

  function beam(t) {
    const phase = (t % 12) / ascent;
    const rise = smooth(phase);
    const flash = exp(-(((phase - 1) * 4) ** 2));
    const y = 337 - 179 * rise;
    shine(gold, 0, 158, 100 + flash * 235, .4 + .2 * sin(t * 1.4) + flash);
    shine(star, 0, 158, 50 + flash * 92, .92);
    shine(star, 111, 115, 98 + 24 * sin(t * 1.8), .8);
    if (phase < 1) {
      shine(star, 0, y, 58, 1);
      for (let i = 1; i < 16; i++) {
        shine(gold, 0, y + i * 3, 12, (1 - i / 16) * rise);
      }
    }
    for (const d of sparse ? fewMotes : dust) {
      const u = (d.phase + t * d.speed * .075) % 1;
      const x = d.spread * (36 + 730 * d.spread ** 2) * (.4 + 2 * u);
      shine(d.speed > 1.1 ? star : gold, x, 416 - u * 255, 6 * d.speed, sin(u * Math.PI) * .94);
    }
  }

  let elapsed = 0, last = 0, frame = 0, orbitScale = 1;
  let aimX = 0, aimY = 0, x = 0, y = 0;
  let paused = false, visible = true, ready = false;

  function paint() {
    const t = quiet ? 7 : elapsed;
    const surge = exp(-1.05 * t);
    ctx.clearRect(-cx, -cy, width, height);
    sky(t);
    dial(t, surge);
    const tilt = y * .085 + .02 * sin(t * .42);
    const roll = x * .07 + .025 * sin(t * .33);
    orbit(316 * orbitScale, .31 - tilt, -.49 - roll, -.65 + t * .23 + 3.85 * (1 - surge), surge, false);
    orbit(373 * orbitScale, .205 + tilt, -.29 + roll, 3.8 - t * .32 - 4.5 * (1 - surge), surge, true);
    beam(t);
    corona(t);
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    const dt = last ? (now - last) / 1000 : 0;
    if (dt && dt < 1 / 64) return;
    last = now;
    elapsed += min(.1, dt);
    // Lower the cost only after sustained slow frames. Keep the same timing
    // and geometry, and never switch back and forth during playback.
    if (!sparse) {
      slowFrames = dt > .038 ? slowFrames + 1 : max(0, slowFrames - 1);
      if (slowFrames >= 6) {
        sparse = true;
        resize();
        return;
      }
    }
    const ease = 1 - exp(-dt * 4);
    x += (aimX - x) * ease;
    y += (aimY - y) * ease;
    paint();
  }

  function playback() {
    cancelAnimationFrame(frame);
    last = 0;
    controls.hidden = !ready || quiet;
    controls.classList.toggle("paused", paused);
    toggle.title = paused ? "Play sky animation" : "Pause sky animation";
    toggle.setAttribute("aria-label", toggle.title);
    if (quiet) aimX = aimY = x = y = 0;
    if (!ready || document.hidden || !visible) return;
    if (paused || quiet) paint();
    else frame = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = art.getBoundingClientRect();
    const scene = skyFrame.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !scene.width || !scene.height) return;
    // Leave room for copy when a narrow tablet still has two columns.
    const center = bounds.left + bounds.width * cx / width - scene.left;
    const margin = center > scene.width * .6 ? .235 : .46;
    orbitScale = min(1, margin * scene.width / (373 * bounds.width / width));

    // A phone shows only the middle of the panorama. Allocate pixels for
    // that crop, then map the original coordinates into the visible window.
    const left = max(0, scene.left - bounds.left);
    const top = max(0, scene.top - bounds.top);
    const w = min(scene.right, bounds.right) - bounds.left - left;
    const h = min(scene.bottom, bounds.bottom) - bounds.top - top;
    const pixels = sparse ? 600000 : 2100000;
    const dpr = min(devicePixelRatio, sparse ? 1 : 2, sqrt(pixels / (w * h)));
    canvas.style.left = left + "px";
    canvas.style.top = top + "px";
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const sx = canvas.width / w, sy = canvas.height / h;
    const scale = bounds.height / height;
    ctx.setTransform(scale * sx, 0, 0, scale * sy, (cx * scale - left) * sx, (cy * scale - top) * sy);
    ctx.globalCompositeOperation = "lighter";
    if (ready && visible) paint();
  }

  hero.addEventListener("pointermove", event => {
    if (paused || quiet || event.pointerType !== "mouse") return;
    const rect = art.getBoundingClientRect();
    aimX = 2 * clamp((event.clientX - rect.left) / rect.width) - 1;
    aimY = 2 * clamp((event.clientY - rect.top) / rect.height) - 1;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { aimX = aimY = 0; });
  toggle.addEventListener("click", () => {
    paused = !paused;
    playback();
  });
  controls.querySelector(".replay").addEventListener("click", () => {
    elapsed = 0;
    paused = false;
    playback();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      playback();
    }).observe(canvas);
  }
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(art);
    observer.observe(skyFrame);
  } else window.addEventListener("resize", resize);
  preference.addEventListener("change", event => {
    quiet = event.matches;
    playback();
  });
  document.addEventListener("visibilitychange", playback);

  function loaded() {
    ready = art.naturalWidth > 0;
    resize();
    playback();
  }
  art.addEventListener("load", loaded);
  art.addEventListener("error", loaded);
  if (art.complete) loaded();
})();
