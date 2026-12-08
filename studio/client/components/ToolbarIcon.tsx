import type { EditorCommandName } from '../editor/types';

const paths: Partial<Record<EditorCommandName, string>> = {
  strike: 'M17 6c-4-3-11-1-10 3m0 7c3 3 10 2 10-1M3 12h18',
  taskList: 'M3 5h7v7H3Zm1 3 2 2 3-4M14 7h7M14 12h7M3 18h18',
  horizontalRule: 'M3 12h18',
  footnote: 'M5 17h8M9 17V7l-3 2m10-5h4m-2-2v4',
  highlight: 'm7 14 7-9 5 4-8 8H7v-3Zm0 3-3 3h6',
  inlineCode: 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 14',
  codeBlock: 'M4 4h16v16H4Zm4 5-3 3 3 3m8-6 3 3-3 3',
  quote: 'M4 6h6v7H5c0 3 2 4 4 4M14 6h6v7h-5c0 3 2 4 4 4',
  bulletList: 'M4 6h1m-1 6h1m-1 6h1M9 6h11M9 12h11M9 18h11',
  numberedList: 'M3 4h1v5M3 9h3M3 14h3v2l-3 3h3M10 6h10M10 12h10M10 18h10',
  link: 'm10 13 4-4m-5 6-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m2 0 2-2a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0',
  image: 'M3 4h18v16H3Zm0 12 5-5 5 5 3-3 5 5M15 8h1',
  table: 'M3 4h18v16H3Zm0 5h18M3 14h18M9 4v16m6-16v16',
  poem: 'M5 5h14M5 10h9M5 15h12M5 20h7',
  notice: 'M4 4h16v16H4Zm8 5v4m0 3v.1',
  sidenote: 'M3 5h11M3 10h11M3 15h7M18 5v14m3-14v14',
};
export function ToolbarIcon({ command }: { command: EditorCommandName }) {
  const glyph = { heading2: 'H', bold: 'B', italic: 'I', inlineMath: 'ƒx', displayMath: '∑' }[
    command as string
  ];
  if (glyph)
    return (
      <span aria-hidden="true" class={`format-glyph format-glyph--${command}`}>
        {glyph}
      </span>
    );
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[command]} />
    </svg>
  );
}
