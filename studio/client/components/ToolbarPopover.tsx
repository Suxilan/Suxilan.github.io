import { createPortal } from 'preact/compat';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/** A portal keeps formatting controls outside the editor's clipped/scrolling surface. */
export function ToolbarPopover({
  anchor,
  label,
  columns = 1,
  onClose,
  children,
}: {
  anchor: HTMLButtonElement;
  label: string;
  columns?: number;
  onClose: () => void;
  children: ComponentChildren;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    const element = panel.current!;
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      setPosition({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - element.offsetWidth - 8)),
        top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - element.offsetHeight - 8)),
      });
    };
    place();
    element.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!element.contains(event.target as Node) && !anchor.contains(event.target as Node))
        onClose();
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = new ResizeObserver(place);
    observer.observe(anchor);
    observer.observe(element);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer.disconnect();
    };
  }, [anchor, onClose]);
  return createPortal(
    <div
      ref={panel}
      class="format-popover"
      role="dialog"
      aria-label={label}
      style={position}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node))
          onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
          anchor.focus();
          return;
        }
        if ((event.target as HTMLElement).closest('input, textarea, summary')) return;
        const buttons = Array.from(panel.current!.querySelectorAll<HTMLButtonElement>('button'));
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[
          event.key
        ];
        if (step !== undefined || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? buttons.length - 1
                : Math.max(0, Math.min(buttons.length - 1, index + step!));
          buttons[next]?.focus();
        }
      }}
    >
      <div class="format-popover__title">{label}</div>
      {children}
    </div>,
    document.body,
  );
}
