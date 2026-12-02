import { ArrowUpRight, Zap } from "lucide-react";
import { ViewTransition } from "react";
import { Link } from "react-router";

import { AgentLoop } from "~/components/diagrams/AgentLoop";
import { EqualizerDiagram } from "~/components/diagrams/EqualizerDiagram";
import { NotificationFlow } from "~/components/diagrams/NotificationFlow";
import { TiltCard } from "~/components/effects/TiltCard";
import { SectionLabel, SourceTag } from "~/components/ui/primitives";
import { featuredProjects } from "~/content/projects";
import type { Project } from "~/content/schema";

function Visual({ project }: { project: Project }) {
  if (project.diagram === "vision") {
    return (
      <img
        src="/images/assistive-nav-prototype.webp"
        alt="The hardware prototype: a Raspberry Pi 4 connected by ribbon cable to a camera module, with jumper wires running to two coin vibration motors on a breadboard."
        width={1084}
        height={895}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out-strong)] group-hover/tilt:scale-[1.04]"
      />
    );
  }
  return (
    <div className="grid-paper grid h-full place-items-center p-6 sm:p-8">
      <div className="w-full transition-transform duration-700 ease-[var(--ease-out-strong)] group-hover/tilt:scale-[1.04]">
        {project.diagram === "notification" ? (
          <NotificationFlow preview />
        ) : project.diagram === "equalizer" ? (
          <EqualizerDiagram preview />
        ) : (
          <AgentLoop preview />
        )}
      </div>
    </div>
  );
}

function FeaturedRow({ project, index }: { project: Project; index: number }) {
  const flip = index % 2 === 1;
  const href = `/work/${project.slug}`;

  return (
    <article className="group/row grid grid-cols-12 items-center gap-x-6 gap-y-10 border-t border-line py-16 lg:py-28">
      <div className={`col-span-12 lg:col-span-6 ${flip ? "lg:order-last lg:col-start-7" : ""}`}>
        <div className="flex items-baseline gap-5">
          <span className="font-display text-[clamp(3.5rem,7vw,6rem)] leading-none text-transparent [-webkit-text-stroke:1px_rgb(243_240_234/0.35)] transition-colors duration-500 group-hover/row:text-accent group-hover/row:[-webkit-text-stroke:1px_transparent]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="label">{project.kicker}</span>
        </div>

        <h3 className="mt-6 text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.98] tracking-[-0.03em]">
          <Link to={href} className="transition-colors duration-300 hover:text-accent">
            <ViewTransition name={`title-${project.slug}`}>
              <span>{project.title}</span>
            </ViewTransition>
          </Link>
        </h3>
        <p className="mt-6 max-w-[46ch] text-lg text-mist">{project.summary}</p>

        <dl className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {project.facts.map((f) => (
            <div key={f.value}>
              <dt className="font-display text-3xl leading-none text-ivory">{f.value}</dt>
              <dd className="mt-2 text-sm leading-snug text-mist">{f.label}</dd>
              <dd className="mt-2">
                <SourceTag source={f.source} />
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            to={href}
            className="press group inline-flex min-h-12 items-center gap-2 rounded-full border border-line-strong px-6 text-[0.9375rem] transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-ink"
          >
            Read the case study
            <ArrowUpRight
              className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
          {project.slug === "notification-service" && (
            <Link
              to={`${href}#playground`}
              className="press group inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-[0.9375rem] font-medium text-ink transition-[filter] duration-200 hover:brightness-110"
            >
              <Zap className="size-4" aria-hidden />
              Try to break it
            </Link>
          )}
        </div>
      </div>

      <div className={`col-span-12 lg:col-span-6 ${flip ? "lg:col-start-1" : "lg:col-start-7"}`}>
        <TiltCard className="aspect-[4/3]">
          <Link
            to={href}
            tabIndex={-1}
            aria-hidden
            data-cursor="View"
            className="block h-full overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <Visual project={project} />
          </Link>
        </TiltCard>
      </div>
    </article>
  );
}

export function SelectedWork() {
  return (
    <section id="work" aria-labelledby="work-title" className="wrap">
      <div className="flex flex-col gap-6 pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel index="01">Selected work</SectionLabel>
          <h2 id="work-title" className="mt-5 text-[clamp(3rem,8vw,7rem)] leading-[0.92] tracking-[-0.035em]">
            Things I've <em className="text-accent">built.</em>
          </h2>
        </div>
        <p className="max-w-[36ch] text-mist lg:text-right">
          Each case study shows what works, what's simulated and what's still planned — with links to the code.
        </p>
      </div>
      {featuredProjects.map((p, i) => (
        <FeaturedRow key={p.slug} project={p} index={i} />
      ))}
    </section>
  );
}
