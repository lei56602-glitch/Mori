/**
 * Routes a download-bubble progress event to the matching quality row.
 * Multiple simultaneous downloads must never update an unrelated row.
 */
export function findInlineProgressTarget(activeButtons, detail = {}) {
  const active = [...activeButtons].filter(Boolean);
  if (active.length === 0) return null;
  if (active.length === 1) return active[0];

  const eventTitle = String(detail.title || "");
  const eventType = String(detail.type || "");
  const matches = active.filter((button) => {
    const data = button?.dataset || {};
    return (
      data.moriProgressTitle === eventTitle &&
      data.moriProgressType === eventType
    );
  });
  return matches.length === 1 ? matches[0] : null;
}
