import { useRef, useState } from 'preact/hooks';

/** Pointer capture keeps a drag continuous over an iframe. Keyboard resizing is equivalent. */
export function PaneDivider({
  label,
  value,
  min,
  max,
  unit,
  onChange,
  onReset,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: 'px' | '%';
  onChange: (value: number) => void;
  onReset: () => void;
}) {
  const start = useRef({ x: 0, value: 0, width: 1 });
  const [dragging, setDragging] = useState(false);
  const change = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      class={`pane-divider${dragging ? ' is-dragging' : ''}`}
      title="拖动调整 · 方向键微调 · 双击恢复"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        start.current = {
          x: event.clientX,
          value,
          width: event.currentTarget.parentElement!.getBoundingClientRect().width,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        change(
          start.current.value +
            (event.clientX - start.current.x) * (unit === '%' ? 100 / start.current.width : 1),
        );
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId);
        setDragging(false);
      }}
      onLostPointerCapture={() => setDragging(false)}
      onDblClick={onReset}
      onKeyDown={(event) => {
        const step = unit === '%' ? 2 : 12;
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'].includes(event.key))
          event.preventDefault();
        if (event.key === 'ArrowLeft') change(value - step);
        if (event.key === 'ArrowRight') change(value + step);
        if (event.key === 'Home') change(min);
        if (event.key === 'End') change(max);
        if (event.key === 'Enter') onReset();
      }}
    />
  );
}
