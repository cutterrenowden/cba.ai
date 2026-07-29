"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const GOLD = "#D4AF37";
const GRID_STROKE = "rgb(var(--color-grid-stroke))";
const MIN_INITIAL_WAIT_MS = 100;
const MAX_INITIAL_WAIT_MS = 800;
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

type WeightedCell = {
  index: number;
  weight: number;
};

type WeightState = {
  cells: WeightedCell[];
  maxWeight: number;
};

function getGridCenterWeights(horizontal: number, vertical: number): WeightState {
  const centerX = (horizontal - 1) / 2;
  const centerY = (vertical - 1) / 2;
  const maxDistance = Math.hypot(centerX, centerY) || 1;

  const cells = Array.from(
    { length: horizontal * vertical },
    (_, index): WeightedCell | null => {
      const column = index % horizontal;
      if (column < LEFT_FADE_COLUMNS) return null;

      const row = Math.floor(index / horizontal);
      const centerBias =
        1 - Math.hypot(column - centerX, row - centerY) / maxDistance;

      return {
        index,
        weight: 0.04 + Math.pow(Math.max(centerBias, 0), 3.1),
      };
    }
  ).filter((cell): cell is WeightedCell => cell !== null);

  return {
    cells,
    maxWeight: Math.max(...cells.map((cell) => cell.weight)),
  };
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
  const weightsRef = useRef<WeightState>(
    getGridCenterWeights(horizontal, vertical)
  );
  const [flashing, setFlashing] = useState<Flash[]>([]);
  const svgWidth = width * horizontal;
  const svgHeight = height * vertical;

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const frame = svg?.closest<HTMLElement>("[data-grid-frame]");
    if (!svg || !frame) return;

    const fallbackWeights = getGridCenterWeights(horizontal, vertical);

    const updateFrameWeights = () => {
      const frameRect = frame.getBoundingClientRect();
      const visibleCells = Array.from(
        svg.querySelectorAll<SVGRectElement>("[data-grid-cell]")
      ).flatMap((cell) => {
        const rect = cell.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const isVisible =
          centerX >= frameRect.left &&
          centerX <= frameRect.right &&
          centerY >= frameRect.top &&
          centerY <= frameRect.bottom;

        if (!isVisible) return [];

        return [
          {
            index: Number(cell.dataset.gridCell),
            centerX,
            centerY,
          },
        ];
      });

      if (visibleCells.length === 0) {
        weightsRef.current = fallbackWeights;
        return;
      }

      const minX = Math.min(...visibleCells.map((cell) => cell.centerX));
      const maxX = Math.max(...visibleCells.map((cell) => cell.centerX));
      const minY = Math.min(...visibleCells.map((cell) => cell.centerY));
      const maxY = Math.max(...visibleCells.map((cell) => cell.centerY));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const maxDistance =
        Math.hypot((maxX - minX) / 2, (maxY - minY) / 2) || 1;
      const frameWeights = new Map<number, number>();

      for (const cell of visibleCells) {
        const centerBias =
          1 -
          Math.hypot(cell.centerX - centerX, cell.centerY - centerY) /
            maxDistance;
        frameWeights.set(
          cell.index,
          0.04 + Math.pow(Math.max(centerBias, 0), 3.1)
        );
      }

      weightsRef.current = {
        cells: fallbackWeights.cells.map((cell) => ({
          ...cell,
          weight: frameWeights.get(cell.index) ?? 0.01,
        })),
        maxWeight: Math.max(...frameWeights.values()),
      };
    };

    let frameId = window.requestAnimationFrame(updateFrameWeights);
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(updateFrameWeights);
    });
    observer.observe(frame);

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [horizontal, vertical]);

  useEffect(() => {
    const weightedCells = getGridCenterWeights(horizontal, vertical).cells;

    // Accessibility: the firefly flashes are decorative; keep the static
    // grid but never schedule them for reduced-motion users.
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (weightedCells.length === 0 || prefersReducedMotion) {
      setFlashing([]);
      return;
    }

    const timers = new Set<number>();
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
    const scheduleCell = (
      entry: (typeof weightedCells)[number],
      isInitial: boolean
    ) => {
      const currentWeight =
        weightsRef.current.cells.find((cell) => cell.index === entry.index)
          ?.weight ?? entry.weight;
      const normalizedWeight = currentWeight / weightsRef.current.maxWeight;
      const wait = isInitial
        ? randomUniformDelay(
            MIN_INITIAL_WAIT_MS,
            MAX_INITIAL_WAIT_MS / normalizedWeight
          )
        : randomUniformDelay(
            MIN_WAIT_MS / normalizedWeight,
            MAX_WAIT_MS / normalizedWeight
          );

      scheduleTimeout(() => {
        const flash: Flash = {
          id: nextFlashIdRef.current++,
          index: entry.index,
          intensity: 0.75 + Math.random() * 0.25,
        };

        setFlashing((current) => [...current, flash]);

        // Only reroll the next wait once this blink has fully faded out, so
        // a cell can never restart before its previous blink has ended.
        scheduleTimeout(() => {
          setFlashing((current) =>
            current.filter((active) => active.id !== flash.id)
          );
          scheduleCell(entry, false);
        }, FLASH_DURATION_MS);
      }, wait);
    };

    weightedCells.forEach((entry) => scheduleCell(entry, true));

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setFlashing([]);
    };
  }, [horizontal, vertical]);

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
              fill-opacity: calc(
                var(--firefly-fill) * var(--grid-flash-opacity-scale, 1)
              );
              stroke-opacity: calc(
                var(--firefly-stroke) * var(--grid-flash-opacity-scale, 1)
              );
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
