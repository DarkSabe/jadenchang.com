(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const stage = hero.querySelector(".stage");
  const model = stage.querySelector(".model");
  const art = model.querySelector("img");
  const controls = hero.querySelector(".sky-controls");
  const toggle = controls.querySelector(".motion");
  const replay = controls.querySelector(".replay");
  const preference = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, t) => {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  };

  const wingCanvas = stage.querySelector(".morpho");
  const dust = stage.querySelector(".facets").getContext("2d");
  const crossings = Array.from(document.querySelectorAll(".crossing"), node => ({
    node, ctx: node.querySelector("canvas").getContext("2d")
  }));
  const sections = Array.from(document.querySelectorAll(".page-section"));
  const projects = Array.from(document.querySelectorAll(".project-art"));
  const timeline = document.querySelector(".timeline");
  const entries = Array.from(timeline.children);
  const silk = hero.querySelector(".silk");
  const unit = Math.PI * 2;
  let renderer, pixelWidth, pixelHeight;
  let layout, frame = 0, last = 0, time = 0, paused = false, dirty = true;
  let x = 0, y = 0, aimX = 0, aimY = 0, light = 0, aiming = 0;

  function fit(canvas, width, height, budget) {
    const ratio = Math.min(Math.max(devicePixelRatio || 1, canvas === wingCanvas ? 1.25 : 1), 2, Math.sqrt(budget / (width * height)));
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (canvas === wingCanvas) {
      pixelWidth = w;
      pixelHeight = h;
      return;
    }
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  // Keep shader setup, texture upload and the mesh off the UI thread.
  // Queue a single pose, replacing it with newer input while the worker
  // is busy. File previews and unsupported devices keep the picture.
  function startRenderer() {
    if (!window.Worker || !window.createImageBitmap || !wingCanvas.transferControlToOffscreen ||
        location.protocol === "file:") return null;

    let worker, current, pending, loading, busy = false;
    const state = { ready: false, submit };
    function fallback() {
      worker?.terminate();
      worker = renderer = null;
      queue();
    }

    function flush() {
      if (!worker || !current || !pending || busy) return;
      worker.postMessage(pending);
      busy = true;
      pending = null;
    }

    function submit(pose) {
      const source = art.currentSrc;
      pending = pose;
      if (source && source !== current && source !== loading && art.complete) {
        loading = source;
        createImageBitmap(art).then(image => {
          if (!worker || source !== art.currentSrc) {
            image.close();
            if (loading === source) loading = null;
            return;
          }
          worker.postMessage({image}, [image]);
          current = source;
          loading = null;
          if (!pending) pending = pose;
          flush();
        }).catch(fallback);
      }
      flush();
    }

    try {
      worker = new Worker("wings.js");
      worker.onerror = fallback;
      worker.onmessage = ({data}) => {
        if (data === "unavailable") return fallback();
        const ready = data === "frame";
        if (ready !== state.ready) {
          state.ready = ready;
          queue();
        }
        busy = !ready;
        flush();
      };
      const canvas = wingCanvas.transferControlToOffscreen();
      worker.postMessage({canvas}, [canvas]);
      return state;
    } catch {
      worker?.terminate();
      return null;
    }
  }

  // Read layout only when sizes change. Scroll frames use document-space
  // positions, even when a deep link lands in the middle of a section.
  function measure() {
    const box = stage.getBoundingClientRect();
    const center = box.left + box.width / 2;
    const top = box.top + scrollY;
    const height = document.documentElement.clientHeight;
    const position = node => node.getBoundingClientRect().top + scrollY;
    const stacked = getComputedStyle(stage).position === "relative";
    for (const crossing of crossings) {
      const {width, height} = crossing.node.getBoundingClientRect();
      crossing.y = position(crossing.node) + height / 2;
      crossing.width = width;
      crossing.height = height;
      if (crossing.ctx) fit(crossing.ctx.canvas, width, height, 700000);
    }
    const target = crossings[0];
    layout = {
      height, stacked, width: box.width, center, middle: top + box.height / 2,
      viewport: document.documentElement.clientWidth,
      modelWidth: model.offsetWidth, modelHeight: model.offsetHeight,
      dx: target.width / 2 - center, dy: target.y - top - box.height / 2,
      distance: stacked ? top + box.height * .75 : target.y - Math.min(height * .32, 310),
      headings: sections.map(position),
      art: projects.map(node => position(node) + node.offsetHeight / 2),
      entries: entries.map(position)
    };
    if (dust) fit(dust.canvas, box.width * 1.34, box.height * 1.28, 1000000);
    fit(wingCanvas, model.offsetWidth * 1.32, model.offsetHeight * 1.32, 1300000);
    dirty = false;
  }

  // A four-point reflection with two fine diffraction spikes.
  function spark(ctx, x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = alpha;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.6);
    glow.addColorStop(0, "#d3ebffcd");
    glow.addColorStop(.2, "#649dff62");
    glow.addColorStop(1, "#3c54ff00");
    ctx.fillStyle = glow;
    ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
    ctx.fillStyle = "#f2faff";
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(0, i % 2 ? -.75 : -1.3);
      ctx.quadraticCurveTo(.035, -.042, .19, -.175);
      ctx.quadraticCurveTo(.06, -.012, i % 2 ? 1.3 : .75, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function crystal(ctx, x, y, size, spin) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin * .58);
    const middle = Math.sin(spin) * size * .23;
    const sides = [-.28, .28];
    for (const side of sides) {
      const right = size * side;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(middle, 0);
      ctx.lineTo(0, size * .68);
      ctx.lineTo(right, size * .06);
      const light = ctx.createLinearGradient(0, -size, right, size * .68);
      light.addColorStop(0, "#f7fcff");
      light.addColorStop(.3, side > 0 ? "#7186ff" : "#deecff");
      light.addColorStop(.68, side > 0 ? "#4240bf" : "#7c8bff");
      light.addColorStop(1, "#cdfbff");
      ctx.fillStyle = light;
      ctx.fill();
    }
    ctx.restore();
  }

  // Positions are in fractions of the art stage. Large chips respond to
  // the pointer first. Fine flecks trail into the fold between sections.
  const chips = [
    [.105,.30,10,-1.7],[.24,.125,6,.7],[.49,.094,7,2.3],
    [.79,.17,15,1.1],[.93,.53,9,1.9],[.79,.76,6,-1.6],
    [.67,.865,11,-.9],[.38,.79,8,.9],[.18,.66,5,.2],[.065,.57,5,2.1]
  ];
  const stars = [[.085,.42,12],[.4,.177,8],[.665,.125,15],[.87,.623,9],[.43,.855,13]];

  function facets(flight, beat, intro) {
    if (!dust) return;
    const {width, height} = dust.canvas;
    const w = width / 1.34, h = height / 1.28;
    const k = w / 715;
    dust.setTransform(1, 0, 0, 1, 0, 0);
    dust.clearRect(0, 0, width, height);
    dust.translate(width / 2, height / 2);
    dust.globalCompositeOperation = "lighter";
    const unwind = ease(.04, .85, flight);
    const envelope = 1 - ease(.3, .78, flight);
    for (let i = 0; i < 74; i++) {
      const depth = 1 + Math.sin(i * 97) * .55;
      const t = 7.611*i + .13*intro + depth * unwind * 1.5;
      const r = .28 + (Math.cos(i*4.73) + 1) * .155;
      const ax = (r*Math.cos(t) + .047*x*depth) * w;
      const ay = (r*Math.sin(t) + .048*y*depth + unwind*.27) * h;
      dust.fillStyle = i % 3 ? "#8da6ff" : "#e0eaff";
      dust.globalAlpha = envelope * (.4 + .27*Math.sin(i*18 + 9*intro));
      dust.beginPath();
      dust.arc(ax, ay, Math.max(.66, k * depth * .9), 0, unit);
      dust.fill();
    }
    chips.forEach(([u, v, size, angle], i) => {
      const d = (size/15 + .4);
      const a = (u - .5) * (1 + beat*.13) + .057*x*d - unwind*v*.21;
      const b = (v - .5) * (1 + beat*.13) + .059*y*d + unwind*d*.32;
      dust.globalAlpha = envelope * (.69 + .19*Math.sin(angle+intro*11));
      crystal(dust, a*w, b*h, k*size, angle + x*.85 + y*.45 + i*unwind + intro*1.3);
    });
    stars.forEach(([u,v,size], i) => {
      const glimmer = .74 + .26*Math.sin(12*intro + i*4 + x*6 + flight*24);
      spark(dust, (u-.5+x*.019)*w, (v-.5+y*.026+unwind*.23)*h, size*k*glimmer, glimmer*envelope);
    });
  }

  // Three interpretations of the same fold. A fan opens below the hero,
  // woven strands cross at Experience, and the tips turn up at Education.
  function crossing(scene, index, scroll, flight) {
    const { ctx, width, height } = scene;
    const cy = scene.y - scroll;
    if (!ctx || cy < -height/2 || cy > layout.height + height/2) return;
    const travel = clamp((layout.height + height/2 - cy) / (layout.height + height));
    const open = ease(.015, .53, travel);
    const release = ease(.56, 1, travel);
    const chord = .19 + open*.81 - release*.16;
    const span = Math.min(width * .48, 870);
    const rise = height*.45;
    const seed = index || layout.stacked ? 1 : ease(.73,.98,flight);
    const count = index === 1 ? 3 : 5;
    ctx.setTransform(ctx.canvas.width/width, 0, 0, ctx.canvas.height/height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width/2, height/2);
    const wash = ctx.createRadialGradient(0,0,0,0,0,rise);
    wash.addColorStop(0, "#698cff51");
    wash.addColorStop(.44, "#2e51ca28");
    wash.addColorStop(1, "#1b30a100");
    ctx.save();
    ctx.scale(span/rise*.84, 1);
    ctx.globalAlpha = .34+.66*open;
    ctx.fillStyle = wash;
    ctx.fillRect(-rise,-rise,2*rise,2*rise);
    ctx.restore();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const silver = ctx.createLinearGradient(0,0,span,0);
      for (const [offset, color] of [[0,"#eafaff"],[.113,"#778eff"],[.26,"#d3eaff"],[.46,"#7782ed"],[.67,"#5f7aff"],[.82,"#dadcff"],[1,"#7484ff10"]]) {
        silver.addColorStop(offset, color);
      }
      ctx.strokeStyle = silver;
      ctx.fillStyle = silver;
      for (let i = count-1; i >= 0; i--) {
        const f = i/(count-1);
        const wave = index === 1;
        const length = span * chord * (1 - f * (wave ? .02 : .5));
        const t = travel * 4.3 + (wave ? i * 2.1 : f*.93) + index;
        const turn = index === 2 ? -1 : 1;
        const a = wave ? 1.16*Math.sin(t)*side : (1.03*f-.87 + Math.cos(t)*.7)*turn;
        const b = wave ? 1.55*Math.cos(t)*side : (.94*f+.34 + Math.sin(t-1.4)*.81)*turn;
        const end = wave ? .3*Math.sin(t+3)*side : (-.83 + f*1.4 + .89*release)*turn;
        const amp = rise * (.14+.86*open-.5*release);
        const root = 8 + Math.min(14, span*.028);
        const twist = wave ? Math.sin(t)*.72 : .26 * Math.cos(t);
        const breadth = wave ? .3 : .24-.1*f;
        const trace = (n, reverse) => {
          const h1 = (a + breadth*n)*amp, h2 = (b + twist*n)*amp;
          if (reverse) ctx.bezierCurveTo(length*.68,h2,length*.19,h1,root,0);
          else ctx.bezierCurveTo(length*.19,h1,length*.68,h2,length,end*amp);
        };
        ctx.beginPath();
        ctx.moveTo(root, 0);
        trace(-1, false);
        trace(1, true);
        ctx.globalAlpha = .065 + .09*open;
        ctx.fill();
        for (let n = -5; n <= 5; n++) {
          ctx.lineWidth = n === -5 ? 1.18 : .67;
          ctx.globalAlpha = (n === -5 ? .74 : n === 5 ? .46 : .17) * (.24+.76*open-.38*release);
          ctx.beginPath();
          ctx.moveTo(root, 0);
          trace(n/5, false);
          ctx.stroke();
        }
        if (i % 2 === 1 || wave) {
          const twinkle = .5+.5*Math.sin(t*2 + travel*6);
          spark(ctx, length, end*amp, 4 + twinkle*6, twinkle*open);
        }
      }
      ctx.restore();
    }
    const k = Math.min(1, width/640 + .15);
    ctx.globalAlpha = seed;
    crystal(ctx, 0, 3*k, k*29, (travel-.5)*2.5);
    spark(ctx, 0, 0, k*(16+18*open), seed);
    ctx.globalAlpha = 1;
  }

  function lowerPage(scroll, flight) {
    const h = layout.height;
    crossings.forEach((scene, i) => crossing(scene, i, scroll, flight));
    sections.forEach((section, i) => {
      const amount = ease(h + 25, h*.45, layout.headings[i] - scroll);
      section.style.setProperty("--open", amount.toFixed(3));
    });
    projects.forEach((picture, i) => {
      const position = (layout.art[i] - scroll) / h;
      picture.style.setProperty("--travel", (clamp(position/1.3)-.42).toFixed(3));
    });
    entries.forEach((entry,i) => {
      const length = (layout.entries[i+1] || layout.entries[i] + 1) - layout.entries[i];
      const through = (scroll + h*.57 - layout.entries[i]) / length;
      entry.style.setProperty("--through", clamp(through).toFixed(3));
    });
  }

  function flightScene(flight) {
    const { stacked, dx, dy, width } = layout;
    const intro = clamp(time / 3.2);
    const beat = (t, delay) => {
      const opening = Math.sin(Math.PI*clamp(t/.95)) ** 2;
      const echo = Math.sin(Math.PI*clamp((t-1.06)/1.17)) ** 2;
      const fold = Math.sin(Math.PI*clamp((flight-delay)*1.82)) ** 2;
      return (.59*opening + .28*echo)*(1-ease(0,.32,flight)) + .69*fold;
    };
    const bank = ease(.04,.65,flight);
    const arrive = ease(.56,1,flight);
    const lift = beat(time, .015);
    const turn = -.085*lift + x*.044 - Math.sin(bank*Math.PI)*.45 - .46*arrive;
    const drift = Math.sin(intro*unit);
    const u = stacked ? width*.25*bank : dx*ease(.18,.89,flight) + width*.07*Math.sin(bank*Math.PI);
    // Bow the desktop flight down as the leading edge pitches up so the
    // tip clears the sticky navigation on shallow laptop displays.
    const arc = Math.sin(Math.PI*clamp(flight*1.7)) ** 2;
    const v = stacked ? -width*.08*bank : dy*ease(.015,.91,flight) + width*.115*arc;
    const scale = (1 - .83*ease(.025,.78,flight)) * (1-ease(.78,1,flight));
    // Keep controls and text in the normal document flow. Only the model
    // descends to meet the first fold, where it contracts to a single jewel.
    const tx = u + scale*(x*.035*width + drift*4);
    const ty = v + scale*(y*.032*width - lift*.049*width - drift*8);
    const place = `translate(-50%,-50%) translate3d(${tx}px,${ty}px,0)`;
    model.style.opacity = String(1 - ease(.82,1,flight));
    silk.style.transform = `translate3d(${-x*1.5}%,${-y*1.5 + flight*8}%,0) scale(1.05)`;
    if (flight >= 1) {
      stage.classList.add("landed");
      return;
    }
    stage.classList.remove("landed");
    if (renderer === undefined && art.naturalWidth) renderer = startRenderer();
    if (renderer) {
      renderer.submit({
        width: pixelWidth, height: pixelHeight,
        x, y, light, scale, lift: lift + .028, rear: beat(time-.093,.045)+.024,
        bank: Math.sin(flight*unit)*.26, roll: turn,
        shine: -.22 + 1.72*ease(.07,.83,intro) + x*.67 - flight*1.1,
        mx: .5 + ((x+1)*layout.viewport/2 - layout.center - tx)/layout.modelWidth,
        my: .5 + ((y+1)*layout.height/2 + scrollY - layout.middle - ty)/layout.modelHeight
      });
    }
    const rendered = !!renderer?.ready;
    stage.classList.toggle("rendered",rendered);
    model.style.transform = rendered ? place : place + ` scale(${scale}) rotate(${turn}rad)`;
    facets(flight, lift, intro);
  }

  // No idle animation loop. The opening settles in 3.2 s. Work resumes
  // only for a gesture, navigation, replay, resize or a returning page.
  function queue() {
    if (!frame && !paused && !preference.matches && !document.hidden) frame = requestAnimationFrame(update);
  }

  function update(now) {
    frame = 0;
    if (paused || preference.matches || document.hidden) return;
    const dt = last ? Math.min(.08, (now-last)/1000) : .016;
    last = now;
    const changed = dirty;
    if (dirty) measure();
    const scroll = Math.max(0, scrollY);
    const flight = clamp(scroll / Math.max(1, layout.distance));
    if (scroll < crossings[0].y + crossings[0].height || changed) {
      const step = 1 - Math.exp(-dt * 10);
      x = mix(x,aimX,step);
      y = mix(y,aimY,step);
      light = mix(light,aiming,step);
      const ready = art.complete && art.naturalWidth && (!renderer || renderer.ready);
      if (ready) time = Math.min(3.2, time + dt);
      flightScene(flight);
      if (flight < 1 && ((ready && time < 3.2) || Math.abs(aimX-x)+Math.abs(aimY-y)+Math.abs(aiming-light) > .002)) queue();
    }
    if (changed || scroll !== layout.scroll) {
      lowerPage(scroll, flight);
      layout.scroll = scroll;
    }
  }

  function resize() {
    dirty = true;
    queue();
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    x = y = aimX = aimY = light = aiming = 0;
    stage.classList.remove("rendered","landed");
    model.style.removeProperty("transform");
    model.style.removeProperty("opacity");
    silk.style.removeProperty("transform");
    dirty = true;
  }

  function sync() {
    const disabled = preference.matches;
    const active = !disabled && !paused;
    document.documentElement.classList.toggle("motion-off", !active);
    document.documentElement.classList.toggle("in-flight", active);
    controls.hidden = disabled;
    controls.classList.toggle("paused",paused);
    toggle.querySelector("span").textContent = paused ? "Resume motion" : "Pause motion";
    reset();
    if (active) queue();
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    sync();
  });
  replay.addEventListener("click", () => {
    if (scrollY > 0) window.scrollTo({top:0,behavior:"instant"});
    time = 0;
    paused = false;
    sync();
  });
  preference.addEventListener("change", sync);
  window.addEventListener("scroll", queue, {passive:true});
  window.addEventListener("resize", resize);
  window.addEventListener("pageshow", resize);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else resize();
  });
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    [stage, document.body, ...sections].forEach(node => observer.observe(node));
  }
  hero.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || preference.matches || paused || !layout) return;
    aiming = 1;
    aimX = clamp(event.clientX / layout.viewport) * 2 - 1;
    aimY = clamp(event.clientY / layout.height) * 2 - 1;
    queue();
  }, { passive:true });
  hero.addEventListener("pointerleave", () => {
    aimX = aimY = aiming = 0;
    queue();
  });
  art.addEventListener("load", resize);
  sync();
})();
