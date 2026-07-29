"use client";

import { useEffect, useRef, useState } from "react";

import { InteractiveGridPattern } from "@/components/ui/interactive-grid-pattern";

/**
 * The hero centerpiece: an animated absorption-ceiling visualization.
 *
 * Work packets (agent output) flow toward a narrow review gateway. The
 * gateway admits packets at a fixed, limited rate; when demand exceeds
 * that rate, packets decelerate and queue in front of it - the constraint
 * the product computes, drawn literally. Admitted packets pass through,
 * take the gold "merged" tint, and fade out.
 *
 * Design constraints honored here:
 * - reuses the site's existing 3D plane + interactive grid (architectural
 *   depth), restrained gold with a small warning tick when the queue is
 *   saturated - no neon, no characters
 * - `prefers-reduced-motion`: renders one static, pre-queued frame; no rAF
 * - pauses off-screen (IntersectionObserver) and on hidden tabs
 * - theme-aware: colors are read from the CSS custom properties and
 *   re-read when `data-theme` flips
 * - shown at lg+ only; the mobile hero stays text-first (fallback)
 */

const LANES = [0.3, 0.5, 0.7];
/** Seconds between spawns vs. seconds between admissions: demand > capacity. */
const SPAWN_EVERY = 0.62;
const ADMIT_EVERY = 1.35;
const QUEUE_CAP = 9;
const WARN_AT = 6;
const PACKET = 26;
const GATE_X = 0.58;
const SPEED = 0.16; // fraction of width per second
const EXIT_SPEED = 0.3;

interface Packet {
  lane: number;
  x: number; // 0..1 fraction of width
  state: "flowing" | "queued" | "admitted";
  queueSlot: number;
  opacity: number;
}

interface Palette {
  gold: string;
  surface: string;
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

/** Static scene used for reduced motion and as the animation's seed. */
function seedPackets(): Packet[] {
  const packets: Packet[] = [];
  for (let i = 0; i < 5; i += 1) {
    packets.push({ lane: i % 3, x: 0, state: "queued", queueSlot: i, opacity: 1 });
  }
  packets.push({ lane: 1, x: 0.7, state: "admitted", queueSlot: 0, opacity: 0.8 });
  packets.push({ lane: 0, x: 0.12, state: "flowing", queueSlot: 0, opacity: 1 });
  packets.push({ lane: 2, x: 0.2, state: "flowing", queueSlot: 0, opacity: 1 });
  return packets;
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

  // Subtle light wash around the gateway (the scene's single light source).
  const glow = ctx.createRadialGradient(gateX, height * 0.5, 0, gateX, height * 0.5, height * 0.75);
  glow.addColorStop(0, `rgb(${palette.gold} / 0.10)`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Lane guides.
  ctx.strokeStyle = `rgb(${palette.outline} / 0.5)`;
  ctx.lineWidth = 1;
  for (const lane of LANES) {
    ctx.beginPath();
    ctx.moveTo(width * 0.02, lane * height + PACKET * 0.8);
    ctx.lineTo(gateX - 4, lane * height + PACKET * 0.8);
    ctx.stroke();
  }

  const queued = packets.filter((p) => p.state === "queued").length;

  // The review gateway: a slim architectural slab with a gold admitting slot.
  const gateWidth = 10;
  const gateTop = height * 0.14;
  const gateBottom = height * 0.86;
  ctx.fillStyle = `rgb(${palette.outline} / 0.55)`;
  ctx.fillRect(gateX, gateTop, gateWidth, gateBottom - gateTop);
  ctx.fillStyle = `rgb(${palette.gold} / ${0.75 + 0.2 * pulse})`;
  ctx.fillRect(gateX, height * 0.44, gateWidth, height * 0.12);

  // Capacity meter beside the gateway: fill = queue pressure; the top
  // segment turns to the warning tone once demand saturates capacity.
  const meterX = gateX + gateWidth + 6;
  const meterHeight = gateBottom - gateTop;
  ctx.strokeStyle = `rgb(${palette.outline} / 0.8)`;
  ctx.strokeRect(meterX, gateTop, 4, meterHeight);
  const pressure = Math.min(1, queued / QUEUE_CAP);
  const fillHeight = meterHeight * pressure;
  ctx.fillStyle = `rgb(${palette.gold} / 0.9)`;
  ctx.fillRect(meterX, gateBottom - fillHeight, 4, fillHeight);
  if (queued >= WARN_AT) {
    ctx.fillStyle = `rgb(${palette.rose} / 0.9)`;
    ctx.fillRect(meterX, gateTop, 4, meterHeight * 0.12);
  }

  // Packets, back-to-front by lane so overlaps read correctly.
  const sorted = [...packets].sort((a, b) => a.lane - b.lane);
  for (const packet of sorted) {
    const laneY = LANES[packet.lane] * height;
    let x = packet.x * width;
    if (packet.state === "queued") {
      x = gateX - 18 - packet.queueSlot * (PACKET + 8);
      if (x < width * 0.03) continue; // never draw off-plane
    }
    // Depth scale: packets grow slightly as they approach the gateway.
    const scale = 0.82 + 0.18 * Math.min(1, x / gateX);
    const size = PACKET * scale;

    // Grounding shadow (cheap "lighting").
    ctx.fillStyle = `rgb(0 0 0 / ${0.18 * packet.opacity})`;
    ctx.beginPath();
    ctx.ellipse(x + size / 2, laneY + size + 5, size * 0.55, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const merged = packet.state === "admitted";
    ctx.fillStyle = merged
      ? `rgb(${palette.gold} / ${0.85 * packet.opacity})`
      : `rgb(${palette.surface} / ${0.95 * packet.opacity})`;
    ctx.strokeStyle = merged
      ? `rgb(${palette.gold} / ${packet.opacity})`
      : `rgb(${palette.onSurfaceVariant} / ${0.75 * packet.opacity})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, laneY, size, size, 3);
    ctx.fill();
    ctx.stroke();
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

      const queue = packets.filter((p) => p.state === "queued");

      // Demand: spawn while the queue has room (spawn > admit rate).
      if (spawnClock >= SPAWN_EVERY && queue.length < QUEUE_CAP) {
        spawnClock = 0;
        packets.push({
          lane: Math.floor(Math.random() * LANES.length),
          x: -0.04,
          state: "flowing",
          queueSlot: 0,
          opacity: 1,
        });
      }

      // Capacity: admit the head of the queue at the fixed review rate.
      if (admitClock >= ADMIT_EVERY) {
        admitClock = 0;
        const head = queue.sort((a, b) => a.queueSlot - b.queueSlot)[0];
        if (head) {
          head.state = "admitted";
          head.x = GATE_X;
          for (const p of packets) {
            if (p.state === "queued") p.queueSlot = Math.max(0, p.queueSlot - 1);
          }
        }
      }

      const queuedNow = packets.filter((p) => p.state === "queued");
      for (const packet of packets) {
        if (packet.state === "flowing") {
          // Decelerate toward the back of the queue (coherent, no teleport).
          const targetSlot = queuedNow.length;
          const targetX = (GATE_X * width - 18 - targetSlot * (PACKET + 8)) / width;
          const distance = targetX - packet.x;
          const speed = Math.min(SPEED, Math.max(0.02, distance * 1.4));
          packet.x += speed * dt;
          if (distance <= 0.004) {
            packet.state = "queued";
            packet.queueSlot = targetSlot;
            queuedNow.push(packet);
          }
        } else if (packet.state === "admitted") {
          packet.x += EXIT_SPEED * dt;
          if (packet.x > 0.78) packet.opacity -= dt * 1.6;
        }
      }
      packets = packets.filter((p) => p.opacity > 0);

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2);
      draw(ctx, width, height, packets, palette, pulse);
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || reducedMotion || document.hidden || !visible) return;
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
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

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
      aria-label="Animated diagram: agent work packets queue in front of a limited review-capacity gateway; only a fixed number pass through and merge."
      className="relative h-full w-full overflow-hidden [perspective:900px] [perspective-origin:left_center]"
    >
      <div
        className="relative h-full w-full origin-left opacity-100"
        style={{
          transformOrigin: "left center",
          transform: "rotateY(-20deg) rotateX(4deg)",
          transformStyle: "preserve-3d",
        }}
      >
        <div className="absolute inset-0 opacity-40">
          <InteractiveGridPattern width={68} height={68} squares={[16, 8]} />
        </div>
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-between px-4 font-sans text-[10px] uppercase tracking-widest text-on-surface-variant">
        <span>Agent output</span>
        <span className="text-gold">Review gateway</span>
        <span>Merged</span>
      </div>
    </div>
  );
}
