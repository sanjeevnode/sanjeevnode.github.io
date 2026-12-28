import { EducationInput } from '@/app/types/education';
import SectionHead from './SectionHead';

// The newest qualification gets the full row. The earlier ones (school) are one quiet line under it.
export default function Education({ items }: { items: EducationInput[] }) {
  const lastYear = (e: EducationInput) => (e.period.match(/\d{4}/g) ?? [e.period]).pop();
  return (
    <section id="education" className="sec sec--last hue-orange" aria-labelledby="education-title">
      <SectionHead id="education" rail="r" stop={`${items.length} qualifications`} title="Education" />
      <ol className="edu">
        {items.slice(0, 1).map((e) => {
          const years = e.period.match(/\d{4}/g) ?? [e.period];
          return (
            <li className="edu__row fw" key={e.degree}>
              <span className="wire-pt wire-pt--r wire-pt--first" data-wire="tick" />
              <p className="edu__year" data-reveal="clip">
                <span className="tabular">{years[years.length - 1]}</span>
                {years.length > 1 && <span className="edu__span">from {years[0]}</span>}
              </p>
              <div className="edu__what" data-reveal="up">
                <h3>{e.degree}</h3>
                <p className="edu__where">{e.institution}</p>
              </div>
              <p className="edu__desc" data-reveal="fade">{e.description}</p>
            </li>
          );
        })}
      </ol>
      {items.length > 1 && (
        <p className="edu__earlier fw" data-reveal="fade">
          <span>Before that: {items.slice(1).map((e) => `${e.degree}, ${e.institution}, ${lastYear(e)}.`).join(' ')}</span>
        </p>
      )}
      <span className="wire-pt wire-pt--edge-r wire-pt--end" data-wire="node" />
    </section>
  );
}
