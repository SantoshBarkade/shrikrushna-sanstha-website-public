export function toBoolean(val: unknown, defaultVal = false): boolean {
  if (val === undefined || val === null) return defaultVal;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (s === '1' || s === 'true') return true;
    if (s === '0' || s === 'false') return false;
  }
  return defaultVal;
}

export function parseTags(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((t) => String(t).trim()).filter(Boolean);
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

export function formatTags(tags?: string[]): string {
  if (!tags || !Array.isArray(tags)) return '';
  return tags.map((t) => t.trim()).filter(Boolean).join(', ');
}
