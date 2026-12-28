/* Pelican Check · rotating hexagon reference. No model output is executed. */
(function (root) {
  'use strict';
  const TAU = 2 * Math.PI;
  const SIDE = TAU / 6;
  const config = Object.freeze({
    dt: 1 / 240, radius: 317, ball: 31, gravity: 875, omega: TAU / 6,
    restitution: 0.942, drag: 0.035, friction: 0.023
  });
  const { dt, radius, ball, gravity, omega, restitution, friction } = config;
  const air = Math.exp(-config.drag * dt);
  const limit = radius * Math.cos(SIDE / 2) - ball;

  function start() {
    return { x: -96, y: -151, vx: 352, vy: -10, angle: -0.168, spin: 1.2, turn: 0 };
  }

  // Origin at the axle. SVG y points down and positive angles turn clockwise.
  // Each step advances the same 1/240 s, independently of screen refresh rate.
  function step(s) {
    s.angle = (s.angle + omega * dt) % TAU;
    s.vx *= air;
    s.vy = s.vy * air + gravity * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin *= air;
    s.turn = (s.turn + s.spin * dt) % TAU;

    let hit = null;
    for (let i = 0; i < 6; i++) {
      const a = s.angle + (i + 0.5) * SIDE;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      // A disk fits in a convex polygon iff its center stays inside all
      // half-planes offset by its radius. Adjacent walls both act at a corner.
      const depth = s.x * nx + s.y * ny - limit;
      if (depth <= 0) continue;
      s.x -= nx * depth;
      s.y -= ny * depth;
      const cx = s.x + ball * nx;
      const cy = s.y + ball * ny;
      // Subtract the velocity of this point of the moving wall, omega × c.
      const rx = s.vx + omega * cy;
      const ry = s.vy - omega * cx;
      const vn = rx * nx + ry * ny;
      if (vn <= 0) continue; // Already separating. Do not add a second impulse.

      const j = vn * (vn < 28 ? 1 : 1 + restitution);
      // Uniform disk I = mr²/2. Tangential inverse effective mass = 3/m.
      const vt = -rx * ny + ry * nx + s.spin * ball;
      const jt = Math.max(-friction * j, Math.min(friction * j, -vt / 3));
      s.vx -= j * nx + jt * ny;
      s.vy -= j * ny - jt * nx;
      s.spin += 2 * jt / ball;
      if (!hit || vn > hit.speed) hit = { x: cx, y: cy, speed: vn, side: i };
    }
    return hit;
  }

  let sequence = 0;
  const fixed = n => Number(n.toFixed(2));
  const repeated = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const points = (r, i) => [fixed(r * Math.cos(i * SIDE)), fixed(r * Math.sin(i * SIDE))].join(',');
  const verts = Array.from({ length: 6 }, (_, i) => points(radius, i)).join(' ');
  const trailSize = 16;
  const degrees = rad => rad * 360 / TAU;

  function illustration(id) {
    const ticks = repeated(120, i => {
      const major = i % 10 === 0;
      return `<path d="M0 -${major ? 382 : 374}V-365" transform="rotate(${i * 3})"
        stroke="${major ? '#397988' : '#85bfc1'}" stroke-width="${major ? 4 : 2}"/>`;
    });
    // The inner edge of the painted rim coincides with the collision surface.
    const outer = Array.from({ length: 6 }, (_, i) => points(radius + 13 / Math.cos(SIDE/2), i)).join(' ');
    const bolts = repeated(6, i => `<g transform="rotate(${i * 60}) translate(331 0)">
      <circle r="12" stroke="#163e50" fill="${i ? '#fcfae5' : '#ffc955'}" stroke-width="4"/>
      <path d="M-4 0H4" stroke="#19495a" stroke-width="3.5" transform="rotate(45)"/>
    </g>`);
    const trail = repeated(trailSize, i => {
      const strength = (i + 1) / trailSize;
      return `<circle r="${fixed(2 + strength * 20)}" opacity="${fixed(.085 + strength * .34)}"/>`;
    });
    return `<title>旋转六边形里的弹跳球</title>
      <desc>六边形每六秒顺时针转一圈。橙球在重力作用下下落，接触运动中的边壁后反弹。</desc>
      <defs>
        <radialGradient id="${id}sky" r=".73" cx=".44" cy=".4">
          <stop stop-color="#ffffff"/><stop offset="1" stop-color="#d9f2f1"/>
        </radialGradient>
        <linearGradient id="${id}glass" x1="0" y1="0" x2=".7" y2="1">
          <stop stop-color="#c2f9ed"/><stop offset="1" stop-color="#5cc6c9"/>
        </linearGradient>
        <radialGradient id="${id}ball" cx=".28" cy=".23" r=".78">
          <stop stop-color="#ffe283"/><stop offset=".5" stop-color="#ffae38"/>
          <stop offset="1" stop-color="#f36431"/>
        </radialGradient>
        <pattern id="${id}dots" width="34" height="34" patternUnits="userSpaceOnUse">
          <circle cx="17" cy="17" r="1.7" fill="#80bab9" opacity=".39"/>
        </pattern>
        <clipPath id="${id}mask"><polygon data-wall points="${verts}"/></clipPath>
      </defs>
      <rect width="1200" height="850" fill="url(#${id}sky)"/>
      <rect width="1200" height="850" fill="url(#${id}dots)"/>
      <g transform="translate(600 425)" stroke-linecap="round" stroke-linejoin="round">
        <g fill="none">
          <circle r="354" stroke="#a8d9d9" stroke-width="2"/>
          ${ticks}
          <path d="M-401 -5v10m-5 -5h10M401 -5v10m-5 -5h10M-5 -401h10m-5 -5v10M-5 401h10m-5 -5v10"
            stroke="#67aeae" stroke-width="3"/>
          <g transform="translate(2 10)"><polygon data-wall points="${outer}" stroke="#216473" stroke-width="26" opacity=".11"/></g>
        </g>
        <g clip-path="url(#${id}mask)">
          <rect x="-320" y="-320" width="640" height="640" fill="url(#${id}glass)" opacity=".41"/>
          <path d="M-410 31L293 -400M-304 180L412 -259" fill="none" stroke="#fff" opacity=".23" stroke-width="93"/>
          <circle r="188" fill="none" stroke="#65aeb0" stroke-width="1.8" stroke-dasharray="3 13" opacity=".55"/>
          <path d="M-11 0H11M0 -11V11" stroke="#55a9af" stroke-width="2.3"/>
          <circle r="21" fill="none" stroke="#76c1c2" stroke-width="2"/>
          <g data-trail fill="#ff9438">${trail}</g>
        </g>
        <g data-wall>
          <polygon points="${outer}" fill="none" stroke="#153a50" stroke-width="26"/>
          <polygon points="${outer}" fill="none" stroke="#149a9b" stroke-width="16"/>
          <polygon points="${outer}" fill="none" stroke="#7ae2cd" stroke-width="4" stroke-dasharray="56 277"/>
          ${bolts}
          <path d="M296 -62L317 -26" stroke="#ffcb56" stroke-width="16"/>
          <path d="M285 -81L289 -74" stroke="#ffcb56" stroke-width="16"/>
          <g data-impact opacity="0"><circle r="19" stroke="#fffbcd" fill="none" stroke-width="4"/></g>
        </g>
        <g data-ball>
          <circle cy="5" r="31" fill="#164655" opacity=".13"/>
          <circle r="28.5" fill="url(#${id}ball)" stroke="#19384c" stroke-width="5"/>
          <g data-spin stroke="#bf4b20" opacity=".56" fill="none" stroke-width="4">
            <path d="M2 20Q14 19 19 6M-3 20h-1"/>
          </g>
          <path d="M-16 -8Q-14 -15 -5 -18" stroke="#fff7cf" stroke-width="5" fill="none"/>
          <circle cx="2" cy="-18" r="2.5" fill="#fff7cf"/>
        </g>
      </g>`;
  }

  function mount(el) {
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1200 850');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '旋转六边形内小球受重力与运动边壁碰撞的演示');
    svg.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:1200/850';
    svg.innerHTML = illustration('pelican-lab-' + (++sequence) + '-');
    el.replaceChildren(svg);
    const walls = svg.querySelectorAll('[data-wall]');
    const dots = svg.querySelector('[data-trail]').children;
    const sphere = svg.querySelector('[data-ball]');
    const spin = svg.querySelector('[data-spin]');
    const flash = svg.querySelector('[data-impact]');
    let s, previousTime, accumulator, tick, flashFx, history;
    let frame = null, dead = false;

    function draw() {
      const rotation = 'rotate(' + degrees(s.angle) + ')';
      walls.forEach(node => node.setAttribute('transform', rotation));
      sphere.setAttribute('transform', 'translate(' + fixed(s.x) + ' ' + fixed(s.y) + ')');
      spin.setAttribute('transform', 'rotate(' + fixed(degrees(s.turn)) + ')');
      for (let i = 0; i < trailSize; i++) {
        const point = history[i];
        dots[i].setAttribute('cx', fixed(point.x));
        dots[i].setAttribute('cy', fixed(point.y));
      }
      if (flashFx) {
        const progress = (tick - flashFx.start) * dt / .21;
        if (progress >= 1) flashFx = null;
        else {
          flash.setAttribute('transform', 'translate(' + flashFx.x + ' ' + flashFx.y + ') scale(' + (.35 + progress * 1.55) + ')');
          flash.setAttribute('opacity', 1 - progress);
        }
      }
      if (!flashFx) flash.setAttribute('opacity', '0');
    }

    function update() {
      tick++;
      const hit = step(s);
      if (tick % 4 === 0) {
        history.shift();
        history.push({ x: s.x, y: s.y });
      }
      if (hit && hit.speed > 120) {
        const cos = Math.cos(s.angle), sin = Math.sin(s.angle);
        flashFx = { x: hit.x * cos + hit.y * sin, y: hit.y * cos - hit.x * sin, start: tick };
      }
    }

    function animate(time) {
      if (dead || frame === null) return;
      if (previousTime !== null) accumulator += Math.min(.1, Math.max(0, (time - previousTime) / 1000));
      previousTime = time;
      while (accumulator >= dt) {
        update();
        accumulator -= dt;
      }
      draw();
      frame = win.requestAnimationFrame(animate);
    }
    function play() {
      if (dead || frame !== null) return;
      previousTime = null;
      frame = win.requestAnimationFrame(animate);
    }
    function pause() {
      if (frame !== null) win.cancelAnimationFrame(frame);
      frame = null;
    }
    function reset() {
      if (dead) return;
      s = start();
      tick = accumulator = 0;
      previousTime = flashFx = null;
      history = Array.from({ length: trailSize }, () => ({ x: s.x, y: s.y }));
      draw();
    }
    function destroy() {
      pause();
      dead = true;
      svg.remove();
    }
    reset();
    play();
    return { pause, play, reset, destroy };
  }

  const api = Object.freeze({ mount, config, start, step });
  root.PelicanLab = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
