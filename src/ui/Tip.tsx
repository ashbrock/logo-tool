/**
 * Guidance on demand (DESIGN.md §6, "Hint"): a label with a dotted underline that shows a short
 * explanation below it on hover or keyboard focus. Not the browser's title tooltip, which is slow
 * and can't be reached from the keyboard. The text is also the label's accessible description.
 */
import type { ComponentChildren } from 'preact';
import { useId, useState } from 'preact/hooks';

export function Tip({ tip, children, as = 'span', class: cls = '', id, htmlFor }: { tip: string; children: ComponentChildren; as?: 'span' | 'h2' | 'label'; class?: string; id?: string; htmlFor?: string }) {
  const tipId = `tip-${useId()}`;
  const Tag = as as 'span';
  // Open upwards when the label sits in the lower part of the window, so the hint stays on screen.
  const [up, setUp] = useState(false);
  const place = (e: Event) => setUp((e.currentTarget as HTMLElement).getBoundingClientRect().bottom > window.innerHeight * 0.6);
  return (
    <Tag class={`tip-label ${cls}`.trim()} {...(id ? { id } : {})} {...(htmlFor ? { for: htmlFor } : {})}>
      <span class="tip-anchor" tabIndex={0} aria-describedby={tipId} onMouseEnter={place} onFocus={place}>{children}</span>
      <span class={`tip${up ? ' up' : ''}`} role="tooltip" id={tipId}>{tip}</span>
    </Tag>
  );
}
