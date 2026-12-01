import { ArrowLeft, ArrowRight } from "lucide-react";
import { ViewTransition } from "react";
import { data, Link } from "react-router";

import type { Route } from "./+types/work";
import { ProjectDiagram } from "~/components/diagrams/ProjectDiagram";
import { BreakTheSystem } from "~/components/playground/BreakTheSystem";
import { ExternalLink, SourceTag, Stack, StatusPill } from "~/components/ui/primitives";
import { getProject, nextProject } from "~/content/projects";
import { paper } from "~/content/projects/assistive-navigation";
import { pr4, recursiveTitles } from "~/content/projects/issue-to-pr";
import type { Project } from "~/content/schema";
import { pageMeta } from "~/lib/meta";

export function loader({ params }: Route.LoaderArgs) {
  const project = getProject(params.slug);
  if (!project) throw data(null, { status: 404 });
  return { slug: project.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const project = getProject(loaderData?.slug);
  if (!project) return pageMeta({ title: "Page not found", description: "There's nothing at this address." });
  return pageMeta({ title: project.title, description: project.summary, path: `/work/${project.slug}`, image: project.slug });
}

function sectionsFor(project: Project) {
  return [
    { id: "problem", label: "Problem" },
    { id: "architecture", label: "How it works" },
    ...(project.slug === "notification-service" ? [{ id: "playground", label: "Try to break it" }] : []),
    ...baseSections,
  ];
}

const baseSections = [
  { id: "decisions", label: "Decisions" },
  { id: "status", label: "What's built" },
  { id: "limits", label: "Limitations" },
  { id: "evidence", label: "Evidence" },
];

function Section({ id, index, title, children }: { id: string; index: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-t border-line py-16 first:border-t-0 first:pt-0 lg:py-20">
      <p className="label">
        <span className="tabular-nums text-ivory/50">{String(index).padStart(2, "0")}</span>
      </p>
      <h2 id={`${id}-h`} className="mt-3 text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.08]">
        {title}
      </h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Rail({ project }: { project: Project }) {
  const rows = [
    ["Role", project.role],
    ["When", project.year],
    ["Status", project.status],
  ];
  return (
    <aside className="lg:sticky lg:top-24">
      <dl className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="label">{k}</dt>
            <dd className="mt-1 text-sm leading-snug text-ivory/90">{v}</dd>
          </div>
        ))}
        <div className="sm:col-span-3 lg:col-span-1">
          <dt className="label">Stack</dt>
          <dd className="mt-2">
            <Stack items={project.stack} />
          </dd>
        </div>
      </dl>

      <div className="mt-6 text-sm">
        <ExternalLink href={project.repo}>Source on GitHub</ExternalLink>
      </div>

      <nav aria-label="On this page" className="mt-10 hidden lg:block">
        <p className="label">On this page</p>
        <ol className="mt-3 space-y-1.5 text-sm">
          {sectionsFor(project).map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="group flex gap-3 text-mist transition-colors duration-200 hover:text-ivory">
                <span className="font-mono text-xs tabular-nums text-mist/60">{String(i + 1).padStart(2, "0")}</span>
                <span className="link-draw">{s.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}

function IssueToPrEvidence() {
  return (
    <div className="mt-12 grid gap-8 xl:grid-cols-2">
      <figure className="min-w-0 rounded-lg border border-line bg-surface">
        <figcaption className="flex items-baseline justify-between gap-4 border-b border-line px-5 py-3">
          <span className="label">Merged PR #4 · {pr4.file}</span>
          <ExternalLink href={pr4.href} className="text-xs text-mist hover:text-ivory">
            View on GitHub
          </ExternalLink>
        </figcaption>
        <div className="px-5 pt-4 text-sm">
          <p className="text-mist">
            Issue: <span className="text-ivory">{pr4.issueTitle}</span>
          </p>
          <p className="mt-1 text-mist">{pr4.issueBody}</p>
        </div>
        <pre className="mt-4 overflow-x-auto px-5 pb-5 font-mono text-[0.8125rem] leading-relaxed">
          {pr4.diff.map((l, i) => (
            <div
              key={i}
              className={
                l.kind === "add" ? "text-ivory" : l.kind === "del" ? "text-mist/60 line-through decoration-mist/40" : "text-mist"
              }
            >
              <span aria-hidden className="mr-3 inline-block w-3 select-none text-mist/60">
                {l.kind === "add" ? "+" : l.kind === "del" ? "−" : " "}
              </span>
              <span className="sr-only">{l.kind === "add" ? "added: " : l.kind === "del" ? "removed: " : ""}</span>
              {l.text}
            </div>
          ))}
        </pre>
        <p className="border-t border-line px-5 py-3 text-sm text-mist">
          Automated review verdict: <span className="font-mono text-ivory">{pr4.reviewVerdict}</span> — the PR was opened
          anyway.
        </p>
      </figure>

      <figure className="min-w-0 rounded-lg border border-line bg-surface">
        <figcaption className="border-b border-line px-5 py-3">
          <span className="label">Real PR titles from the feedback loop</span>
        </figcaption>
        <ul className="divide-y divide-line">
          {recursiveTitles.map((t) => (
            <li key={t.n} className="flex gap-4 px-5 py-3.5 text-sm">
              <a
                href={`https://github.com/Ankitharrao/test_repo/pull/${t.n}`}
                target="_blank"
                rel="noreferrer"
                className="link-quiet shrink-0 font-mono text-mist hover:text-ivory"
              >
                #{t.n}
              </a>
              <span className="min-w-0 break-words font-mono text-[0.8125rem] leading-relaxed">{t.title}</span>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  );
}

function AssistiveEvidence() {
  return (
    <div className="mt-12 grid gap-8 xl:grid-cols-[minmax(0,1.1fr)_1fr]">
      <img
        src="/images/assistive-nav-prototype.webp"
        alt="The hardware prototype: a Raspberry Pi 4 connected by ribbon cable to a camera module, with jumper wires running from the GPIO header to two coin vibration motors on a breadboard."
        width={1084}
        height={895}
        loading="lazy"
        decoding="async"
        className="h-auto w-full rounded-lg border border-line"
      />
      <div className="self-end">
        <p className="label">The paper</p>
        <p className="mt-3 font-display text-xl leading-snug">“{paper.title}”</p>
        <p className="mt-4 text-sm text-mist">
          {paper.venue} · {paper.id}
        </p>
        <p className="mt-1 text-sm text-mist">{paper.status}</p>
        <p className="mt-6 border-t border-line pt-4 text-sm text-mist">
          The paper and the public code are separate pieces of evidence. Results and evaluation belong to the paper; this
          page describes only what the code does and how the prototype was built.
        </p>
      </div>
    </div>
  );
}

export default function Work({ loaderData }: Route.ComponentProps) {
  const project = getProject(loaderData.slug)!;
  const next = nextProject(project.slug);
  const offset = project.slug === "notification-service" ? 1 : 0;

  return (
    <article className="wrap pb-24">
      <header className="grid grid-cols-12 gap-x-6 pb-16 pt-14 lg:pb-24 lg:pt-20">
        <div className="col-span-12">
          <Link to="/#work" className="group inline-flex min-h-11 items-center gap-2 text-sm text-mist hover:text-ivory">
            <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
            <span className="link-draw">All work</span>
          </Link>
        </div>
        <p className="label col-span-12 mt-10 lg:col-span-3">{project.kicker}</p>
        <div className="col-span-12 mt-4 lg:col-span-9 lg:mt-10">
          <h1 className="text-[clamp(2.75rem,7vw,6rem)] leading-[0.98]">
            <ViewTransition name={`title-${project.slug}`}>
              <span>{project.title}</span>
            </ViewTransition>
          </h1>
          <p className="mt-8 max-w-[44ch] font-display text-[clamp(1.25rem,2vw,1.625rem)] leading-snug text-ivory/85">
            {project.summary}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-x-6 gap-y-12">
        <div className="col-span-12 lg:col-span-3">
          <Rail project={project} />
        </div>

        <div className="col-span-12 min-w-0 lg:col-span-9">
          <Section id="problem" index={1} title="The problem">
            <div className="prose-body max-w-[64ch] text-[1.0625rem] text-ivory/90">
              {project.problem.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <dl className="mt-10 grid gap-6 sm:grid-cols-3">
              {project.facts.map((f) => (
                <div key={f.value} className="border-l border-line-strong pl-4">
                  <dt className="font-display text-2xl leading-tight">{f.value}</dt>
                  <dd className="mt-1.5 text-sm leading-snug text-mist">{f.label}</dd>
                  <dd className="mt-2">
                    <SourceTag source={f.source} />
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="architecture" index={2} title="How it works">
            <p className="mb-8 max-w-[64ch] text-mist">{project.architecture}</p>
            <ProjectDiagram kind={project.diagram} />
            {project.slug === "issue-to-pr" && <IssueToPrEvidence />}
            {project.slug === "assistive-navigation" && <AssistiveEvidence />}
          </Section>

          {project.slug === "notification-service" && (
            <Section id="playground" index={3} title="Try to break it">
              <p className="mb-8 max-w-[64ch] text-mist">
                A live simulation of the email path, running in your browser. It follows the real code: the same token
                bucket, the same retries and dead-letter rule, the same fail-open choice. Send a burst, take Kafka or
                Redis down, or make SES fail — and watch what the system does.
              </p>
              <BreakTheSystem />
            </Section>
          )}

          <Section id="decisions" index={offset + 3} title="Decisions and trade-offs">
            <ol className="divide-y divide-line border-y border-line">
              {project.decisions.map((d, i) => (
                <li key={d.title} className="grid gap-4 py-8 md:grid-cols-[2.5rem_1fr]">
                  <span className="font-mono text-sm tabular-nums text-mist">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-sans text-xl font-medium tracking-normal">{d.title}</h3>
                    <p className="mt-2 text-ivory/85">{d.choice}</p>
                    <div className="mt-5 grid gap-5 text-sm md:grid-cols-2">
                      <div>
                        <p className="label">Why</p>
                        <p className="mt-1.5 text-mist">{d.why}</p>
                      </div>
                      <div>
                        <p className="label">Cost</p>
                        <p className="mt-1.5 text-mist">{d.cost}</p>
                      </div>
                    </div>
                    {d.href && (
                      <p className="mt-5 text-sm">
                        <ExternalLink href={d.href} className="text-mist hover:text-ivory">
                          Full decision record
                        </ExternalLink>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="status" index={offset + 4} title="What's built — and what isn't">
            <ul className="divide-y divide-line border-y border-line">
              {project.capabilities.map((c) => (
                <li key={c.label} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-6">
                  <StatusPill status={c.status} />
                  <div className="flex-1">
                    {c.href ? (
                      <a href={c.href} target="_blank" rel="noreferrer" className="link-quiet hover:text-ivory">
                        {c.label}
                      </a>
                    ) : (
                      <span className={c.status === "planned" ? "text-mist" : ""}>{c.label}</span>
                    )}
                    {c.detail && <p className="mt-0.5 text-sm text-mist">{c.detail}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="limits" index={offset + 5} title="Limitations">
            <ul className="max-w-[68ch] space-y-4">
              {project.limitations.map((l) => (
                <li key={l.slice(0, 24)} className="border-l border-line-strong pl-4 text-ivory/90">
                  {l}
                </li>
              ))}
            </ul>
            {project.lessons && (
              <>
                <h3 className="label mt-12">What I learned</h3>
                <ul className="mt-4 max-w-[68ch] space-y-4">
                  {project.lessons.map((l) => (
                    <li key={l.slice(0, 24)} className="border-l border-accent pl-4 text-ivory/90">
                      {l}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {project.credits && <p className="mt-12 max-w-[68ch] text-sm text-mist">{project.credits}</p>}
          </Section>

          <Section id="evidence" index={offset + 6} title="Evidence">
            <ul className="divide-y divide-line border-y border-line">
              {project.evidence.map((e) => (
                <li key={e.href} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <ExternalLink href={e.href}>{e.label}</ExternalLink>
                  {e.note && <span className="break-all font-mono text-xs text-mist">{e.note}</span>}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <nav aria-label="Next project" className="mt-12 border-t border-line pt-12">
        <p className="label">Next</p>
        <Link to={`/work/${next.slug}`} className="group mt-3 inline-flex items-baseline gap-4">
          <span className="link-draw font-display text-[clamp(2rem,4vw,3.25rem)] leading-tight">{next.title}</span>
          <ArrowRight className="size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
        </Link>
      </nav>
    </article>
  );
}
