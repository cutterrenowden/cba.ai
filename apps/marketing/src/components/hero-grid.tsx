"use client";

import { useEffect, useRef, useState } from "react";

import { InteractiveGridPattern } from "@/components/ui/interactive-grid-pattern";

const CELL_SIZE = 68;
const INITIAL_COLS = 16;
const INITIAL_ROWS = 8;
const RESIZE_DEBOUNCE_MS = 180;

export function HeroGrid() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [squares, setSquares] = useState<[number, number]>([
    INITIAL_COLS,
    INITIAL_ROWS,
  ]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSquares = () => {
      const { width, height } = element.getBoundingClientRect();
      const nextSquares: [number, number] = [
        Math.max(INITIAL_COLS, Math.ceil(width / CELL_SIZE)),
        Math.max(INITIAL_ROWS, Math.ceil(height / CELL_SIZE)),
      ];
      setSquares((current) =>
        current[0] === nextSquares[0] && current[1] === nextSquares[1]
          ? current
          : nextSquares
      );
    };

    updateSquares();

    let resizeTimer: number | undefined;
    const observer = new ResizeObserver(() => {
      if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(updateSquares, RESIZE_DEBOUNCE_MS);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-grid-frame
      className="relative flex h-full w-full items-center justify-start overflow-hidden [perspective:900px] [perspective-origin:left_center]"
      aria-hidden
    >
      <div
        className="relative h-full w-full origin-left"
        style={{
          transformOrigin: "left center",
          transform: "rotateY(-20deg) rotateX(4deg)",
          transformStyle: "preserve-3d",
        }}
      >
        <InteractiveGridPattern
          width={CELL_SIZE}
          height={CELL_SIZE}
          squares={squares}
        />
      </div>
    </div>
  );
}
