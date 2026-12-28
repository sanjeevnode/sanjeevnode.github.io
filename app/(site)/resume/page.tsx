import type { Metadata } from 'next';
import { getExperiences } from '@/app/actions/experience.action';
import { getSkillGroups } from '@/app/actions/skill.action';
import { getEducations } from '@/app/actions/education.action';
import { defaultExperience } from '@/app/types/experience';
import { defaultSkillGroups } from '@/app/types/skill';
import { defaultEducation } from '@/app/types/education';
import Wire from '@/components/site/Wire';
import Systems from '@/components/site/Systems';
import SectionHead from '@/components/site/SectionHead';
import Education from '@/components/site/Education';
import { load } from '../content';

// The PDF lives in public/. Update this when a new build is dropped in.
const RESUME_FILE = '/sanjeev_1_resume.pdf';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'CV | Sanjeev Singh',
  description: 'CV of Sanjeev Singh, Software Development Engineer II: experience, skills and education, with the PDF to download.',
  // The PDF carries a phone number and email: shareable by link, but kept out
  // of search results so the contact details are not crawled and archived.
  robots: { index: false, follow: false },
};

// The CV as a page of the site: the same content the homepage shows (every system, not only the listed ones),
// so it reads on a phone too. The PDF stays one press away.
export default async function ResumePage() {
  const [jobs, groups, education] = await Promise.all([
    load(() => getExperiences(), defaultExperience),
    load(() => getSkillGroups(), defaultSkillGroups),
    load(() => getEducations(), defaultEducation),
  ]);

  return (
    <div className="wire-host resume hue-orange" data-wire-host>
      <Wire />
      <header className="resume__head fw">
        <h1 className="resume__title grad-text">CV</h1>
        <p className="resume__note" data-reveal="fade" data-intro>
          Software Development Engineer II at AlignTogether, Bhopal. Read it here or take the PDF with you.
        </p>
        <div className="resume__actions" data-reveal="fade" data-intro data-delay="0.15">
          <a className="btn btn--solid" href={RESUME_FILE} download>
            <span className="btn__fill" aria-hidden="true" />
            <span className="btn__label">Download PDF</span>
            <span className="btn__arrow" aria-hidden="true">↓</span>
          </a>
          <a className="btn" href={RESUME_FILE} target="_blank" rel="noopener noreferrer">
            <span className="btn__fill" aria-hidden="true" />
            <span className="btn__label">Open PDF in new tab</span>
            <span className="btn__arrow" aria-hidden="true">{'↗︎'}</span>
          </a>
        </div>
      </header>

      <Systems jobs={jobs} cv />

      <section id="skills" className="sec hue-cyan" aria-labelledby="skills-title">
        <SectionHead id="skills" rail="r" stop={`${groups.reduce((n, g) => n + g.skills.length, 0)} in use`} title="Skills" />
        <dl className="skills fw">
          {groups.map((g) => (
            <div className="skills__row" key={g.category}>
              <dt>{g.category}</dt>
              <dd>{g.skills.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Education items={education} />
    </div>
  );
}
