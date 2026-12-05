/**
 * Routes a download-bubble progress event to the matching quality row.
 * Multiple simultaneous downloads must never update an unrelated row.
 */
function normalizeProgressType(value) {
  return String(value || "")
    .replace(/\\s*\\[(MP3|MP4|JPG|PNG|WEBP)\\]/gi, "")
    .trim();
}

export function findInlineProgressTarget(activeButtons, detail = {}) {
  const eventTitle = String(detail.title || "");
  const eventType = normalizeProgressType(detail.type);
  if (!eventTitle || !eventType) return null;

  const matches = [...activeButtons].filter((button) => {
    const data = button?.dataset || {};
    return (
      data.moriProgressTitle === eventTitle &&
      normalizeProgressType(data.moriProgressType) === eventType
    );
  });
  // Do not guess when concurrent downloads have indistinguishable metadata.
  return matches.length === 1 ? matches[0] : null;
}
