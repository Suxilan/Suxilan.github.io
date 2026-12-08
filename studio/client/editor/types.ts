import type { EditorView } from '@codemirror/view';

export type EditorCommandName =
  | 'bold'
  | 'italic'
  | 'highlight'
  | 'removeHighlight'
  | 'sidenote'
  | 'poem'
  | 'heading2'
  | 'heading3'
  | 'quote'
  | 'strike'
  | 'taskList'
  | 'horizontalRule'
  | 'footnote'
  | 'bulletList'
  | 'numberedList'
  | 'link'
  | 'image'
  | 'inlineCode'
  | 'codeBlock'
  | 'inlineMath'
  | 'displayMath'
  | 'table'
  | 'notice';

export type EditorCommandOptions = {
  highlightPair?: { light: string; dark: string };
  highlightColor?: 'yellow' | 'green' | 'blue' | 'pink' | 'purple';
  headingLevel?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  language?: string;
  noticeType?: 'note' | 'info' | 'tip' | 'warning' | 'danger';
  columns?: number;
  rows?: number;
};

export type EditorHandle = {
  view: EditorView;
  run: (command: EditorCommandName, options?: EditorCommandOptions) => void;
  focus: () => void;
};
