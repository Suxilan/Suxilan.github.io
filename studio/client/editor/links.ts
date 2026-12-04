/** URL insertion does not fetch assets or accept executable/custom protocols. */
export function validInsertionUrl(value: string): boolean {
  if (!value || /[\s<>\x00-\x1f]/.test(value)) return false;
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
    try {
      return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }
  return !value.startsWith('//') && !value.includes('\\');
}
