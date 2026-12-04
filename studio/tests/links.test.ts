import { expect, test } from 'vitest';
import { validInsertionUrl } from '../client/editor/links';

test('image and link insertion only accepts web and relative URLs', () => {
  for (const url of [
    'https://example.com/photo.png?q=1',
    '/images/a.webp',
    '../figure.jpg',
    '#section',
  ])
    expect(validInsertionUrl(url)).toBe(true);
  for (const url of [
    '',
    'javascript:alert(1)',
    'data:image/png;base64,a',
    'file:///C:/a.jpg',
    '//host/a',
    'https://',
    'a\nb',
    'https://host/<a>',
  ])
    expect(validInsertionUrl(url)).toBe(false);
});
