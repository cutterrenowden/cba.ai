"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hero centerpiece: a clean 2.5D motion graphic of the absorption ceiling.
 *
 * Three lanes of structured work packets flow left to right. A tall,
 * unmistakable review gateway stands across the lanes and admits one
 * packet at a fixed rate; because packets arrive faster than they are
 * admitted, a bumper-to-bumper queue forms in front of the gateway.
 * Admitted packets turn gold ("merged") and dissolve toward the right.
 * The story - agents produce faster than review absorbs - reads in
 * seconds, with no decorative grid and nothing floating.
 *
 * Depth is 2.5D, not a forced 3D scene: lanes are parallax layers (the
 * far lane is smaller, slower, and slightly faded; the near lane is
 * larger and faster), packets sit in soft channel tracks and cast small
 * grounding shadows, and the gateway carries the scene's single light.
 *
 * Behavior: theme-aware (re-reads CSS tokens on `data-theme` changes),
 * pauses off-screen and on hidden tabs, `prefers-reduced-motion` renders
 * a static pre-queued frame, mobile stays text-first (component is
 * rendered at lg+ only).
 */

/** Per-lane parallax: y (fraction of height), packet scale, speed factor, alpha. */
const LANES = [
  { y: 0.24, scale: 0.78, speed: 0.8, alpha: 0.7 },
  { y: 0.48, scale: 0.95, speed: 1.0, alpha: 0.88 },
  { y: 0.72, scale: 1.12, speed: 1.2, alpha: 1 },
];
const SPAWN_EVERY = 0.55; // seconds between arrivals (demand)
const ADMIT_EVERY = 1.4; // seconds between admissions (capacity)
const PER_LANE_QUEUE_CAP = 4;
const PACKET = 30;
const GATE_X = 0.64;
const FLOW_SPEED = 0.11; // fraction of width per second (base)
const EXIT_SPEED = 0.22;

interface Packet {
  lane: number;
  x: number; // 0..1 fraction of width
  state: "flowing" | "queued" | "admitted";
  slot: number;
  opacity: number;
}

interface Palette {
  gold: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  rose: string;
}

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  return {
    gold: v("--color-gold", "212 175 55"),
    surface: v("--color-surface", "19 19 19"),
    onSurface: v("--color-on-surface", "255 255 255"),
    onSurfaceVariant: v("--color-on-surface-variant", "207 207 207"),
    outline: v("--color-outline-variant", "76 69 70"),
    rose: "194 83 79",
  };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Static scene for reduced motion; also the animation's seed. */
function seedPackets(): Packet[] {
  return [
    { lane: 0, x: 0, state: "queued", slot: 0, opacity: 1 },
    { lane: 0, x: 0, state: "queued", slot: 1, opacity: 1 },
    { lane: 1, x: 0, state: "queued", slot: 0, opacity: 1 },
    { lane: 1, x: 0, state: "queued", slot: 1, opacity: 1 },
    { lane: 1, x: 0, state: "queued", slot: 2, opacity: 1 },
    { lane: 2, x: 0, state: "queued", slot: 0, opacity: 1 },
    { lane: 2, x: 0, state: "queued", slot: 1, opacity: 1 },
    { lane: 1, x: 0.74, state: "admitted", slot: 0, opacity: 0.9 },
    { lane: 2, x: 0.18, state: "flowing", slot: 0, opacity: 1 },
    { lane: 0, x: 0.1, state: "flowing", slot: 0, opacity: 1 },
  ];
}

function laneQueueLength(packets: Packet[], lane: number): number {
  return packets.filter((p) => p.lane === lane && p.state === "queued").length;
}

function draw(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  packets: Packet[],
  palette: Palette,
  pulse: number,
) {
  ctx.clearRect(0, 0, width, height);
  const gateX = GATE_X * width;
  const gateWidth = 16;

  // Merged zone: a soft gold wash to the right of the gateway.
  const wash = ctx.createLinearGradient(gateX, 0, width, 0);
  wash.addColorStop(0, `rgb(${palette.gold} / 0.07)`);
  wash.addColorStop(1, "transparent");
  ctx.fillStyle = wash;
  ctx.fillRect(gateX, height * 0.08, width - gateX, height * 0.84);

  // Lane channels: soft tracks that ground the packets (no floating).
  for (const lane of LANES) {
    const size = PACKET * lane.scale;
    const y = lane.y * height;
    ctx.fillStyle = `rgb(${palette.outline} / 0.16)`;
    ctx.beginPath();
    ctx.roundRect(width * 0.015, y - 6, width * 0.97, size + 12, 8);
    ctx.fill();
    // Direction cue: faint chevrons inside the channel, left of the gate.
    ctx.strokeStyle = `rgb(${palette.onSurfaceVariant} / 0.22)`;
    ctx.lineWidth = 1.5;
    const chevronY = y + size / 2;
    for (let cx = width * 0.07; cx < gateX - 70; cx += width * 0.09) {
      ctx.beginPath();
      ctx.moveTo(cx, chevronY - 5);
      ctx.lineTo(cx + 7, chevronY);
      ctx.lineTo(cx, chevronY + 5);
      ctx.stroke();
    }
  }

  // Gateway light.
  const glow = ctx.createRadialGradient(
    gateX + gateWidth / 2, height * 0.5, 10,
    gateX + gateWidth / 2, height * 0.5, height * 0.55,
  );
  glow.addColorStop(0, `rgb(${palette.gold} / ${0.14 + 0.05 * pulse})`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // The review gateway: one bold slab spanning the lanes, with a gold
  // aperture at each lane. Unmissable.
  const gateTop = height * 0.1;
  const gateBottom = height * 0.9;
  ctx.fillStyle = `rgb(${palette.onSurface} / 0.1)`;
  ctx.fillRect(gateX - 3, gateTop, gateWidth + 6, gateBottom - gateTop);
  ctx.fillStyle = `rgb(${palette.outline})`;
  ctx.fillRect(gateX, gateTop, gateWidth, gateBottom - gateTop);
  ctx.strokeStyle = `rgb(${palette.gold} / 0.9)`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gateX, gateTop, gateWidth, gateBottom - gateTop);
  for (const lane of LANES) {
    const size = PACKET * lane.scale;
    const y = lane.y * height;
    ctx.fillStyle = `rgb(${palette.gold} / ${0.7 + 0.3 * pulse})`;
    ctx.fillRect(gateX - 1, y - 3, gateWidth + 2, size + 6);
    ctx.fillStyle = `rgb(0 0 0 / 0.25)`;
    ctx.fillRect(gateX + 3, y - 1, gateWidth - 6, size + 2);
  }

  // Packets: far lanes first so the near lane overlaps.
  for (let laneIndex = 0; laneIndex < LANES.length; laneIndex += 1) {
    const lane = LANES[laneIndex];
    const size = PACKET * lane.scale;
    const y = lane.y * height;
    for (const packet of packets) {
      if (packet.lane !== laneIndex) continue;
      let x = packet.x * width;
      if (packet.state === "queued") {
        x = gateX - 14 - size - packet.slot * (size + 8);
      }
      if (x < width * 0.01) continue;
      const alpha = lane.alpha * packet.opacity;

      // Grounding shadow.
      ctx.fillStyle = `rgb(0 0 0 / ${0.2 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + size + 6, size * 0.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      const merged = packet.state === "admitted";
      ctx.fillStyle = merged
        ? `rgb(${palette.gold} / ${0.9 * alpha})`
        : `rgb(${palette.surface} / ${0.97 * alpha})`;
      ctx.strokeStyle = merged
        ? `rgb(${palette.gold} / ${alpha})`
        : `rgb(${palette.onSurfaceVariant} / ${0.8 * alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, 4);
      ctx.fill();
      ctx.stroke();
      // A small inner tick: structured work, not an abstract box.
      ctx.strokeStyle = merged
        ? `rgb(0 0 0 / ${0.35 * alpha})`
        : `rgb(${palette.onSurfaceVariant} / ${0.5 * alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.25, y + size * 0.4);
      ctx.lineTo(x + size * 0.75, y + size * 0.4);
      ctx.moveTo(x + size * 0.25, y + size * 0.62);
      ctx.lineTo(x + size * 0.6, y + size * 0.62);
      ctx.stroke();
    }
  }

  // Pressure readout above the gateway: queued vs. admitted per cycle.
  const totalQueued = packets.filter((p) => p.state === "queued").length;
  const saturated = totalQueued >= PER_LANE_QUEUE_CAP * 2;
  if (saturated) {
    ctx.fillStyle = `rgb(${palette.rose} / 0.95)`;
    ctx.beginPath();
    ctx.arc(gateX + gateWidth / 2, gateTop - 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function AbsorptionFlow() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let palette = readPalette();
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    let spawnClock = 0;
    let admitClock = 0;
    let elapsed = 0;
    let admitLane = 0;
    let packets: Packet[] = seedPackets();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) draw(ctx, width, height, packets, palette, 0.5);
    };

    const step = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      spawnClock += dt;
      admitClock += dt;

      // Demand: spawn into the lane with the most headroom.
      if (spawnClock >= SPAWN_EVERY) {
        spawnClock = 0;
        const byHeadroom = [0, 1, 2]
          .map((lane) => ({ lane, queued: laneQueueLength(packets, lane) }))
          .filter((entry) => entry.queued < PER_LANE_QUEUE_CAP)
          .sort((a, b) => a.queued - b.queued);
        if (byHeadroom.length > 0) {
          packets.push({
            lane: byHeadroom[0].lane,
            x: -0.05,
            state: "flowing",
            slot: 0,
            opacity: 1,
          });
        }
      }

      // Capacity: admit one queued packet, cycling lanes.
      if (admitClock >= ADMIT_EVERY) {
        admitClock = 0;
        for (let attempt = 0; attempt < LANES.length; attempt += 1) {
          const lane = (admitLane + attempt) % LANES.length;
          const queue = packets
            .filter((p) => p.lane === lane && p.state === "queued")
            .sort((a, b) => a.slot - b.slot);
          if (queue.length > 0) {
            const head = queue[0];
            head.state = "admitted";
            head.x = GATE_X + 0.015;
            for (const p of queue.slice(1)) p.slot -= 1;
            admitLane = (lane + 1) % LANES.length;
            break;
          }
        }
      }

      for (const packet of packets) {
        const lane = LANES[packet.lane];
        if (packet.state === "flowing") {
          const queued = laneQueueLength(packets, packet.lane);
          const size = PACKET * lane.scale;
          const tailX =
            (GATE_X * width - 14 - size - queued * (size + 8)) / width;
          const distance = tailX - packet.x;
          const speed = Math.min(
            FLOW_SPEED * lane.speed,
            Math.max(0.015, distance * 1.6),
          );
          packet.x += speed * dt;
          if (distance <= 0.005) {
            packet.state = "queued";
            packet.slot = queued;
          }
        } else if (packet.state === "admitted") {
          packet.x += EXIT_SPEED * lane.speed * dt;
          if (packet.x > 0.82) packet.opacity -= dt * 1.5;
        }
      }
      packets = packets.filter((p) => p.opacity > 0);

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.6);
      draw(ctx, width, height, packets, palette, pulse);
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || reducedMotion || document.hidden || !visible) return;
      // The hero pause control (HeroMotionToggle) halts the loop too.
      if (document.documentElement.dataset.heroMotion === "paused") return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const themeObserver = new MutationObserver(() => {
      palette = readPalette();
      if (reducedMotion) draw(ctx, width, height, packets, palette, 0.5);
      if (document.documentElement.dataset.heroMotion === "paused") stop();
      else start();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-hero-motion"],
    });

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    intersection.observe(container);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    if (reducedMotion) draw(ctx, width, height, packets, palette, 0.5);
    else start();

    return () => {
      stop();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Animated diagram: structured work packets flow left to right, queue in front of a review gateway that admits them at a fixed rate, and merge on the far side — review capacity is the bottleneck."
      className="relative h-full w-full overflow-hidden"
    >
      <canvas ref={canvasRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex px-4 font-sans text-[10px] uppercase tracking-widest text-on-surface-variant">
        <span className="w-[52%]">Agent output</span>
        <span className="w-[18%] text-gold">Review gateway</span>
        <span className="flex-1 text-right">Merged</span>
      </div>
    </div>
  );
}
