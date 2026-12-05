/**
 * The header (SPEC.md §4.1, DESIGN.md §5): logo menu (New, Open, Save), undo and redo, the editable
 * mark name, and Copy SVG / Export. The menu is keyboard-operable: Enter or ↓ opens it, ↑ ↓ move,
 * Enter chooses, Esc closes and returns focus to the logo button.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Logo } from './Logo';

interface Props {
  name: string;
  onRename: (name: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  onExport: () => void;
  onCopy: () => void;
  /** Why Copy SVG is unavailable, if it is. */
  copyBlocked: string | null;
  autosaveOff: boolean;
  mode: 'place' | 'adjust';
  onMode: (mode: 'place' | 'adjust') => void;
}

const UndoIcon = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M5.5 3.5 2.5 6.5l3 3" />
    <path d="M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7" />
  </svg>
);
/** Place: the snap crosshair (a plus with a ring), not a bare "+", which the Shapes list uses for "add". */
const PlaceIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4" /><circle cx="8" cy="8" r="2" /></svg>
);
const AdjustIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 2.5 12.5 8 8.4 8.9 10.9 13.5 9.2 14.4 6.7 9.8 3.5 12.5Z" /></svg>
);
const Chevron = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
);

export function Header(p: Props) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = [
    { label: 'New…', keys: '', run: p.onNew }, // ⌘N belongs to the browser (new window)
    { label: 'Open…', keys: '⌘O', run: p.onOpen },
    { label: 'Save', keys: '⌘S', run: p.onSave },
  ];

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const close = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  const choose = (run: () => void) => { setOpen(false); trigger.current?.focus(); run(); };
  const onMenuKey = (e: KeyboardEvent) => {
    e.stopPropagation();
    const els = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); setOpen(false); trigger.current?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); els[(i + 1) % els.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus(); }
  };

  return (
    <header class="app-header">
      <div class="header-left">
        <button type="button" class="logo-menu" ref={trigger} aria-haspopup="menu" aria-expanded={open} aria-label="File menu"
          onClick={() => setOpen(!open)}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }}>
          <Logo />
          <Chevron />
        </button>
        {open ? (
          <ul class="menu" role="menu" aria-label="File" ref={menu} onKeyDown={onMenuKey}>
            {items.map((it) => (
              <li role="none"><button type="button" role="menuitem" tabIndex={-1} onClick={() => choose(it.run)}>{it.label}{it.keys ? <kbd>{it.keys}</kbd> : null}</button></li>
            ))}
          </ul>
        ) : null}
        <span class="header-divider" aria-hidden="true" />
        <button type="button" class="icon-btn header-icon" aria-label="Undo" title="Undo (⌘Z)" disabled={!p.canUndo} onClick={p.onUndo}><UndoIcon /></button>
        <button type="button" class="icon-btn header-icon" aria-label="Redo" title="Redo (⌘⇧Z)" disabled={!p.canRedo} onClick={p.onRedo}><UndoIcon flip /></button>
        <span class="header-divider" aria-hidden="true" />
        <div class="tools" role="group" aria-label="Tool">
          <button type="button" class="icon-btn header-icon tool" aria-pressed={p.mode === 'place'} aria-label="Place points" aria-keyshortcuts="P" title="Place points (P)" onClick={() => p.onMode('place')}><PlaceIcon /></button>
          <button type="button" class="icon-btn header-icon tool" aria-pressed={p.mode === 'adjust'} aria-label="Adjust" aria-keyshortcuts="V" title="Adjust: select and move (V)" onClick={() => p.onMode('adjust')}><AdjustIcon /></button>
        </div>
      </div>
      <div class="header-centre">
        <input class="mark-name" id="mark-name" aria-label="Mark name" value={p.name} spellcheck={false}
          onChange={(e) => p.onRename((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') (e.target as HTMLInputElement).blur(); }} />
        {p.autosaveOff ? <span class="note warn">Not autosaving</span> : null}
      </div>
      <div class="header-right">
        <button type="button" class="btn" disabled={!!p.copyBlocked} title={p.copyBlocked ?? 'Copy the SVG with the current export settings (⌘⇧C)'} aria-keyshortcuts="Meta+Shift+C" onClick={p.onCopy}>Copy SVG</button>
        <button type="button" class="btn primary" title="Export SVG or PNG (⌘E)" aria-keyshortcuts="Meta+E" onClick={p.onExport}>Export…</button>
      </div>
    </header>
  );
}
