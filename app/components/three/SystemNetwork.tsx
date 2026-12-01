import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// ─────────────────────────────────────────────────────────────
// A living "distributed system": nodes are services, links are
// connections, and lime pulses are messages hopping node to node.
// The whole graph tilts toward the cursor; nodes near the pointer
// light up and are pushed away, then spring back. A click sends a
// burst of messages out from the nearest node.
// ─────────────────────────────────────────────────────────────

const ACCENT = new THREE.Color("#c8ff3d");
const BASE = new THREE.Color("#f3f0ea").multiplyScalar(0.55);
const LINK = new THREE.Color("#f3f0ea").multiplyScalar(0.22);

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGraph(count: number) {
  const rand = rng(7);
  const nodes: THREE.Vector3[] = [];
  while (nodes.length < count) {
    const v = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
    if (v.lengthSq() > 1) continue;
    v.multiply(new THREE.Vector3(3.6, 2.1, 1.6));
    nodes.push(v);
  }
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  const adj: number[][] = nodes.map(() => []);
  nodes.forEach((a, i) => {
    const nearest = nodes
      .map((b, j) => ({ j, d: a.distanceToSquared(b) }))
      .filter((x) => x.j !== i)
      .sort((x, y) => x.d - y.d)
      .slice(0, 3);
    for (const { j } of nearest) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([i, j]);
      adj[i].push(edges.length - 1);
      adj[j].push(edges.length - 1);
    }
  });
  return { nodes, edges, adj };
}

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

interface Pulse {
  edge: number;
  forward: boolean;
  t: number;
  speed: number;
}

const MAX_PULSES = 64;

function Network({
  count,
  animate,
  burstRef,
  activeRef,
}: {
  count: number;
  animate: boolean;
  burstRef: React.RefObject<number>;
  activeRef: React.RefObject<boolean>;
}) {
  const { nodes, edges, adj } = useMemo(() => buildGraph(count), [count]);
  const group = useRef<THREE.Group>(null);
  const { camera, pointer } = useThree();
  const texture = useMemo(() => dotTexture(), []);

  // Simulation state
  const sim = useMemo(() => {
    const pos = nodes.map((n) => n.clone());
    const vel = nodes.map(() => new THREE.Vector3());
    const heat = new Float32Array(nodes.length);
    const rand = rng(11);
    const pulses: Pulse[] = Array.from({ length: 22 }, () => ({
      edge: Math.floor(rand() * edges.length),
      forward: rand() > 0.5,
      t: rand(),
      speed: 0.35 + rand() * 0.5,
    }));
    return { pos, vel, heat, pulses, rand, lastBurst: 0 };
  }, [nodes, edges]);

  const nodeGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nodes.length * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(nodes.length * 3), 3));
    return g;
  }, [nodes]);

  const linkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3));
    return g;
  }, [edges]);

  const pulseGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_PULSES * 3), 3));
    g.setDrawRange(0, 0);
    return g;
  }, []);

  const tmp = useMemo(
    () => ({
      cursor: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      local: new THREE.Vector3(),
      diff: new THREE.Vector3(),
      color: new THREE.Color(),
    }),
    [],
  );

  const write = () => {
    const np = nodeGeo.attributes.position.array as Float32Array;
    const nc = nodeGeo.attributes.color.array as Float32Array;
    sim.pos.forEach((p, i) => {
      np.set([p.x, p.y, p.z], i * 3);
      tmp.color.copy(BASE).lerp(ACCENT, sim.heat[i]);
      nc.set([tmp.color.r, tmp.color.g, tmp.color.b], i * 3);
    });
    const lp = linkGeo.attributes.position.array as Float32Array;
    const lc = linkGeo.attributes.color.array as Float32Array;
    edges.forEach(([a, b], i) => {
      const pa = sim.pos[a];
      const pb = sim.pos[b];
      lp.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
      tmp.color.copy(LINK).lerp(ACCENT, Math.max(sim.heat[a], sim.heat[b]) * 0.8);
      lc.set([tmp.color.r, tmp.color.g, tmp.color.b, tmp.color.r, tmp.color.g, tmp.color.b], i * 6);
    });
    const pp = pulseGeo.attributes.position.array as Float32Array;
    sim.pulses.forEach((pl, i) => {
      const [a, b] = edges[pl.edge];
      const from = pl.forward ? sim.pos[a] : sim.pos[b];
      const to = pl.forward ? sim.pos[b] : sim.pos[a];
      tmp.local.copy(from).lerp(to, pl.t);
      pp.set([tmp.local.x, tmp.local.y, tmp.local.z], i * 3);
    });
    pulseGeo.setDrawRange(0, sim.pulses.length);
    nodeGeo.attributes.position.needsUpdate = true;
    nodeGeo.attributes.color.needsUpdate = true;
    linkGeo.attributes.position.needsUpdate = true;
    linkGeo.attributes.color.needsUpdate = true;
    pulseGeo.attributes.position.needsUpdate = true;
  };

  // First frame (and the only frame under reduced motion)
  useEffect(() => {
    write();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, rawDt) => {
    if (!animate || !group.current) return;
    const dt = Math.min(rawDt, 1 / 30);
    const g = group.current;

    // Tilt toward the cursor, with a slow drift
    const t = state.clock.elapsedTime;
    const px = activeRef.current ? pointer.x : 0;
    const py = activeRef.current ? pointer.y : 0;
    g.rotation.y += (px * 0.45 + Math.sin(t * 0.12) * 0.15 - g.rotation.y) * 0.05;
    g.rotation.x += (-py * 0.28 - g.rotation.x) * 0.05;

    // Cursor → point on the z = 0 plane → group-local space
    tmp.cursor.set(pointer.x, pointer.y, 0.5).unproject(camera);
    tmp.dir.copy(tmp.cursor).sub(camera.position).normalize();
    const dist = -camera.position.z / tmp.dir.z;
    tmp.cursor.copy(camera.position).addScaledVector(tmp.dir, dist);
    g.worldToLocal(tmp.local.copy(tmp.cursor));

    const R = activeRef.current ? 1.5 : 0;
    sim.pos.forEach((p, i) => {
      tmp.diff.copy(p).sub(tmp.local);
      tmp.diff.z *= 0.3;
      const d = tmp.diff.length();
      const v = sim.vel[i];
      if (d < R && d > 0.0001) {
        const f = (1 - d / R) ** 2 * 9;
        v.addScaledVector(tmp.diff.normalize(), f * dt);
      }
      // spring home + damping
      v.addScaledVector(tmp.diff.copy(nodes[i]).sub(p), 6 * dt);
      v.multiplyScalar(Math.pow(0.04, dt));
      p.addScaledVector(v, dt);
      const target = d < R ? 1 - d / R : 0;
      sim.heat[i] += (target - sim.heat[i]) * Math.min(1, dt * 6);
    });

    // Click burst: messages leave the node nearest the cursor
    if (burstRef.current !== sim.lastBurst) {
      sim.lastBurst = burstRef.current;
      let nearest = 0;
      let best = Infinity;
      sim.pos.forEach((p, i) => {
        const d = p.distanceToSquared(tmp.local);
        if (d < best) {
          best = d;
          nearest = i;
        }
      });
      for (const e of adj[nearest]) {
        if (sim.pulses.length >= MAX_PULSES) sim.pulses.shift();
        sim.pulses.push({ edge: e, forward: edges[e][0] === nearest, t: 0, speed: 1.1 });
      }
      sim.heat[nearest] = 1;
    }

    // Move messages; on arrival, hop to a neighbouring link
    for (const pl of sim.pulses) {
      pl.t += pl.speed * dt;
      if (pl.t >= 1) {
        const [a, b] = edges[pl.edge];
        const at = pl.forward ? b : a;
        sim.heat[at] = Math.max(sim.heat[at], 0.55);
        const options = adj[at].filter((e) => e !== pl.edge);
        const next = options.length ? options[Math.floor(sim.rand() * options.length)] : pl.edge;
        pl.edge = next;
        pl.forward = edges[next][0] === at;
        pl.t = 0;
      }
    }
    // Let burst messages decay back toward the ambient count
    if (sim.pulses.length > 22 && sim.rand() < dt * 1.5) sim.pulses.shift();

    write();
  });

  return (
    <group ref={group}>
      <lineSegments geometry={linkGeo}>
        <lineBasicMaterial vertexColors transparent opacity={0.9} depthWrite={false} />
      </lineSegments>
      <points geometry={nodeGeo}>
        <pointsMaterial
          vertexColors
          size={0.11}
          map={texture}
          transparent
          depthWrite={false}
          sizeAttenuation
          alphaTest={0.01}
        />
      </points>
      <points geometry={pulseGeo}>
        <pointsMaterial
          color={ACCENT}
          size={0.17}
          map={texture}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

export default function SystemNetwork({
  eventSource,
  reduced,
  compact,
}: {
  eventSource: React.RefObject<HTMLElement | null>;
  reduced: boolean;
  compact: boolean;
}) {
  const burst = useRef(0);
  const active = useRef(false);

  useEffect(() => {
    const el = eventSource.current;
    if (!el) return;
    const onDown = (e: PointerEvent) => {
      active.current = true;
      // Don't hijack clicks on links and buttons
      if ((e.target as HTMLElement).closest("a, button")) return;
      burst.current += 1;
    };
    const onMove = () => (active.current = true);
    const onLeave = () => (active.current = false);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [eventSource]);

  return (
    <Canvas
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7], fov: 45 }}
      frameloop={reduced ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <Network count={compact ? 64 : 120} animate={!reduced} burstRef={burst} activeRef={active} />
    </Canvas>
  );
}
