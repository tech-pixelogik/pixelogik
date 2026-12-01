/** Returns every sub-category an item belongs to (supports legacy single `subcategory`). */
export function itemSubcategories(item: {
  subcategory?: string;
  subcategories?: string[];
}): string[] {
  const list =
    Array.isArray(item.subcategories) && item.subcategories.length > 0
      ? item.subcategories
      : item.subcategory
      ? [item.subcategory]
      : [];
  return list.map((s) => String(s).trim()).filter(Boolean);
}

export function hasSubcategory(
  item: { subcategory?: string; subcategories?: string[] },
  name: string
): boolean {
  const q = name.toLowerCase();
  return itemSubcategories(item).some((s) => s.toLowerCase() === q);
}
