// The night sky behind a page. motion/sky.ts paints the dim stars and the galaxies into the canvas and adds the
// few bright stars to the second layer. Each page has its own pattern of stars and galaxies.
// Without JavaScript it stays empty and the page is plain dark.
export default function Sky({ pattern }: { pattern: 'home' | 'projects' }) {
  return (
    <div className="sky" data-sky={pattern} aria-hidden="true">
      <canvas className="sky__far" />
      <div className="sky__near" />
    </div>
  );
}
