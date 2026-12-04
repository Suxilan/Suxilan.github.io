import { useMemo } from 'preact/hooks';
import { documentOutline } from '../editor/outline';
import type { EditorHandle } from '../editor/types';

export function DocumentOutline({
  source,
  editor,
  line,
  onNavigate,
}: {
  source: string;
  editor?: EditorHandle;
  line: number;
  onNavigate: () => void;
}) {
  const headings = useMemo(() => documentOutline(source), [source]);
  const active = headings.findLast((heading) => heading.line <= line);
  return (
    <nav class="document-outline" aria-label="文章大纲">
      <p class="sidebar-caption">跳转到源码位置 · 不触发编译</p>
      {!headings.length && <p class="sidebar-empty">添加 Markdown 标题后，大纲会显示在这里。</p>}
      {headings.map((heading) => (
        <button
          key={heading.from}
          aria-current={active === heading ? 'location' : undefined}
          style={{ paddingLeft: `${12 + (heading.level - 1) * 12}px` }}
          onClick={() => {
            onNavigate();
            editor?.view.dispatch({ selection: { anchor: heading.from }, scrollIntoView: true });
            requestAnimationFrame(() => editor?.focus());
          }}
        >
          <span>{heading.text}</span>
          <small>{heading.line}</small>
        </button>
      ))}
    </nav>
  );
}
