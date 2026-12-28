// The same rules as in the API. Angular's own maxLength() would also limit the field itself,
// and the browser then cuts off pasted text without saying so.
export function checkText(text: string, limit: number, blankMessage: string) {
  if (!text.trim()) {
    return { kind: 'blank', message: blankMessage };
  }
  return text.length > limit
    ? { kind: 'tooLong', message: `Use up to ${limit} characters. This text has ${text.length}` }
    : null;
}
