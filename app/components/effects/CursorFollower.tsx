import { useEffect, useRef, useState } from "react";

// A lime ring that trails the pointer. Over links and buttons it grows;
// over elements with data-cursor="<label>" it becomes a filled disc
// with that label ("View", "Play"). The native cursor stays visible —
// this is an addition, never a replacement. Fine pointers only, and off
// under reduced motion.
export function CursorFollower() {
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [mode, setMode] = useState<"idle" | "link" | "label" | "hidden">("hidden");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(fine.matches && !reduce.matches);
    update();
    fine.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      fine.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let x = -100,
      y = -100,
      tx = -100,
      ty = -100,
      raf = 0;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor], a, button, [role='button']");
      if (target?.dataset.cursor) {
        setMode("label");
        setLabel(target.dataset.cursor);
      } else if (target) {
        setMode("link");
        setLabel(null);
      } else {
        setMode("idle");
        setLabel(null);
      }
    };
    const onLeave = () => setMode("hidden");

    const tick = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      if (ring.current) ring.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const size = mode === "label" ? 84 : mode === "link" ? 44 : 22;

  return (
    <div
      ref={ring}
      aria-hidden
      className="no-print pointer-events-none fixed left-0 top-0 z-[60]"
      style={{ transform: "translate3d(-100px,-100px,0)" }}
    >
      <div
        className={`grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-mono text-[0.6875rem] uppercase tracking-[0.1em] transition-[width,height,background-color,border-color,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          mode === "label" ? "bg-accent text-ink" : "border border-accent/70 bg-accent/5"
        } ${mode === "hidden" ? "opacity-0" : "opacity-100"}`}
        style={{ width: size, height: size }}
      >
        {mode === "label" && label}
      </div>
    </div>
  );
}
