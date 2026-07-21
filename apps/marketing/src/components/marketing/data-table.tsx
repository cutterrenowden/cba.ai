import type { ReactNode } from "react";

export function DataTable({
  columns,
  children,
}: {
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-high/60">
            {columns.map((col) => (
              <th
                key={col}
                className="px-6 py-4 text-left font-sans text-label-caps uppercase tracking-widest text-on-surface last:text-right"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-sans text-mono-data">{children}</tbody>
      </table>
    </div>
  );
}

export function DataTableRow({
  cells,
  onClick,
}: {
  cells: ReactNode[];
  onClick?: () => void;
}) {
  return (
    <tr
      className="group cursor-pointer border-b border-outline-variant transition-colors hover:bg-surface-container-low"
      onClick={onClick}
    >
      {cells.map((cell, i) => (
        <td
          key={i}
          className={`px-6 py-6 ${i === 0 ? "font-semibold text-on-surface" : "text-right text-on-surface-variant"}`}
        >
          {cell}
        </td>
      ))}
    </tr>
  );
}
