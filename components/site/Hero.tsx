import Clock from './Clock';

const ROLES = [
  'Full stack engineer',
  'Python & FastAPI backends',
  'Flutter mobile apps',
  'Next.js & React',
  'AI/ML pipelines',
  'AWS serverless & automation',
];

export default function Hero() {
  return (
    <>
      <section className="hero fw hue-orange" aria-labelledby="hero-name">
        {/* The black hole. motion/blackhole.ts draws it; without WebGL the still picture behind it shows (site.css). */}
        <div
          className="hero__hole"
          data-hole
          role="img"
          aria-label="A black hole drawn with small streaks of light. A thin bright disk crosses the page from left to right. Behind the dark centre the disk is bent into an arch above and a smaller arch below."
        >
          <canvas className="hero__gl" data-hole-gl aria-hidden="true" />
          <canvas className="hero__glow hero__glow--bloom" data-hole-bloom aria-hidden="true" />
          <canvas className="hero__glow hero__glow--halo" data-hole-halo aria-hidden="true" />
          {/* Marks the centre and the size of the hole. site.css places it; the driver and the still picture follow it. */}
          <span className="hero__axis" data-hole-axis />
        </div>
        {/* Over the hole: one press plays the collapse and the birth of a new hole (motion/blackhole.ts).
            site.css shows it only while the hole is drawn live. The note sits in the dark centre. */}
        <button
          type="button"
          className="hero__collapse"
          data-hole-collapse
          aria-label="Collapse the black hole and form a new one"
          title="Press to collapse the black hole"
        >
          <span className="hero__hint" aria-hidden="true">Press to collapse</span>
        </button>

        {/* Two stacks that start at the same height. Left: the claim, and who, right under it. */}
        <div className="hero__who">
          <p className="hero__claim">
            {/* The wire starts beside the first line of the text. A bend, so the wire draws no node under this square. */}
            <span className="wire-pt wire-pt--r hero__node" data-wire="bend" aria-hidden="true" />
            You have an idea.{' '}<br />I engineer it to <span className="grad-text">production.</span>
          </p>
          <div className="hero__where">
            <h1 id="hero-name" className="hero__me">Sanjeev Singh</h1>
            <span>Software Development Engineer II at AlignTogether</span>
            <span>Bhopal, India, <Clock /> IST</span>
          </div>
        </div>

        {/* Right: what I build, and the two things a visitor comes to do, on the first screen. */}
        <div className="hero__what">
          <ul className="hero__roles" aria-label="What I build">
            {ROLES.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <div className="hero__actions">
            <a className="btn btn--solid" href="/resume">
              <span className="btn__fill" aria-hidden="true" />
              <span className="btn__label">View CV</span>
              <span className="btn__arrow" aria-hidden="true">→</span>
            </a>
            <a className="btn" href="mailto:me.sanjeevks@gmail.com">
              <span className="btn__fill" aria-hidden="true" />
              <span className="btn__label">Email me</span>
              <span className="btn__arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <span className="wire-pt wire-pt--r wire-pt--edge wire-pt--bottom" data-wire="bend" data-route="h" />
      </section>

      <section className="intro fw hue-core" aria-label="About">
        <span className="wire-pt wire-pt--r wire-pt--gap" data-wire="bend" />
        <span className="wire-pt wire-pt--r wire-pt--first" data-wire="node" />
        <p className="intro__text" data-split="lines">
          I&apos;m a software engineer who takes products from first commit to production:{' '}
          <span className="ink-pink">real-time chat apps on the stores</span>,{' '}
          <span className="ink-cyan">serverless cloud backends</span>, and{' '}
          <span className="ink-green">ML-powered pipelines</span>. Fast, reliable, and finished to the last detail.
        </p>
      </section>
    </>
  );
}
