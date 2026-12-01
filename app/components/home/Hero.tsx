import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { Magnetic } from "~/components/effects/Magnetic";
import { profile } from "~/content/profile";
import { useReducedMotionSafe } from "~/lib/use-reduced-motion";

const ease = [0.23, 1, 0.32, 1] as const;

type SceneProps = { eventSource: React.RefObject<HTMLElement | null>; reduced: boolean; compact: boolean };

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Name set in large type; each letter rises out of a mask, once. */
function KineticName() {
  const lines = ["Ankitha", "R Rao"];
  let n = 0;
  return (
    <h1 aria-label={profile.name} className="text-[clamp(4rem,13vw,11.5rem)] leading-[0.88] tracking-[-0.035em]">
      {lines.map((line) => (
        <span key={line} aria-hidden className="block overflow-hidden pb-[0.06em]">
          {line.split("").map((ch) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.9, ease, delay: 0.15 + i * 0.035 }}
              >
                {ch === " " ? " " : ch}
              </motion.span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotionSafe();
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null);
  const [compact, setCompact] = useState(false);

  // Load three.js only in the browser, after first paint
  useEffect(() => {
    if (!hasWebGL()) return;
    setCompact(window.matchMedia("(max-width: 767px)").matches);
    let cancelled = false;
    import("~/components/three/SystemNetwork").then((m) => !cancelled && setScene(() => m.default));
    return () => {
      cancelled = true;
    };
  }, []);

  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease, delay },
  });

  return (
    <section
      ref={section}
      aria-labelledby="hero-title"
      className="relative isolate -mt-16 flex min-h-[100svh] flex-col overflow-hidden"
    >
      {/* 3D system network */}
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-10 md:left-[22%]"
        initial={{ opacity: 0 }}
        animate={{ opacity: Scene ? 1 : 0 }}
        transition={{ duration: 1.6, ease }}
      >
        {Scene && <Scene eventSource={section} reduced={reduce} compact={compact} />}
      </motion.div>
      {/* keep the type readable over the scene */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_0%_60%,var(--color-ink)_30%,transparent_70%)]"
      />

      <div className="wrap flex flex-1 flex-col justify-center pb-16 pt-32 md:pt-36">
        <motion.p {...fade(0)} className="label flex items-center gap-3">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          Open to SDE internships · Graduating 2027
        </motion.p>

        <div id="hero-title" className="mt-7">
          <KineticName />
        </div>

        <motion.p
          {...fade(0.75)}
          className="mt-8 max-w-[30ch] font-display text-[clamp(1.375rem,2.6vw,2.125rem)] leading-[1.2] text-ivory/90"
        >
          Backend &amp; distributed systems — I build the parts that{" "}
          <em className="text-accent">keep working when things fail.</em>
        </motion.p>

        <motion.div {...fade(0.9)} className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-5">
          <Magnetic>
            <Link
              to="/work/notification-service"
              className="press group inline-flex min-h-14 items-center gap-3 rounded-full bg-accent px-7 text-base font-medium text-ink transition-[filter] duration-200 hover:brightness-110"
            >
              See the flagship project
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden />
            </Link>
          </Magnetic>
          <a href="#work" className="link-draw text-base text-mist hover:text-ivory">
            All work
          </a>
        </motion.div>
      </div>

      <motion.div {...fade(1.4)} className="wrap flex items-end justify-between gap-6 pb-8 text-xs text-mist">
        <p className="max-w-[40ch]">{profile.status[0]}</p>
        {Scene && !reduce && (
          <p className="label hidden text-right md:block">
            Move your cursor · click to send a message
          </p>
        )}
      </motion.div>
    </section>
  );
}
