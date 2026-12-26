import { describe, it, expect, vi } from 'vitest';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import config from '../../astro.config.mjs';
import { runEditorCommand } from '../client/editor/commands.ts';
import {
  highlightOpening,
  highlightPresets,
  normalizeHex,
  readRecentHighlights,
  rememberHighlight,
} from '../client/editor/highlights.ts';
import { formatFigureMarkdown } from '../client/figure-markdown.ts';

const renderer = await config.markdown.processor.createRenderer({});
function editor(doc, anchor = 0, head = doc.length) {
  return {
    state: EditorState.create({ doc, selection: { anchor, head }, extensions: [markdown()] }),
    dispatch(spec) {
      this.state = this.state.update(spec).state;
    },
    focus() {},
  };
}
describe('toolbar source through the production Markdown processor', () => {
  it('preserves poem stanzas through toolbar insertion and rendering', async () => {
    const view = editor('第一行\n第二行\n\n下一节');
    runEditorCommand(view, 'poem');
    const source = view.state.doc.toString();
    expect(source).toContain('{{< poem >}}\n\n第一行\n第二行\n\n下一节\n\n{{< /poem >}}');
    const result = await renderer.render(source);
    expect(result.code).toContain('field-poem');
    expect(result.code).toContain('下一节');
    expect(result.code).not.toContain('{{&lt;');
  });
  it.each(['note', 'info', 'tip', 'warning', 'danger'])(
    'gives %s an accessible real label and decorative icon',
    async (type) => {
      const { code } = await renderer.render(
        `{{< notice ${type} >}}\n正文 **保留**\n{{< /notice >}}`,
      );
      expect(code).toContain('class="field-notice__heading"');
      expect(code).toContain('class="field-notice__icon" aria-hidden="true"');
      expect(code).toContain(type[0].toUpperCase() + type.slice(1) + '</div>');
      expect(code).toContain('<strong>保留</strong>');
    },
  );
  it('accepts the slash-spacing used by historical papers', async () => {
    const { code } = await renderer.render('{{< notice note>}}\n旧文\n{{</ notice >}}');
    expect(code).toContain('field-notice--note');
    expect(code).not.toContain('{{');
  });
  it('isolates a quoted middle paragraph instead of absorbing following prose', async () => {
    const view = editor('前文\n引用\n后文', 3, 5);
    runEditorCommand(view, 'quote');
    const { code } = await renderer.render(view.state.doc.toString());
    expect(code).toContain('<blockquote>\n<p>引用</p>\n</blockquote>\n<p>后文</p>');
  });
  it.each([
    ['compact Notice', '{{< notice tip >}}\n**重点**\n{{< /notice >}}', 'field-notice--tip'],
    [
      'multi paragraph sidenote',
      '{{< sidenote >}}\n第一段\n\n**第二段** $x$\n{{< /sidenote >}}',
      'field-sidenote-block',
    ],
    ['inline sidenote', '正文{{< sidenote >}}**注释**{{< /sidenote >}}继续', 'field-sidenote'],
    [
      'quoted Notice',
      '> {{< notice warning >}}\n> 内容\n> {{< /notice >}}',
      'field-notice--warning',
    ],
    [
      'nested Notice',
      '{{< notice note >}}\n外层\n\n{{< notice tip >}}\n内层\n{{< /notice >}}\n\n末段\n{{< /notice >}}',
      'field-notice--tip',
    ],
  ])('renders %s without leaking shortcodes', async (_, source, className) => {
    const { code } = await renderer.render(source);
    expect(code).toContain(className);
    expect(code).not.toContain('{{');
  });
  it('keeps shortcode examples inside code untouched', async () => {
    const { code } = await renderer.render(
      '```text\n{{< notice tip >}}\nexample\n{{< /notice >}}\n```',
    );
    expect(code).not.toContain('class="field-notice');
    expect(code).toContain('notice tip');
  });
  it.each([
    ['quote', '第一段\n\n第二段', '<blockquote>'],
    ['strike', '文字', '<del>文字</del>'],
    ['taskList', '事项', 'type="checkbox"'],
    ['horizontalRule', '', '<hr'],
    ['footnote', '来源说明', 'data-footnote-ref'],
    ['bulletList', '甲\n乙', '<ul>'],
    ['numberedList', '甲\n乙', '<ol>'],
    ['table', '', '<table>'],
    ['codeBlock', 'print(1)', '<pre'],
    ['heading2', '标题', '<h2'],
  ])('renders toolbar %s using the production processor', async (command, source, expected) => {
    const view = editor(source);
    runEditorCommand(view, command);
    const { code } = await renderer.render(view.state.doc.toString());
    expect(code).toContain(expected);
  });
  it('bounds and deduplicates recent colors without requiring storage access', () => {
    let value = '[]';
    vi.stubGlobal('localStorage', {
      getItem: () => value,
      setItem: (_, next) => {
        value = next;
      },
    });
    try {
      highlightPresets.forEach(rememberHighlight);
      rememberHighlight(highlightPresets[11]);
      expect(readRecentHighlights()).toHaveLength(6);
      expect(readRecentHighlights()[0].light).toBe(highlightPresets[11].light);
      value = '{}';
      expect(readRecentHighlights()).toEqual([]);
      value = 'invalid';
      expect(readRecentHighlights()).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('renders all Notice types with bold, math and multiple paragraphs', async () => {
    for (const noticeType of ['note', 'info', 'tip', 'warning', 'danger']) {
      const view = editor('**重点** $x^2$\n\n第二段');
      runEditorCommand(view, 'notice', { noticeType });
      const { code } = await renderer.render(view.state.doc.toString());
      expect(code).toContain(`field-notice--${noticeType}`);
      expect(code).toContain('<strong>重点</strong>');
      expect(code).toContain('class="katex"');
      expect(code).not.toContain('{{');
    }
  });
  it('renders the existing single-paragraph sidenote syntax', async () => {
    const view = editor('**边注** $x$');
    runEditorCommand(view, 'sidenote');
    const { code } = await renderer.render(view.state.doc.toString());
    expect(code).toContain('field-sidenote');
    expect(code).toContain('<strong>边注</strong>');
    expect(code).toContain('class="katex"');
  });
  it('renders every preset and arbitrary custom hex without losing child formatting', async () => {
    for (const pair of [...highlightPresets, { light: '#1a2b3c', dark: '#abc' }]) {
      const view = editor('**重点** $x$');
      runEditorCommand(view, 'highlight', { highlightPair: pair });
      const { code } = await renderer.render(view.state.doc.toString());
      expect(code).toContain(`--mark-light:${pair.light}`);
      expect(code).toContain('<strong>重点</strong>');
      expect(code).toContain('class="katex"');
    }
  });
  it('rejects injected styles and normalizes short hex', () => {
    expect(normalizeHex('#AbC')).toBe('#aabbcc');
    expect(highlightOpening({ light: 'red;position:fixed', dark: '#000' })).toBeUndefined();
  });
  it('removes a cursor-enclosing mark without touching internal syntax', () => {
    const view = editor('<mark data-color="blue">**重点** $x$</mark>', 26, 26);
    runEditorCommand(view, 'removeHighlight');
    expect(view.state.doc.toString()).toBe('**重点** $x$');
  });
  it('does not remove example tags in inline or fenced code', () => {
    const source = '`<mark>example</mark>`\n\n```html\n<mark>example</mark>\n```';
    const view = editor(source);
    runEditorCommand(view, 'removeHighlight');
    expect(view.state.doc.toString()).toBe(source);
  });
  it('keeps authored ordered-list numbers when display equations interrupt items', async () => {
    const { code } = await renderer.render(
      '1. 甲：\n\n$$\nx\n$$\n\n2. 乙：\n\n$$\ny\n$$\n\n3. 丙：\n',
    );
    expect(code).toContain('<ol start="2" style="counter-reset: note-order 1">');
    expect(code).toContain('<ol start="3" style="counter-reset: note-order 2">');
  });
  it('turns a Studio caption into a semantic figure caption', async () => {
    const source = formatFigureMarkdown('https://example.com/a.png', '余弦度量和点积对比');
    expect(source).toContain('caption=余弦度量和点积对比');
    const { code } = await renderer.render(source);
    expect(code).toContain('<figcaption><span>余弦度量和点积对比</span></figcaption>');
  });
  it('keeps caption text from breaking the Markdown image title', () => {
    const source = formatFigureMarkdown('https://example.com/a.png', '甲 || 乙; "丙"');
    expect(source).not.toContain('|| 乙');
    expect(source).not.toContain(';');
    expect(source).not.toContain('"丙"');
  });
});
