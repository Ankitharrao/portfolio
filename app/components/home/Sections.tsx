import { ArrowRight, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { TiltCard } from "~/components/effects/TiltCard";
import { ExternalLink, SectionLabel, SourceTag } from "~/components/ui/primitives";
import { about, aboutFacts, profile, recognition } from "~/content/profile";
import { archive, otherProjects } from "~/content/projects";

/** Shared section frame: margin label in columns 1–2, content from column 3. */
function Frame({
  id,
  index,
  label,
  title,
  children,
}: {
  id: string;
  index: string;
  label: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="wrap border-t border-line py-20 lg:py-28">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 lg:col-span-2">
          <SectionLabel index={index}>{label}</SectionLabel>
        </div>
        <div className="col-span-12 mt-4 lg:col-span-10 lg:mt-0">
          <h2 id={`${id}-title`} className="max-w-[16ch] text-section tracking-[-0.035em]">
            {title}
          </h2>
          <div className="mt-12">{children}</div>
        </div>
      </div>
    </section>
  );
}

const alsoBuiltCta: Record<string, string> = {
  voicebloom: "Try the talking cards",
  freelock: "See the state machine",
};

export function AlsoBuilt() {
  return (
    <Frame id="also-built" index="02" label="Also built" title={<>Smaller <em className="text-accent">projects.</em></>}>
      <div className="grid max-w-5xl gap-6 md:grid-cols-2">
        {otherProjects.map((p) => (
          <TiltCard key={p.slug} max={5} className="h-full">
            <Link
              to={`/work/${p.slug}`}
              data-cursor="View"
              className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6 transition-colors duration-200 hover:border-line-strong sm:p-10"
            >
              <span className="label">{p.kicker}</span>
              <h3 className="mt-4 text-4xl tracking-[-0.03em] sm:text-5xl">{p.title}</h3>
              <p className="mt-4 flex-1 text-lg text-mist">{p.summary}</p>
              <p className="mt-6 inline-flex items-center gap-2 text-[0.9375rem] text-accent">
                {alsoBuiltCta[p.slug] ?? "Read the case study"}
                <ArrowRight className="size-4" aria-hidden />
              </p>
            </Link>
          </TiltCard>
        ))}
      </div>

      <ul className="mt-10 max-w-5xl divide-y divide-line border-y border-line">
        {archive.map((a) => (
          <li key={a.title} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-6">
            <span className="font-mono text-xs text-mist tabular-nums">{a.year}</span>
            <span className="font-medium">{a.title}</span>
            <span className="flex-1 text-sm text-mist">{a.detail}</span>
            <ExternalLink href={a.href} className="text-sm text-mist hover:text-ivory">
              Code
            </ExternalLink>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function About() {
  return (
    <Frame id="about" index="03" label="About" title={<>Backend first, with the reasoning <em className="text-accent">written down.</em></>}>
      <div className="grid gap-12 xl:grid-cols-[minmax(0,38rem)_1fr] xl:gap-16">
        <div className="prose-body max-w-[62ch] text-[1.125rem] text-ivory/90">
          {about.map((p) => (
            <p key={p.slice(0, 20)}>{p}</p>
          ))}
        </div>
        <dl className="grid content-start gap-8 sm:grid-cols-3 xl:grid-cols-1">
          {aboutFacts.map((f) => (
            <div key={f.value} className="border-l border-line-strong pl-4">
              <dt className="font-display text-4xl leading-none">{f.value}</dt>
              <dd className="mt-2 text-sm text-mist">
                {f.href ? (
                  <a href={f.href} target="_blank" rel="noreferrer" className="link-quiet hover:text-ivory">
                    {f.label}
                  </a>
                ) : (
                  f.label
                )}
              </dd>
              <dd className="mt-2">
                <SourceTag source={f.source} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Frame>
  );
}

export function Recognition() {
  return (
    <Frame id="recognition" index="04" label="Recognition" title="Recognition.">
      <ul className="max-w-4xl divide-y divide-line border-y border-line">
        {recognition.map((r) => (
          <li key={r.title} className="grid gap-2 py-6 sm:grid-cols-[5rem_1fr] sm:gap-6">
            <span className="font-mono text-sm text-mist tabular-nums">{r.year}</span>
            <div>
              <h3 className="font-sans text-lg font-medium tracking-normal">
                {"href" in r && r.href ? (
                  <Link to={r.href} className="link-draw">
                    {r.title}
                  </Link>
                ) : (
                  r.title
                )}
              </h3>
              <p className="mt-1.5 max-w-[64ch] text-sm text-mist">{r.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <Frame id="contact" index="05" label="Contact" title={<>Let's <em className="text-accent">talk.</em></>}>
      <p className="max-w-[52ch] text-lg text-mist">
        I'm looking for software engineering internships now, and full-time roles from 2027. Email is the best way to
        reach me.
      </p>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
        <a
          href={`mailto:${profile.email}`}
          className="link-draw break-all font-display text-[clamp(1.75rem,5vw,4rem)] leading-none"
        >
          {profile.email}
        </a>
        <button
          type="button"
          onClick={copy}
          className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-mist transition-colors duration-200 hover:border-accent hover:text-ivory"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
        </button>
      </div>

      <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-[0.9375rem]">
        <li>
          <ExternalLink href={profile.github}>GitHub</ExternalLink>
        </li>
        <li>
          <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
        </li>
        <li>
          <Link to="/resume" className="link-draw">
            Résumé
          </Link>
        </li>
      </ul>
    </Frame>
  );
}
