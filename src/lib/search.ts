export function searchTerms(query: string) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

// Bound Latin words and numbers, but allow Chinese text directly beside them.
// Escape literal technical terms such as C++, .NET and Q/K/V.
export function termPattern(term: string) {
  const start = /^[a-z0-9]/i.test(term) ? '(?:^|[^a-z0-9])' : '';
  const end = /[a-z0-9]$/i.test(term) ? '(?![a-z0-9])' : '';
  const literal = term.replace(/[.*+?^${}()[\]\\|]/g, '\\$&');
  return new RegExp(start + literal + end, 'i');
}
