import { useState } from 'preact/hooks';
import {
  highlightInk,
  highlightPresets,
  normalizeHex,
  readRecentHighlights,
  rememberHighlight,
  type HighlightPair,
} from '../editor/highlights';

export function HighlightPicker({
  onApply,
  onRemove,
}: {
  onApply: (pair: HighlightPair) => void;
  onRemove: () => void;
}) {
  const [recent] = useState(readRecentHighlights);
  const [light, setLight] = useState('#eadcb2');
  const [dark, setDark] = useState('#665c38');
  const lightHex = normalizeHex(light),
    darkHex = normalizeHex(dark);
  const apply = (pair: HighlightPair) => {
    rememberHighlight(pair);
    onApply(pair);
  };
  return (
    <div class="highlight-picker">
      <div class="format-swatches" aria-label="常用高亮颜色">
        {highlightPresets.map(({ label, light, dark }) => (
          <button
            type="button"
            title={label}
            aria-label={label}
            onClick={() => apply({ light, dark })}
          >
            <span class="format-swatch" style={{ background: light }} />
            <small>{label}</small>
          </button>
        ))}
      </div>
      {recent.length > 0 && (
        <>
          <div class="format-popover__hint">最近使用</div>
          <div class="format-swatches" aria-label="最近使用的颜色">
            {recent.map((pair) => (
              <button
                type="button"
                title={`${pair.light} / ${pair.dark}`}
                aria-label={`使用 ${pair.light}，暗色 ${pair.dark}`}
                onClick={() => apply(pair)}
              >
                <span class="format-swatch" style={{ background: pair.light }} />
              </button>
            ))}
          </div>
        </>
      )}
      <details class="highlight-custom">
        <summary>更多颜色 · 自定义</summary>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (lightHex && darkHex) apply({ light: lightHex, dark: darkHex });
          }}
        >
          {[
            { label: '浅色模式', value: light, hex: lightHex, set: setLight },
            { label: '暗色模式', value: dark, hex: darkHex, set: setDark },
          ].map(({ label, value, hex, set }) => (
            <div class="highlight-color-field">
              <label>
                {label}
                <input
                  aria-label={`${label} HEX`}
                  value={value}
                  spellcheck={false}
                  onInput={(event) => set(event.currentTarget.value)}
                  aria-invalid={!hex}
                />
              </label>
              <input
                type="color"
                aria-label={`${label}取色器`}
                value={hex ?? '#000000'}
                onInput={(event) => set(event.currentTarget.value)}
              />
            </div>
          ))}
          {(!lightHex || !darkHex) && (
            <p class="format-popover__hint" role="alert">
              请输入 #RGB 或 #RRGGBB 格式的颜色。
            </p>
          )}
          <div class="highlight-preview" aria-label="颜色示例">
            <span
              style={{ background: lightHex, color: lightHex ? highlightInk(lightHex) : undefined }}
            >
              浅色示例 Aa
            </span>
            <span
              style={{ background: darkHex, color: darkHex ? highlightInk(darkHex) : undefined }}
            >
              暗色示例 Aa
            </span>
          </div>
          <p class="format-popover__hint">背景色保持所选值；文字自动选黑或白，保证对比度。</p>
          <button type="submit" class="highlight-apply" disabled={!lightHex || !darkHex}>
            应用自定义颜色
          </button>
        </form>
      </details>
      <button type="button" class="highlight-remove" onClick={onRemove}>
        取消选区或光标所在的高亮
      </button>
    </div>
  );
}
