"use client";

import { useCallback, useState } from "react";

/**
 * Row-selection state for the admin tables.
 *
 * Selection is stored as raw ids but always *read back* filtered against the
 * ids currently on screen. A refetch or a filter change can therefore never
 * leave a hidden row selected, so a bulk action can only ever act on rows the
 * admin can actually see.
 */
export function useBulkSelection(visibleIds: number[]) {
  const [rawSelectedIds, setRawSelectedIds] = useState<number[]>([]);

  const visible = new Set(visibleIds);
  const selectedIds = rawSelectedIds.filter((id) => visible.has(id));

  const isAllSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const isSomeSelected = selectedIds.length > 0 && !isAllSelected;

  const toggleOne = useCallback((id: number) => {
    setRawSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const toggleAll = useCallback(() => {
    setRawSelectedIds((prev) => {
      const allOn =
        visibleIds.length > 0 && visibleIds.every((id) => prev.includes(id));
      return allOn
        ? prev.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...prev, ...visibleIds]));
    });
  }, [visibleIds]);

  const clear = useCallback(() => setRawSelectedIds([]), []);

  const isSelected = useCallback(
    (id: number) => selectedIds.includes(id),
    [selectedIds]
  );

  return {
    selectedIds,
    selectedCount: selectedIds.length,
    isAllSelected,
    isSomeSelected,
    isSelected,
    toggleOne,
    toggleAll,
    clear,
  };
}
