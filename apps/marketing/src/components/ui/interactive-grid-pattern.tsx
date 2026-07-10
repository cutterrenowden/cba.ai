"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

const GOLD = "#D4AF37";
const GRID_STROKE = "#4c4546";
const MIN_WAIT_MS = 1000;
const MAX_WAIT_MS = 5000;
const FLASH_DURATION_MS = 2520;
const FLASH_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
const LEFT_FADE_COLUMNS = 3;

function getLeftFadeOpacity(column: number) {
  const t = Math.min(1, Math.max(0, column / LEFT_FADE_COLUMNS));
  return t * t * (3 - 2 * t);
}

interface InteractiveGridPatternProps extends React.SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  squares?: [number, number];
  className?: string;
  squaresClassName?: string;
}

type Flash = {
  id: number;
  index: number;
  intensity: number;
};

type VisibleCell = {
  index: number;
  centerX: number;
  centerY: number;
};

function getCenterWeights(cells: VisibleCell[]) {
  const minX = Math.min(...cells.map((cell) => cell.centerX));
  const maxX = Math.max(...cells.map((cell) => cell.centerX));
  const minY = Math.min(...cells.map((cell) => cell.centerY));
  const maxY = Math.max(...cells.map((cell) => cell.centerY));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const maxDistance =
    Math.hypot((maxX - minX) / 2, (maxY - minY) / 2) || 1;

  return cells.map((cell) => {
    const centerBias =
      1 -
      Math.hypot(cell.centerX - centerX, cell.centerY - centerY) /
        maxDistance;
    return {
      cell,
      weight: 0.04 + Math.pow(Math.max(centerBias, 0), 3.1),
    };
  });
}

function randomUniformDelay(minimum: number, maximum: number) {
  return minimum + Math.random() * (maximum - minimum);
}

export function InteractiveGridPattern({
  width = 40,
  height = 40,
  squares = [24, 24],
  className,
  squaresClassName,
  ...props
}: InteractiveGridPatternProps) {
  const [horizontal, vertical] = squares;
  const totalSquares = horizontal * vertical;
  const svgRef = useRef<SVGSVGElement>(null);
  const nextFlashIdRef = useRef(0);
  const [visibleCells, setVisibleCells] = useState<VisibleCell[]>([]);
  const [flashing, setFlashing] = useState<Flash[]>([]);
  const svgWidth = width * horizontal;
  const svgHeight = height * vertical;

  const measureVisibleCells = useCallback(() => {
    const svg = svgRef.current;
    const viewport = svg?.closest<HTMLElement>("[data-grid-viewport]");
    if (!svg || !viewport) return;

    const viewportRect = viewport.getBoundingClientRect();
    const visibleBounds = {
      left: Math.max(viewportRect.left, 0),
      right: Math.min(viewportRect.right, window.innerWidth),
      top: Math.max(viewportRect.top, 0),
      bottom: Math.min(viewportRect.bottom, window.innerHeight),
    };

    const nextVisibleCells = Array.from(
      svg.querySelectorAll<SVGRectElement>("[data-grid-cell]")
    ).flatMap((cell) => {
      const rect = cell.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const isVisible =
        centerX >= visibleBounds.left &&
        centerX <= visibleBounds.right &&
        centerY >= visibleBounds.top &&
        centerY <= visibleBounds.bottom;

      if (!isVisible) return [];

      return [
        {
          index: Number(cell.dataset.gridCell),
          centerX,
          centerY,
        },
      ];
    });

    setVisibleCells(nextVisibleCells);
  }, []);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const viewport = svg?.closest<HTMLElement>("[data-grid-viewport]");
    if (!svg || !viewport) return;

    const frame = window.requestAnimationFrame(measureVisibleCells);
    const observer = new ResizeObserver(measureVisibleCells);
    observer.observe(viewport);
    window.addEventListener("resize", measureVisibleCells);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measureVisibleCells);
    };
  }, [horizontal, vertical, measureVisibleCells]);

  useEffect(() => {
    const flashableCells = visibleCells.filter(
      (cell) => cell.index % horizontal >= LEFT_FADE_COLUMNS
    );

    if (flashableCells.length === 0) {
      setFlashing([]);
      return;
    }

    const timers = new Set<number>();
    const weightedCells = getCenterWeights(flashableCells);
    const maxWeight = Math.max(
      ...weightedCells.map((entry) => entry.weight)
    );

    const scheduleTimeout = (callback: () => void, delay: number) => {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        callback();
      }, delay);
      timers.add(timer);
    };

    // Cells closer to the visual center reroll on a shorter Unif(MIN_WAIT_MS,
    // MAX_WAIT_MS) range; cells further out get a proportionally longer
    // range, so the flash frequency stays center-biased.
    const scheduleCell = (entry: (typeof weightedCells)[number]) => {
      const normalizedWeight = entry.weight / maxWeight;
      const wait = randomUniformDelay(
        MIN_WAIT_MS / normalizedWeight,
        MAX_WAIT_MS / normalizedWeight
      );

      scheduleTimeout(() => {
        const flash: Flash = {
          id: nextFlashIdRef.current++,
          index: entry.cell.index,
          intensity: 0.75 + Math.random() * 0.25,
        };

        setFlashing((current) => [...current, flash]);

        // Only reroll the next wait once this blink has fully faded out, so
        // a cell can never restart before its previous blink has ended.
        scheduleTimeout(() => {
          setFlashing((current) =>
            current.filter((active) => active.id !== flash.id)
          );
          scheduleCell(entry);
        }, FLASH_DURATION_MS);
      }, wait);
    };

    weightedCells.forEach(scheduleCell);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setFlashing([]);
    };
  }, [visibleCells, horizontal]);

  return (
    <svg
      ref={svgRef}
      width={svgWidth}
      height={svgHeight}
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className={cn("absolute left-0 top-0 border-0", className)}
      {...props}
    >
      <style>
        {`
          @keyframes hero-grid-firefly {
            0% {
              fill-opacity: 0;
              stroke-opacity: 0;
            }
            38% {
              fill-opacity: var(--firefly-fill);
              stroke-opacity: var(--firefly-stroke);
            }
            100% {
              fill-opacity: 0;
              stroke-opacity: 0;
            }
          }
        `}
      </style>
      <g>
        {Array.from({ length: totalSquares }).map((_, index) => {
          const column = index % horizontal;
          const x = column * width;
          const y = Math.floor(index / horizontal) * height;

          return (
            <rect
              key={index}
              data-grid-cell={index}
              x={x}
              y={y}
              width={width}
              height={height}
              fill="transparent"
              stroke={GRID_STROKE}
              strokeOpacity={0.5 * getLeftFadeOpacity(column)}
              strokeWidth={1}
              className={cn(squaresClassName)}
            />
          );
        })}
      </g>

      <g>
        {flashing.map((flash) => {
          const x = (flash.index % horizontal) * width;
          const y = Math.floor(flash.index / horizontal) * height;
          const fillOpacity = (0.12 + flash.intensity * 0.08) * 0.55;
          const strokeOpacity = (0.38 + flash.intensity * 0.18) * 0.55;

          return (
            <rect
              key={`highlight-${flash.id}-${flash.index}`}
              x={x}
              y={y}
              width={width}
              height={height}
              fill={GOLD}
              stroke={GOLD}
              strokeWidth={1}
              style={
                {
                  "--firefly-fill": fillOpacity,
                  "--firefly-stroke": strokeOpacity,
                  animation: `hero-grid-firefly ${FLASH_DURATION_MS}ms ${FLASH_EASING} forwards`,
                } as React.CSSProperties
              }
            />
          );
        })}
      </g>
    </svg>
  );
}
