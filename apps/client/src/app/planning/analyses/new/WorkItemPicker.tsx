"use client";

import { useMemo, useState } from "react";
import type { ExternalWorkItemResponse } from "@cba/contracts";

import { Checkbox, Input } from "@/components/planning/ui";

/**
 * Checkbox list + text filter over `dataSource.getWorkItems()` results.
 * Selecting items builds the `externalKeys` array for `workItemSource`;
 * selecting none means "all synced items" per `WorkItemSourceSchema`'s doc
 * comment (externalKeys omitted).
 */
export function WorkItemPicker({
  items,
  selectedKeys,
  onChange,
}: {
  items: ExternalWorkItemResponse[];
  selectedKeys: string[];
  onChange: (keys: string[]) => void;
}) {
  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(needle) || item.externalKey.toLowerCase().includes(needle),
    );
  }, [items, filter]);

  function toggle(key: string) {
    if (selectedKeys.includes(key)) {
      onChange(selectedKeys.filter((k) => k !== key));
    } else {
      onChange([...selectedKeys, key]);
    }
  }

  if (items.length === 0) {
    return (
      <p className="font-plan-sans text-body-sm text-on-surface-variant">
        No synced Jira work items found. Sync Jira from{" "}
        <a href="/planning/integrations" className="text-gold underline-offset-4 hover:underline">
          Integrations
        </a>{" "}
        first.
      </p>
    );
  }

  return (
    <div>
      <Input
        type="text"
        placeholder="Filter by title or key..."
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        className="mb-stack-sm"
      />
      <div className="max-h-72 overflow-y-auto rounded-plan-lg border border-outline-variant">
        {filtered.length === 0 ? (
          <p className="p-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            No work items match &ldquo;{filter}&rdquo;.
          </p>
        ) : (
          filtered.map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-2 border-b border-outline-variant/60 px-3 py-2 last:border-b-0 hover:bg-surface-container-low"
            >
              <Checkbox
                checked={selectedKeys.includes(item.externalKey)}
                onChange={() => toggle(item.externalKey)}
                className="mt-0.5"
              />
              <span className="flex-1">
                <span className="block font-plan-sans text-body-sm text-on-surface">{item.title}</span>
                <span className="block font-plan-sans text-body-sm text-on-surface-variant">
                  {item.externalKey} &middot; {item.status}
                </span>
              </span>
            </label>
          ))
        )}
      </div>
      <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {selectedKeys.length === 0
          ? "No items selected: all synced items will be included."
          : `${selectedKeys.length} item${selectedKeys.length === 1 ? "" : "s"} selected.`}
      </p>
    </div>
  );
}
