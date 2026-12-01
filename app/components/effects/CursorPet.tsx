import { useEffect, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────
// A small pet that follows the cursor: a lime "packet" creature
// with an antenna. It walks after the pointer and stops a little
// short of it, looks toward it, blinks when idle, falls asleep
// after a while, and hops when you click.
//
// Fine pointers only; hidden under reduced motion. Purely
// decorative: aria-hidden and never intercepts the pointer.
// ─────────────────────────────────────────────────────────────

type Mode = "walk" | "idle" | "sleep";

const SIZE = 40;
const STOP_DISTANCE = 46; // stays this far from the cursor
const SPEED = 260; // px per second
const SLEEP_AFTER = 9000; // ms without movement

export function CursorPet() {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [hop, setHop] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<SVGGElement>(null);
  const pupils = useRef<SVGGElement>(null);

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

    // Start in the bottom-left corner, as if it walked in
    let x = 48;
    let y = window.innerHeight - 60;
    let tx = x;
    let ty = y;
    let facing = 1;
    let lastMove = performance.now();
    let current: Mode = "idle";
    let last = performance.now();
    let raf = 0;
    let seen = false;

    const setModeOnce = (m: Mode) => {
      if (m !== current) {
        current = m;
        setMode(m);
      }
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      lastMove = performance.now();
      seen = true;
    };
    const onDown = () => {
      lastMove = performance.now();
      setHop((h) => h + 1);
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // Aim for a spot just below-left of the cursor
      const gx = tx - 40 * facing;
      const gy = ty + 38;
      const dx = gx - x;
      const dy = gy - y;
      const dist = Math.hypot(dx, dy);

      if (seen && dist > STOP_DISTANCE * 0.5) {
        const step = Math.min(dist, SPEED * dt * (dist > 220 ? 1.8 : 1));
        x += (dx / dist) * step;
        y += (dy / dist) * step;
        if (Math.abs(dx) > 4) facing = dx > 0 ? 1 : -1;
        setModeOnce("walk");
      } else if (now - lastMove > SLEEP_AFTER) {
        setModeOnce("sleep");
      } else {
        setModeOnce("idle");
      }

      if (root.current) root.current.style.transform = `translate3d(${x - SIZE / 2}px, ${y - SIZE}px, 0)`;
      if (body.current) body.current.style.transform = `scaleX(${facing})`;

      // Eyes follow the cursor
      if (pupils.current) {
        const ex = tx - x;
        const ey = ty - (y - SIZE * 0.6);
        const len = Math.hypot(ex, ey) || 1;
        const k = Math.min(1, len / 80) * 1.6;
        pupils.current.style.transform = `translate(${((ex / len) * k * facing).toFixed(2)}px, ${((ey / len) * k).toFixed(2)}px)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={root}
      aria-hidden
      className="no-print pointer-events-none fixed left-0 top-0 z-[59]"
      style={{ width: SIZE, height: SIZE, transform: "translate3d(-100px,-100px,0)" }}
    >
      <div key={hop} className={`pet pet--${mode} ${hop ? "pet--hop" : ""}`}>
        <svg viewBox="0 0 40 40" width={SIZE} height={SIZE} overflow="visible">
          {/* shadow */}
          <ellipse className="pet-shadow" cx="20" cy="38.5" rx="10" ry="2" fill="rgb(0 0 0 / 0.45)" />
          <g ref={body} style={{ transformOrigin: "20px 20px" }}>
            <g className="pet-body">
              {/* feet */}
              <rect className="pet-foot pet-foot--a" x="12" y="32" width="5" height="5" rx="2.5" fill="#9fd12a" />
              <rect className="pet-foot pet-foot--b" x="23" y="32" width="5" height="5" rx="2.5" fill="#9fd12a" />
              {/* antenna */}
              <path d="M22 12 Q23 6 27 4" stroke="#c8ff3d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              <circle className="pet-bulb" cx="27.5" cy="3.8" r="2.3" fill="#f3f0ea" />
              {/* body */}
              <rect x="7" y="10" width="26" height="24" rx="11" fill="#c8ff3d" />
              <rect x="10" y="12.5" width="9" height="4" rx="2" fill="#f3f0ea" opacity="0.45" />
              {/* eyes */}
              <g className="pet-eyes">
                <ellipse cx="16" cy="21" rx="3.4" ry="3.8" fill="#0a0a0c" />
                <ellipse cx="25" cy="21" rx="3.4" ry="3.8" fill="#0a0a0c" />
                <g ref={pupils}>
                  <circle cx="17" cy="19.8" r="1.2" fill="#f3f0ea" />
                  <circle cx="26" cy="19.8" r="1.2" fill="#f3f0ea" />
                </g>
              </g>
              {/* closed eyes (sleep) */}
              <g className="pet-closed" stroke="#0a0a0c" strokeWidth="1.6" strokeLinecap="round" fill="none">
                <path d="M13 21.5 Q16 23.5 19 21.5" />
                <path d="M22 21.5 Q25 23.5 28 21.5" />
              </g>
              {/* cheeks */}
              <circle cx="11.5" cy="26" r="1.6" fill="#ff5a1f" opacity="0.35" />
              <circle cx="29.5" cy="26" r="1.6" fill="#ff5a1f" opacity="0.35" />
            </g>
          </g>
          <text className="pet-z" x="31" y="6" fontSize="9" fill="#f3f0ea" fontFamily="ui-monospace, monospace">
            z
          </text>
        </svg>
      </div>
    </div>
  );
}
