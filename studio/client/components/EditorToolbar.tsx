import type { EditorCommandName, EditorCommandOptions, EditorHandle } from '../editor/types';
import { useCallback, useState } from 'preact/hooks';
import { LinkInsertForm } from './LinkInsertForm';
import { ToolbarPopover } from './ToolbarPopover';
import { ToolbarIcon } from './ToolbarIcon';
import { toolVariants } from '../editor/tool-variants';
import { HighlightPicker } from './HighlightPicker';

const groups: Array<Array<[EditorCommandName, string]>> = [
  [['heading2', '标题层级']],
  [
    ['bold', '加粗 (Ctrl+B)'],
    ['italic', '斜体 (Ctrl+I)'],
    ['strike', '删除线'],
    ['highlight', '高亮颜色'],
  ],
  [
    ['quote', '引用'],
    ['bulletList', '无序列表'],
    ['numberedList', '有序列表'],
    ['taskList', '待办列表'],
  ],
  [
    ['link', '链接 (Ctrl+K)'],
    ['image', '图片 URL'],
    ['table', '插入表格'],
  ],
  [
    ['inlineCode', '行内代码'],
    ['codeBlock', '代码语言'],
    ['inlineMath', '行内公式'],
    ['displayMath', '独立公式'],
  ],
  [
    ['notice', '提示块类型'],
    ['sidenote', '边注'],
    ['poem', '诗歌 / 散文诗'],
    ['footnote', '脚注'],
    ['horizontalRule', '分隔线'],
  ],
];

export function EditorToolbar({ editor }: { editor?: EditorHandle }) {
  const [inserting, setInserting] = useState<'link' | 'image'>();
  const [popup, setPopup] = useState<{
    command: EditorCommandName;
    title: string;
    anchor: HTMLButtonElement;
  }>();
  const [size, setSize] = useState({ columns: 1, rows: 1 });
  const close = useCallback(() => setPopup(undefined), []);
  const run = (command: EditorCommandName, options?: EditorCommandOptions) => {
    close();
    setInserting(undefined);
    editor?.run(command, options);
  };
  return (
    <div>
      <div class="editor-toolbar" role="group" aria-label="Markdown formatting">
        {groups.map((group, index) => (
          <div
            class="editor-toolbar__group"
            key={index}
            role="group"
            aria-label={
              ['标题', '文字格式', '列表与引用', '链接与表格', '代码与公式', '扩展格式'][index]
            }
            data-tools={['heading', 'text', 'list', 'insert', 'math', 'extras'][index]}
          >
            {group.map(([command, title]) => {
              const expandable =
                command === 'table' || command === 'highlight' || !!toolVariants[command];
              return (
                <button
                  key={command}
                  type="button"
                  title={title}
                  aria-label={title}
                  disabled={!editor}
                  aria-haspopup={expandable ? 'dialog' : undefined}
                  aria-expanded={expandable ? popup?.command === command : undefined}
                  class={command === 'heading2' ? 'format-heading-trigger' : ''}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(event) => {
                    if (expandable) {
                      setInserting(undefined);
                      setPopup(
                        popup?.command === command
                          ? undefined
                          : { command, title, anchor: event.currentTarget },
                      );
                    } else if (command === 'link' || command === 'image') {
                      close();
                      setInserting(command);
                    } else run(command);
                  }}
                >
                  <ToolbarIcon command={command} />
                  {command === 'heading2' && <span>标题</span>}
                  {expandable && (
                    <span class="format-chevron" aria-hidden="true">
                      ⌄
                    </span>
                  )}
                  {command === 'highlight' && <span class="format-highlight-line" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {popup && (
        <ToolbarPopover
          anchor={popup.anchor}
          label={popup.title}
          columns={popup.command === 'table' ? 8 : popup.command === 'highlight' ? 6 : 1}
          onClose={close}
        >
          {popup.command === 'highlight' ? (
            <HighlightPicker
              onApply={(highlightPair) => run('highlight', { highlightPair })}
              onRemove={() => run('removeHighlight')}
            />
          ) : popup.command === 'table' ? (
            <>
              <div class="format-table-grid" aria-label="表格尺寸">
                {Array.from({ length: 48 }, (_, index) => {
                  const columns = (index % 8) + 1,
                    rows = Math.floor(index / 8) + 1;
                  return (
                    <button
                      type="button"
                      key={index}
                      aria-label={`${columns} 列 × ${rows} 行正文，加一行表头`}
                      class={columns <= size.columns && rows <= size.rows ? 'is-selected' : ''}
                      onMouseEnter={() => setSize({ columns, rows })}
                      onFocus={() => setSize({ columns, rows })}
                      onClick={() => run('table', { columns, rows })}
                    />
                  );
                })}
              </div>
              <div class="format-popover__hint" aria-live="polite">
                {size.columns} 列 × {size.rows} 行正文 · 另含表头
              </div>
              <div class="format-popover__hint">方向键选择 · Enter 插入</div>
            </>
          ) : (
            <div class="format-options">
              {toolVariants[popup.command]?.map((variant, index) => (
                <button
                  type="button"
                  key={variant.label}
                  title={variant.label}
                  aria-label={variant.label}
                  onClick={() => run(popup.command, variant.options)}
                >
                  {
                    <>
                      <span class="format-option-symbol">
                        {popup.command === 'heading2'
                          ? variant.options.headingLevel
                            ? `H${variant.options.headingLevel}`
                            : '¶'
                          : popup.command === 'notice'
                            ? ['i', 'i', '✦', '!', '!'][index]
                            : '‹›'}
                      </span>
                      <span>
                        {popup.command === 'heading2'
                          ? variant.label.replace(/^H\d · /, '')
                          : variant.label}
                      </span>
                    </>
                  }
                </button>
              ))}
            </div>
          )}
        </ToolbarPopover>
      )}
      {inserting && editor && (
        <LinkInsertForm
          key={inserting}
          editor={editor}
          image={inserting === 'image'}
          onClose={() => setInserting(undefined)}
        />
      )}
    </div>
  );
}
