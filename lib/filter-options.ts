/**
 * Options for a vendor/store filter: only live ones. A hidden or inactive one stays in the list only
 * while it is the selected filter (e.g. opened from a link), marked so the admin sees why.
 */
export function liveOptions<T extends { id: string; name: string }>(
  items: readonly T[] | undefined,
  isLive: (item: T) => boolean,
  selected?: string | null,
) {
  return (items ?? [])
    .filter((i) => isLive(i) || i.id === selected)
    .map((i) => ({ value: i.id, label: isLive(i) ? i.name : `${i.name} (inactive)` }));
}
