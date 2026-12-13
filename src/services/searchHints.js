const MAX_HINTS = 8;

function normalizeText(value) {
  return value.replace(/\s+/g, '').toLowerCase();
}

export function searchHints(raw, titles = []) {
  if (typeof raw !== 'string') {
    return [];
  }

  const query = raw.trim();
  if (!query) {
    return [];
  }

  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    return [];
  }

  const exactMatches = [];
  const partialMatches = [];
  const seen = new Set();

  if (Array.isArray(titles)) {
    for (const item of titles) {
      if (typeof item !== 'string') {
        continue;
      }

      const cleaned = item.trim();
      if (!cleaned) {
        continue;
      }

      const normalizedTitle = normalizeText(cleaned);
      if (!normalizedTitle || seen.has(normalizedTitle)) {
        continue;
      }

      if (normalizedTitle === normalizedQuery) {
        seen.add(normalizedTitle);
        exactMatches.push(cleaned);
      } else if (normalizedTitle.includes(normalizedQuery)) {
        seen.add(normalizedTitle);
        partialMatches.push(cleaned);
      }
    }
  }

  const results = [...exactMatches, ...partialMatches].slice(0, MAX_HINTS);
  return results.length > 0 ? results : [query];
}
