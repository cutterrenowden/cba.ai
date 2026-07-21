import type { ReactNode } from "react";

export type DataTableColumn<T> = {
  header: string;
  cell: (row: T) => ReactNode;
};

/**
 * Responsive generic table: a real <table> at md: and up, a stacked list of
 * bordered "cards" (one per row, label:value pairs) below md:. Reused by
 * capacity/analyses/reviews/reports tables.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = "No data.",
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  /** Defaults to row index when omitted. */
  rowKey?: (row: T, index: number) => string;
  emptyMessage?: string;
}) {
  const getKey = rowKey ?? ((_row: T, index: number) => String(index));

  if (rows.length === 0) {
    return (
      <p className="rounded-plan-lg border border-outline-variant bg-surface px-4 py-6 text-center font-plan-sans text-body-sm text-on-surface-variant">
        {emptyMessage}
      </p>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-high/60">
              {columns.map((column) => (
                <th
                  key={column.header}
                  className="px-4 py-3 text-left font-plan-sans text-label-caps uppercase tracking-widest text-on-surface"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-plan-sans text-mono-data text-on-surface-variant">
            {rows.map((row, index) => (
              <tr
                key={getKey(row, index)}
                className="border-b border-outline-variant transition-colors hover:bg-surface-container-low"
              >
                {columns.map((column) => (
                  <td key={column.header} className="px-4 py-3 align-top">
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-stack-sm md:hidden">
        {rows.map((row, index) => (
          <div
            key={getKey(row, index)}
            className="rounded-plan-lg border border-outline-variant bg-surface p-stack-md"
          >
            {columns.map((column) => (
              <div
                key={column.header}
                className="flex items-start justify-between gap-4 border-b border-outline-variant/60 py-1.5 last:border-b-0"
              >
                <span className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  {column.header}
                </span>
                <span className="text-right font-plan-sans text-body-sm text-on-surface">
                  {column.cell(row)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
