import { ExperienceInput, ExperienceProject } from '@/app/types/experience';
import SectionHead from './SectionHead';

// Only flagged systems are listed on the homepage. Nothing flagged (older DB docs) -> the first six.
function featuredOf(systems: ExperienceProject[]): ExperienceProject[] {
  const flagged = systems.filter((s) => s.featured);
  return flagged.length > 0 ? flagged : systems.slice(0, 6);
}

function Row({ p }: { p: ExperienceProject }) {
  return (
    <li className="row">
      <span className="wire-pt wire-pt--l wire-pt--row" data-wire="tick" />
      <details>
        <summary>
          <span className="row__title">{p.title}</span>
          <span className="row__lede">{p.description[0]}</span>
          <span className="row__tech">{p.technologies.slice(0, 3).join(', ')}</span>
          <span className="row__toggle" aria-hidden="true" />
        </summary>
        <div className="row__body">
          <ul>
            {p.description.slice(1).map((d) => <li key={d}>{d}</li>)}
          </ul>
          <p className="row__stack">{p.technologies.join(', ')}</p>
          {p.link && (
            <a className="link" href={p.link} target="_blank" rel="noopener noreferrer">
              Visit {p.title}
            </a>
          )}
        </div>
      </details>
    </li>
  );
}

// `cv`: the same rows on the CV page, where every system is listed and the section is called Experience.
export default function Systems({ jobs, cv = false }: { jobs: ExperienceInput[]; cv?: boolean }) {
  const id = cv ? 'experience' : 'systems';
  return (
    <section id={id} className="sec hue-green" data-spy={cv ? undefined : ''} aria-labelledby={`${id}-title`}>
      <SectionHead
        id={id}
        rail="l"
        stop={`${jobs.reduce((n, j) => n + j.projects.length, 0)} systems shipped`}
        title={cv ? 'Experience' : 'Systems in production'}
        note={cv ? 'Open a row for what the system does and how it was made.' : 'Each row is a system I built and shipped at work. Open one for what it does and how it was made.'}
      />

      {jobs.map((job) => {
        const shown = cv ? job.projects : featuredOf(job.projects);
        const rest = job.projects.filter((p) => !shown.includes(p));
        return (
          <div className="job" key={job.company}>
            <div className="job__head fw">
              <span className="wire-pt wire-pt--l wire-pt--mid" data-wire="node" />
              <h3 className="job__company" data-split="lines">{job.company}</h3>
              <p className="job__meta" data-reveal="fade">
                <span>{job.title}</span>
                <span className="tabular">{job.period.replace(/\s*[–-]\s*/, ' to ')}</span>
                <span>{job.location}</span>
              </p>
            </div>

            <ul className="rows">
              {shown.map((p) => <Row key={p.title} p={p} />)}
            </ul>
            {/* the systems that are not listed: one press opens them, without JavaScript too */}
            {rest.length > 0 && (
              <details className="more">
                <summary className="btn">
                  <span className="btn__fill" aria-hidden="true" />
                  <span className="btn__label">
                    <span className="more__show">Show {rest.length} more systems</span>
                    <span className="more__hide">Show fewer systems</span>
                  </span>
                  <span className="btn__arrow more__sign" aria-hidden="true" />
                </summary>
                <ul className="rows">
                  {rest.map((p) => <Row key={p.title} p={p} />)}
                </ul>
              </details>
            )}
          </div>
        );
      })}
    </section>
  );
}
