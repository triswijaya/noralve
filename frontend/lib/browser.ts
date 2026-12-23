/** Updates the address bar without a navigation. A null value removes the key. */
export function updateQuery(pairs: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(pairs)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history.replaceState(null, "", url);
}

export const focus = (id: string, scroll = false) =>
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: !scroll });
    if (scroll) el?.scrollIntoView({ block: "nearest" });
  });
