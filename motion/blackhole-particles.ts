// Particles of the hero black hole (motion/blackhole.ts draws them). Pure maths, no DOM.
// Every particle is one short streak of light on an orbit of the disk. Units: 1 = the radius of the hole.
// A particle is stored where it sits on the disk (radius r, angle phi); the vertex shader bends the far half
// of the disk around the hole. Here the same bend is run backwards: pick a point on screen, find where on the
// disk it comes from, keep it where the disk is bright. That gives an even grain on screen.

export const RIN = 3.2;    // inner edge of the disk
export const ROUT = 22;    // outer edge
export const LA = 3.95;    // lens strength
export const LZ = 5.5;     // depth at which the lens strength levels off
export const INC0 = 0.045; // tilt of the disk toward the viewer, radians (almost edge-on)
const YMAX = 5.2;          // half height of the sampled screen area

// two vertices per particle (head, tail): rp = [r, phi], misc = [kind, seed, height, end]
// kind 0: the disk and the arch above the hole, 1: the lower arc, 2: the thin ring at the edge of the hole
export type Particles = { rp: Float32Array; misc: Float32Array; count: number };

const len = (x: number, y: number) => Math.sqrt(x * x + y * y); // Math.hypot is several times slower, and this runs a million times
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 0.87;

// how bright the disk is at radius r: a sharp inner edge and a slow fade (env), times rings of dense and thin gas
const env = (r: number) => (r > RIN && r < ROUT ? smooth(RIN, RIN + 0.5, r) * Math.pow(RIN / r, 1.1) * (1 - smooth(ROUT * 0.78, ROUT, r)) : 0);
const emis = (r: number) => env(r) * (0.18 + 0.82 * Math.pow(0.6 * noise(r * 2.3) + 0.4 * noise(r * 7.1 + 13), 1.4));

// env and emis cost powers and sines and are needed about a million times, so the builder reads them from tables
const TN = 4096;
const table = (f: (r: number) => number) => Float32Array.from({ length: TN + 2 }, (_, i) => f(RIN + (i / TN) * (ROUT - RIN)));
const read = (t: Float32Array, r: number) => {
  const x = ((r - RIN) / (ROUT - RIN)) * TN, i = x | 0;
  return x > 0 && x < TN ? t[i] + (t[i + 1] - t[i]) * (x - i) : 0;
};

const CW = 0.25, CH = 0.1; // cell size of the sampling grid, in hole radii
const NX = Math.ceil((2 * ROUT) / CW), NY = Math.ceil((2 * YMAX) / CH);

export function buildParticles(N: number): Particles {
  const rp = new Float32Array(N * 4), misc = new Float32Array(N * 8);
  const sinI = Math.sin(INC0), cosI = Math.cos(INC0);
  const dev = process.env.NODE_ENV !== 'production';
  const envT = table(env), emisT = table(emis);
  let n = 0, checks = 0, over = 0, tries = 0;
  // self-check: the same formula as img() in the shader must give back the screen radius the inverse started from
  const check = (r: number, phi: number, th: number) => {
    if (!dev || checks++ >= 400) return;
    const beta = r * len(Math.cos(phi), Math.sin(phi) * sinI), z = Math.max(0, r * Math.sin(phi) * cosI);
    console.assert(Math.abs(0.5 * (beta + Math.sqrt(beta * beta + 4 * LA * z / (1 + z / LZ))) - th) < 1e-3, 'black hole: lens inverse is wrong', r, phi, th);
  };
  const push = (r: number, phi: number, kind: number) => {
    const seed = Math.random(), hgt = kind === 2 ? 0 : gauss() * 0.012 * r;
    for (let e = 0; e < 2; e++) {
      const i = n * 2 + e;
      rp[i * 2] = r; rp[i * 2 + 1] = phi;
      misc[i * 4] = kind; misc[i * 4 + 1] = seed; misc[i * 4 + 2] = hgt; misc[i * 4 + 3] = e;
    }
    n++;
  };
  // The radius on the disk that a point of the screen shows; its angle goes to phi. 0 inside the shadow of the hole.
  let phi = 0;
  const radius = (X: number, Y: number) => {
    if (Y < 0) { phi = Math.atan2(Y / sinI, X); return len(X, Y / sinI); } // the near half, seen directly
    const th = len(X, Y);
    if (th < 2.6) return 0;
    // the far half, bent by the hole. (cp, sp) = cos and sin of phi, taken from the same triangle as phi
    const q = len(X * sinI, Y), cp = (X * sinI) / q, sp = Y / q;
    phi = Math.atan2(Y, X * sinI);
    const b = len(cp, sp * sinI), s = sp * cosI;
    const a2 = th * b * s, a1 = th * b * LZ + LA * s * LZ - th * th * s;
    return 2 * th * th * LZ / (a1 + Math.sqrt(a1 * a1 + 4 * a2 * th * th * LZ));
  };

  // Most of the screen area shows no disk at all, so picking points over the whole area throws nearly all of them
  // away (it took seconds). A coarse grid records how bright each cell can be; cells are then picked in proportion
  // to that, and a point in a cell is kept with probability brightness / cell brightness. Same result, far fewer tries.
  const raw = new Float32Array(NX * NY), top = new Float32Array(NX * NY), cum = new Float64Array(NX * NY);
  for (let c = 0; c < NX * NY; c++) {
    let m = 0;
    for (let k = 0; k < 9; k++) m = Math.max(m, read(envT, radius(-ROUT + ((c % NX) + (k % 3) / 2) * CW, -YMAX + (((c / NX) | 0) + ((k / 3) | 0) / 2) * CH)));
    raw[c] = m;
  }
  let sum = 0;
  for (let c = 0; c < NX * NY; c++) {
    // the brightest of the cell and its neighbours, so a thin bright edge between the sample points is not missed
    const i = c % NX, j = (c / NX) | 0;
    let m = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (i + di >= 0 && i + di < NX && j + dj >= 0 && j + dj < NY) m = Math.max(m, raw[c + dj * NX + di]);
    }
    top[c] = m; sum += m; cum[c] = sum;
  }

  // the thin ring of light at the edge of the hole
  for (let k = 0; k < N * 0.012; k++) push(2.62 + gauss() * 0.04, Math.random() * 6.2832, 2);
  for (let guard = 0; n < N && guard < 2e7; guard++) {
    const u = Math.random() * sum;
    let c = 0, hi = NX * NY - 1;
    while (c < hi) { const m = (c + hi) >> 1; if (cum[m] <= u) c = m + 1; else hi = m; }
    const X = -ROUT + ((c % NX) + Math.random()) * CW, Y = -YMAX + (((c / NX) | 0) + Math.random()) * CH;
    const r = radius(X, Y), e = read(emisT, r) / top[c];
    if (dev) { tries++; if (e > 1) over++; }
    if (Y < 0) { if (Math.random() < e) push(r, phi, 0); continue; }
    const th = len(X, Y);
    if (Math.random() < e) { check(r, phi, th); push(r, phi, 0); }
    // the lower arc is made of the same gas as the arch, the shader draws it mirrored
    if (n < N && Math.random() < e * 0.5 * smooth(0.03, 0.3, Y / th)) push(r, phi, 1);
  }
  if (dev) {
    console.assert(n > 1000, 'black hole: too few particles', n);
    console.assert(over < tries * 0.005, 'black hole: the sampling grid is not an upper limit', over, tries);
  }
  return { rp, misc, count: n };
}
