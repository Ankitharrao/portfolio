// An endless row of large words. Pauses on hover; stops under reduced motion.
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden} className="marquee-track flex shrink-0 items-center gap-10 pr-10">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-10 whitespace-nowrap">
          <span className="font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-none text-ivory/85 transition-colors duration-300 hover:text-accent">
            {t}
          </span>
          <span aria-hidden className="size-2 rounded-full bg-accent/70" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee group overflow-hidden border-y border-line py-8" aria-label="Technologies I've used in these projects">
      <div className="flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
