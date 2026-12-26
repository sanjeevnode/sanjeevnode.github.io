// The night sky behind a page: many dim stars with a little colour, a faint haze and a few far galaxies,
// painted once per window size into one fixed canvas. Every page with a sky has its own pattern (SKIES). A handful of brighter stars are small elements: they
// twinkle (site.css) and drift a little with the scroll, which gives the sky its depth. Nothing is drawn per frame.
import { gsap } from 'gsap';
import { onPage, onScroll, prefersReducedMotion } from '@/engine';

// The same sky on every visit: a small seeded generator in place of Math.random.
const rng = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const TINT = ['255,255,255', '255,236,208', '208,224,255', '255,214,170']; // white, warm, cool, amber
// One pattern per page, named by data-sky on the element. seed: where the stars fall.
// galaxies: x and y as parts of the window, radius in px on a 1440 px wide window, turn in radians, flatness.
// haze: x, y, size as a part of the window, colour.
type Pattern = { seed: number; galaxies: readonly (readonly [number, number, number, number, number])[]; haze: readonly (readonly [number, number, number, string])[] };
const SKIES: Record<string, Pattern> = {
  // the galaxies stay away from the black hole and from the hero text
  home: {
    seed: 7,
    galaxies: [[0.12, 0.14, 74, 0.5, 0.42], [0.9, 0.62, 48, -0.9, 0.55], [0.42, 0.9, 60, 2.3, 0.32]],
    haze: [[0.2, 0.25, 0.7, '70,90,160'], [0.85, 0.6, 0.6, '120,70,140'], [0.5, 1.05, 0.7, '40,110,120']],
  },
  // one large galaxy top right, away from the page title; the haze is warmer, like the page's pink
  projects: {
    seed: 23,
    galaxies: [[0.84, 0.2, 96, -0.45, 0.36], [0.07, 0.6, 42, 1.2, 0.6], [0.6, 0.9, 54, 0.25, 0.28]],
    haze: [[0.82, 0.18, 0.7, '140,70,150'], [0.12, 0.7, 0.6, '60,80,170'], [0.55, 1.08, 0.6, '150,80,110']],
  },
};

export function startSky() {
  onPage(() => {
    const host = document.querySelector<HTMLElement>('[data-sky]');
    const far = host?.querySelector('canvas');
    const near = host?.querySelector<HTMLElement>('.sky__near');
    const ctx = far?.getContext('2d');
    if (!host || !far || !near || !ctx) return;
    document.documentElement.classList.add('has-sky'); // site.css: the body gives way, so the sky shows behind the page
    const sky = SKIES[host.dataset.sky || ''] ?? SKIES.home;

    const paint = () => {
      const W = host.clientWidth, H = host.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.5); // shortcut: capped to save memory, raise it if the stars look soft on a sharp screen
      far.width = Math.round(W * dpr); far.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const R = rng(sky.seed);
      const k = Math.max(0.6, Math.min(1.6, W / 1440)); // the galaxies follow the window size a little

      // haze: three very faint clouds of colour, so the black has depth
      for (const [x, y, rad, c] of sky.haze) {
        const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, rad * Math.max(W, H));
        g.addColorStop(0, `rgba(${c},0.07)`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // stars: most are very dim, a few are brighter
      const n = Math.round((W * H) / 900);
      for (let i = 0; i < n; i++) {
        const b = Math.pow(R(), 3.2);
        ctx.fillStyle = `rgba(${TINT[(R() * R() * 4) | 0]},${0.1 + 0.6 * b})`;
        ctx.beginPath();
        ctx.arc(R() * W, R() * H, 0.35 + 0.75 * b, 0, 6.2832);
        ctx.fill();
      }
      // galaxies: a warm core, a cool halo, two arms of small stars
      for (const [gx, gy, gr, turn, flat] of sky.galaxies.slice(0, W < 768 ? 2 : 3)) {
        const rad = gr * k;
        ctx.save();
        ctx.translate(gx * W, gy * H);
        ctx.rotate(turn);
        ctx.scale(1, flat);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
        g.addColorStop(0, 'rgba(255,240,215,0.5)');
        g.addColorStop(0.12, 'rgba(255,226,190,0.16)');
        g.addColorStop(0.5, 'rgba(170,190,255,0.045)');
        g.addColorStop(1, 'rgba(150,170,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, 6.2832);
        ctx.fill();
        for (let i = 0, m = Math.round(rad * 9); i < m; i++) {
          const t = Math.pow(R(), 0.6), a = (i % 2) * Math.PI + t * 7.5 + (R() - 0.5) * (0.5 + t), d = rad * (0.08 + 0.92 * t) * (0.9 + 0.2 * R());
          ctx.fillStyle = `rgba(${t < 0.35 ? '255,232,200' : '190,208,255'},${(0.34 * (1 - t) + 0.05) * R()})`;
          ctx.fillRect(d * Math.cos(a), d * Math.sin(a), 1, 1 / flat);
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';

      // the bright stars: about one per 300 x 300 px
      const B = rng(sky.seed + 12);
      near.replaceChildren(...Array.from({ length: Math.round((W * H) / 90000) }, () => {
        const s = document.createElement('i');
        s.style.cssText = `left:${(B() * 100).toFixed(2)}%;top:${(B() * 100).toFixed(2)}%;--s:${(1.2 + 1.3 * B()).toFixed(1)}px;--o:${(0.5 + 0.4 * B()).toFixed(2)};--d:${(2.5 + 4 * B()).toFixed(1)}s;--w:${(-6 * B()).toFixed(1)}s;--c:rgb(${TINT[(B() * 3) | 0]})`;
        return s;
      }));
      if (process.env.NODE_ENV !== 'production') console.assert(n > 0 && near.childElementCount > 0, 'sky: nothing was painted', W, H);
    };

    paint();
    let pending: gsap.core.Tween | null = null;
    const ro = new ResizeObserver(() => { pending?.kill(); pending = gsap.delayedCall(0.15, paint); });
    ro.observe(host);
    // the near stars move a little against the far ones (the layer is 15% taller than the window)
    const off = prefersReducedMotion() ? null : onScroll(({ y }) => { near.style.translate = `0 ${-Math.min(host.clientHeight * 0.15, y * 0.03)}px`; });

    return () => {
      ro.disconnect();
      pending?.kill();
      off?.();
      document.documentElement.classList.remove('has-sky');
    };
  });
}
