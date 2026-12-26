// The hero black hole. About 180,000 short streaks (more on a large screen) of light orbit a hole; the vertex shader bends the far half
// of the disk around it, which makes the arch above the hole and the arc below it.
// Driver inputs: time (the gas orbits, the view sways a little) and the pointer (streaks near it scatter and
// come back; its height tilts the view). The intro grows the disk outward from the hole, then the wire's first
// node appears beside the text and the wire launches from it (motion/wire.ts).
// One press on the hole plays the collapse: the disk falls in, the hole shrinks to a point, a short dark, then a
// flash and a new hole (play() below). The ring of light that leaves the flash sends a pulse down the wire.
// Fallbacks: without WebGL nothing here runs and the still picture behind the canvas stays (site.css).
// Reduced motion draws one still frame.
import { gsap } from 'gsap';
import { ease, isTouch, onPage, prefersReducedMotion } from '@/engine';
import { buildParticles, INC0, LA, LZ, RIN, ROUT, type Particles } from './blackhole-particles';

const VERT = `
attribute vec2 a_rp;
attribute vec4 a_misc;
uniform float u_t, u_inc, u_rs, u_energy, u_prad, u_alpha, u_grow, u_len;
uniform float u_sq, u_over, u_rate, u_ring, u_ringa, u_heat, u_seed; // the collapse and the birth, see play()
uniform vec2 u_res, u_c, u_ptr;
varying vec4 v_col;
const float LA = ${LA.toFixed(2)};
const float LZ = ${LZ.toFixed(2)};
const float RIN = ${RIN.toFixed(2)};
const float ROUT = ${ROUT.toFixed(2)};
const float PI = 3.14159265;
const float CYC = 18.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// clumps of dense gas that turn with the disk
float gas(float r, float phi, float w, float tc) {
  float psi = phi - w * CYC * tc;
  vec2 q = r * vec2(cos(psi), sin(psi)) + u_seed * vec2(37.0, 17.0); // every new hole gets other clumps
  return 0.65 * vnoise(q * 0.85) + 0.35 * vnoise(q * 2.3 + 7.0);
}

// where a disk particle appears on screen, in hole radii
vec2 img(float r, float phi, float kind, float hgt, out float vis) {
  float c = cos(phi), s = sin(phi);
  vis = 1.0;
  if (kind > 1.5) return r * vec2(c, s);
  float si = sin(u_inc), ci = cos(u_inc);
  vec2 p = vec2(r * c, r * s * si + hgt * ci);
  float z = r * s * ci - hgt * si;
  float beta = max(length(p), 1e-4);
  vec2 dir = p / beta;
  float zc = max(z, 0.0);
  float root = sqrt(beta * beta + 4.0 * LA * zc / (1.0 + zc / LZ));
  if (kind < 0.5) return dir * 0.5 * (beta + root);
  // the lower arc: the arch itself, mirrored under the hole and squeezed to about half its height, so it is the
  // same gas as the top and runs into the disk at both ends. Not exact physics on purpose: the exact second
  // image stops short of the disk and reads as a separate ring.
  float th = 0.5 * (beta + root);
  vis = smoothstep(0.0, 0.1, dir.y) * 0.75;
  return vec2(dir.x, -dir.y) * mix(th, 2.72 + (th - 2.88) * 0.55, smoothstep(0.0, 0.45, dir.y));
}

void main() {
  float r0 = a_rp.x, phi0 = a_rp.y;
  float kind = a_misc.x, seed = a_misc.y, end = a_misc.w;
  bool gasStreak = kind < 1.5;
  // each streak drifts along its orbit around its home for a few seconds, fades out and starts again
  float life = mix(4.0, 7.0, fract(seed * 7.31));
  float u = fract(u_t / life + seed);
  float w0 = gasStreak ? 0.3 * pow(RIN / r0, 1.5) : 0.4;
  float phiH = gasStreak ? phi0 + (u - 0.5) * w0 * life : phi0 + w0 * u_t; // the angle at home
  // Collapse (u_sq 0 to 1): the gas falls to the inner edge, the outer gas first. Birth (u_over): the gas is
  // thrown out past its home and falls back. No streak leaves its own angle: they were placed for the arch and
  // the lower arc, and a disk that is turned as a whole loses both.
  float r = r0, w = w0, phi = phiH;
  if (gasStreak) {
    float p = smoothstep(0.0, 1.0, u_sq * 1.6 - 0.6 * (1.0 - clamp((r0 - RIN) / (ROUT - RIN), 0.0, 1.0)));
    r = mix(r0, RIN + 0.35 * fract(seed * 13.7), p) * (1.0 + u_over * (0.15 + 0.85 * fract(seed * 5.3)));
    w = 0.3 * pow(RIN / r, 1.5);
    phi = phi0 + (u - 0.5) * w * life;
  }
  float hgt = a_misc.z * r / r0;

  float vis, v2;
  vec2 P = img(r, phi, kind, hgt, vis);
  vec2 Q = img(r, phi - 0.012, kind, hgt, v2);
  // the thin ring at the edge of the hole leaves as a wave of light (u_ring is its size)
  if (!gasStreak) { float k = 1.0 + 2.62 * (u_ring - 1.0) / r; P *= k; Q *= k; }
  // intro: the disk grows outward from the hole
  vis *= 1.0 - smoothstep(u_grow * (ROUT + 3.0) - 3.0, u_grow * (ROUT + 3.0), r0);
  vec2 px = u_c + vec2(P.x, -P.y) * u_rs;
  vec2 vpx = vec2(P.x - Q.x, Q.y - P.y) / 0.012 * w * (1.0 + 0.4 * u_rate) * u_rs; // fast gas draws longer streaks
  float sp = length(vpx);
  vec2 dirpx = sp > 1e-3 ? vpx / sp : vec2(1.0, 0.0);
  float len = clamp(sp * 0.5, 16.0 * u_len, 56.0 * u_len);

  // the pointer pushes streaks away and turns them
  vec2 d = px - u_ptr;
  float dist = length(d);
  float f = u_energy * exp(-dist * dist / (u_prad * u_prad));
  float r1 = fract(seed * 91.7), r2 = fract(seed * 37.3) - 0.5;
  vec2 n = d / max(dist, 1.0);
  px += n * f * (24.0 + 120.0 * r1) + vec2(-n.y, n.x) * f * r2 * 150.0;
  float ang = f * r2 * 9.0, ca = cos(ang), sa = sin(ang);
  dirpx = vec2(ca * dirpx.x - sa * dirpx.y, sa * dirpx.x + ca * dirpx.y);
  px -= dirpx * len * end;

  vec2 clip = px / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  float t = clamp((r - RIN) / (ROUT - RIN), 0.0, 1.0);
  vec3 col = mix(vec3(1.0, 0.97, 0.82), vec3(1.0, 0.78, 0.44), smoothstep(0.0, 0.3, t));
  col = mix(col, vec3(1.0, 0.53, 0.06), smoothstep(0.26, 0.72, t));
  col = mix(col, vec3(0.62, 0.17, 0.04), smoothstep(0.7, 1.0, t));
  float glow = 0.45;
  if (!gasStreak) col = vec3(1.0, 0.95, 0.82);
  else {
    float c1 = fract(u_t / CYC);
    // read at home, so the clumps travel with their streaks through the collapse
    float g = mix(gas(r0, phiH, w0, c1 + 1.0), gas(r0, phiH, w0, fract(c1 + 0.5) + 1.0), abs(2.0 * c1 - 1.0));
    g = smoothstep(0.28, 0.72, g);
    col = mix(col * vec3(0.9, 0.62, 0.42), col, g);                      // thin gas is darker and redder
    glow = sin(PI * u) * (1.0 - 0.3 * cos(phi)) * (0.1 + 1.7 * g * g);   // the left side moves toward the viewer, so it is brighter
  }
  col = mix(col, vec3(0.72, 0.84, 1.0), u_heat * 0.7); // a new hole is blue-white at first
  float a = u_alpha * glow * vis * (14.0 / len) * (1.0 - end) * (gasStreak ? 1.0 : u_ringa);
  v_col = vec4(col * a, a);
}`;
const FRAG = 'precision mediump float; varying vec4 v_col; void main() { gl_FragColor = v_col; }';

// null when a shader does not compile on this device: the caller then leaves the still picture in place
function program(gl: WebGLRenderingContext) {
  const prog = gl.createProgram();
  if (!prog) return null;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('black hole:', gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
    gl.deleteShader(s); // freed together with the program
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

let cache: { n: number; p: Particles } | null = null; // built once per visit to the site, not on every return to the home page

// Every streak carries a fixed amount of light, so the same streaks on a larger hole look thin and dim. Above RS0
// (the hole radius, in pixels, that the look was tuned at) there are more streaks, and they are longer and brighter,
// so that every pixel gets the same light at any size. Below RS0 nothing changes.
const RS0 = 45;
const FMAX = 2; // at most this many times the streaks: each one costs memory and drawing time

export function startBlackHole() {
  onPage(({ intro }) => {
    const host = document.querySelector<HTMLElement>('[data-hole]');
    const cv = host?.querySelector<HTMLCanvasElement>('[data-hole-gl]');
    const bloom = host?.querySelector<HTMLCanvasElement>('[data-hole-bloom]');
    const halo = host?.querySelector<HTMLCanvasElement>('[data-hole-halo]');
    const axis = host?.querySelector<HTMLElement>('[data-hole-axis]');
    const node = host?.parentElement?.querySelector<HTMLElement>('.hero__node');
    const btn = host?.parentElement?.querySelector<HTMLElement>('[data-hole-collapse]');
    if (!host || !cv || !bloom || !halo || !axis || !node) return;
    // failIfMajorPerformanceCaveat: no context when the browser would draw on the processor; the still picture stays
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
    const bctx = bloom.getContext('2d'), hctx = halo.getContext('2d');
    if (!gl || gl.isContextLost() || !bctx || !hctx) return;
    const prog = program(gl);
    if (!prog) return;
    gl.useProgram(prog);
    const loc = (name: string) => gl.getUniformLocation(prog, 'u_' + name);
    const U = { t: loc('t'), inc: loc('inc'), rs: loc('rs'), energy: loc('energy'), prad: loc('prad'), alpha: loc('alpha'), grow: loc('grow'), len: loc('len'), sq: loc('sq'), over: loc('over'), rate: loc('rate'), ring: loc('ring'), ringa: loc('ringa'), heat: loc('heat'), seed: loc('seed'), res: loc('res'), c: loc('c'), ptr: loc('ptr') };

    // fewer streaks on phones and tablets
    const n0 = isTouch() ? 90000 : 180000;
    const buffers = ([['a_rp', 2], ['a_misc', 4]] as const).map(([name, size]) => {
      const at = gl.getAttribLocation(prog, name);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
      return buf;
    });
    let count = 0; // streaks in the buffers
    // never fewer than are loaded: a window that shrinks keeps its streaks, and they get dimmer instead (gain)
    const load = (n: number) => {
      if (count >= n) return;
      if (!cache || cache.n < n) cache = { n, p: buildParticles(n) };
      const P = cache.p;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]); gl.bufferData(gl.ARRAY_BUFFER, P.rp, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[1]); gl.bufferData(gl.ARRAY_BUFFER, P.misc, gl.STATIC_DRAW);
      count = P.count;
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    const still = prefersReducedMotion();
    const state = { grow: still ? 1 : 0 };
    const ptr = { x: -9999, y: -9999, tx: -9999, ty: -9999, ny: 0, energy: 0 };
    // the collapse, all at rest here: sq = how far the gas has fallen in, over = thrown out past home, rate = how
    // much faster time runs for the gas, hole = size of the hole, dim = light of everything, ring and ringa = size
    // and light of the wave, heat = blue-white tint, seed = which clumps of gas
    const fx = { sq: 0, over: 0, rate: 0, ring: 1, ringa: 1, heat: 0, seed: 0, hole: 1, dim: 1 };
    const FX = ['sq', 'over', 'rate', 'ring', 'ringa', 'heat', 'seed'] as const;
    let ahead = 0; // seconds the gas is ahead of the clock, from the fast time of the collapse
    let W = 0, H = 0, dpr = 1, rs = 38, cx = 0, cy = 0, inc = INC0, big = 1, gain = 1;
    let live = true, seen = true;

    const draw = (t: number) => {
      if (!live || !W || !H) return;
      gl.uniform1f(U.t, t);
      gl.uniform1f(U.inc, inc);
      gl.uniform1f(U.rs, rs * fx.hole);
      gl.uniform1f(U.energy, ptr.energy);
      gl.uniform1f(U.prad, rs * 3.4);
      gl.uniform1f(U.alpha, 0.2 * dpr * gain * fx.dim);
      gl.uniform1f(U.len, big * Math.max(0.08, fx.hole));
      for (const k of FX) gl.uniform1f(U[k], fx[k]);
      gl.uniform1f(U.grow, state.grow);
      gl.uniform2f(U.res, W, H);
      gl.uniform2f(U.c, cx, cy);
      gl.uniform2f(U.ptr, ptr.x, ptr.y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.LINES, 0, count * 2);
      // shortcut: the glow is two small blurred copies of the frame, move it into a shader pass if it costs too much
      bctx.clearRect(0, 0, bloom.width, bloom.height);
      bctx.drawImage(cv, 0, 0, bloom.width, bloom.height);
      hctx.clearRect(0, 0, halo.width, halo.height);
      hctx.drawImage(bloom, 0, 0, halo.width, halo.height);
    };

    const resize = () => {
      W = host.clientWidth; H = host.clientHeight;
      if (!W || !H) return;
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      bloom.width = Math.round(W / 4); bloom.height = Math.round(H / 4);
      halo.width = Math.round(W / 8); halo.height = Math.round(H / 8);
      // the centre and the size of the hole come from the page styles (.hero__axis), which also place the still picture
      const hb = host.getBoundingClientRect(), ab = axis.getBoundingClientRect();
      rs = ab.width || 16;
      cx = ab.left - hb.left;
      cy = ab.top - hb.top;
      host.style.setProperty('--cx', cx + 'px');
      host.style.setProperty('--cy', cy + 'px');
      host.style.setProperty('--sr', rs * 2.62 + 'px');
      big = Math.max(1, rs / RS0);
      load(Math.round(n0 * Math.min(FMAX, Math.ceil(big * 4) / 4))); // in steps of a quarter: dragging a window larger rebuilds a few times at most
      gain = (big * big * n0) / count; // light per pixel = streaks * light of one streak / area of the hole
      gl.viewport(0, 0, cv.width, cv.height);
      if (state.grow) draw(still ? 4 : gsap.ticker.time + ahead); // setting the canvas size clears it: draw again before the next paint
    };

    // Watchdog. The page scroll runs on this same ticker, so a hole that draws slowly makes the whole page stutter.
    // 12 frames at full size are timed to the end of the GPU work (readPixels waits for it). The first 4 do not count:
    // they also pay for frames that were still queued. Above 40 ms a frame on average, the still picture takes over.
    let timed = 0, cost = 0;
    const px = new Uint8Array(4);
    const tick = (time: number) => {
      if (!seen) return;
      const k = gsap.ticker.deltaRatio();
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, 0.16 * k);
      ptr.y += (ptr.ty - ptr.y) * Math.min(1, 0.16 * k);
      ptr.energy *= Math.pow(0.955, k);
      inc += (INC0 + ptr.ny * 0.03 + 0.012 * Math.sin(time / 4.2) - inc) * Math.min(1, 0.05 * k);
      ahead += (fx.rate * k) / 60;
      if (seq?.isActive()) host.style.setProperty('--sr', rs * fx.hole * 2.62 + 'px'); // the dark centre and the glow follow the hole
      const t0 = performance.now();
      draw(time + ahead);
      if (live && timed < 12 && state.grow === 1) {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (++timed > 4) cost += performance.now() - t0;
        if (timed === 12 && cost > 8 * 40) onLost();
      }
    };
    const move = (x: number, y: number) => {
      if (!seen) return;
      const b = host.getBoundingClientRect();
      x -= b.left; y -= b.top;
      if (ptr.tx < -9000) { ptr.x = x; ptr.y = y; }
      else ptr.energy = Math.min(1, ptr.energy + Math.hypot(x - ptr.tx, y - ptr.ty) * 0.006);
      ptr.tx = x; ptr.ty = y;
      ptr.ny = Math.max(-1, Math.min(1, (y - cy) / (H * 0.5)));
    };
    const onPointer = (e: PointerEvent) => move(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
    // One press. Hunger: the disk falls in and spins up. Squeeze: the hole shrinks to a point. A short dark.
    // Then a flash, a wave of light, and the gas is thrown out and winds into a new disk.
    let seq: gsap.core.Timeline | null = null;
    const play = () => {
      if (!live || state.grow < 1 || seq?.isActive()) return;
      btn?.classList.add('is-used'); // the note has done its work
      const hb = host.getBoundingClientRect(), nb = node.getBoundingClientRect();
      const reach = Math.hypot(nb.left + nb.width / 2 - hb.left - cx, nb.top + nb.height / 2 - hb.top - cy); // from the hole to the wire's first node
      let hit = false;
      seq = gsap.timeline()
        .to(fx, { sq: 1, rate: 7, duration: 1.7, ease: 'power2.in' }, 0)
        .to(fx, { hole: 0.012, duration: 0.9, ease: 'power3.in' }, 1.45)
        .to(fx, { dim: 0, duration: 0.2, ease: 'none' }, 2.15)
        .set(fx, { seed: fx.seed + 1, rate: 5, heat: 1 }, 2.45)
        .to(fx, { dim: 1, duration: 0.12, ease: 'none' }, 2.7)
        .to(fx, { hole: 1, duration: 0.8, ease: ease.out }, 2.7)
        .to(fx, { over: 1, duration: 0.5, ease: ease.out }, 2.7)
        .to(fx, { sq: 0, rate: 0, duration: 2.6, ease: ease.soft }, 2.7)
        .to(fx, { over: 0, duration: 2.4, ease: 'power2.inOut' }, 3.2)
        .to(fx, { heat: 0, duration: 2.8, ease: 'power1.out' }, 2.8)
        .to(fx, {
          ring: 30, duration: 1.3, ease: 'power2.out',
          onUpdate: () => {
            if (hit || 2.62 * fx.ring * fx.hole * rs < reach) return;
            hit = true; // the wave has reached the node: it answers, and motion/wire.ts sends a pulse down the wire
            gsap.fromTo(node, { scale: 2.4 }, { scale: 1, duration: 0.9, ease: ease.soft });
            dispatchEvent(new Event('hole-wave'));
          },
        }, 2.72)
        .to(fx, { ringa: 9, duration: 0.3, ease: 'none' }, 2.72) // a larger ring is thinner: more light keeps it visible
        .to(fx, { ringa: 0, duration: 1, ease: 'power1.in' }, 3.02)
        .set(fx, { ring: 1 }, 4.1)
        .to(fx, { ringa: 1, duration: 0.8, ease: 'none' }, 4.1) // the thin ring at the hole's edge comes back
        .add(() => host.style.setProperty('--sr', rs * 2.62 + 'px'));
    };
    const onLost = () => {
      live = false;
      seq?.kill();
      bctx.clearRect(0, 0, bloom.width, bloom.height);
      hctx.clearRect(0, 0, halo.width, halo.height);
      host.classList.remove('is-live'); // the still picture comes back
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }); // the newest entry is the current state
    io.observe(host);
    cv.addEventListener('webglcontextlost', onLost);
    host.classList.add('is-live'); // hides the still picture; set here, in the same task as boot, so it never flashes
    resize();
    if (!still) {
      gsap.set(node, { scale: 0 });
      intro.to(state, { grow: 1, duration: 1.6, ease: ease.soft }, 0);
      intro.to(node, { scale: 1, duration: 0.6, ease: ease.out }, 1.4);
      gsap.ticker.add(tick);
      addEventListener('pointermove', onPointer, { passive: true });
      addEventListener('touchmove', onTouch, { passive: true });
      btn?.addEventListener('click', play);
      intro.add(() => btn?.classList.add('is-ready'), 2.6); // the note appears once the disk is there
    }

    return () => {
      live = false;
      gsap.ticker.remove(tick);
      removeEventListener('pointermove', onPointer);
      removeEventListener('touchmove', onTouch);
      btn?.removeEventListener('click', play);
      btn?.classList.remove('is-ready', 'is-used');
      seq?.kill();
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener('webglcontextlost', onLost);
      host.classList.remove('is-live');
      // Free the GPU memory but keep the context alive: the engine can start this page again on the same canvas
      // (React strict mode does it in development), and a context that was forced lost cannot draw again.
      gl.clear(gl.COLOR_BUFFER_BIT);
      bctx.clearRect(0, 0, bloom.width, bloom.height);
      hctx.clearRect(0, 0, halo.width, halo.height);
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(prog);
    };
  });
}
