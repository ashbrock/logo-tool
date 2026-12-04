/**
 * The Shapes list (SPEC.md §6.12, DESIGN.md §5): the mark's shapes in evaluation order. Click to select a
 * shape's points, Shift-click to add or remove; drag (or Alt+↑ / Alt+↓) to reorder; hide and lock.
 * Hovering a row outlines its shape on the canvas. Flat on purpose: it is the construction recipe.
 */
import { useState } from 'preact/hooks';
import type { Dispatch } from 'preact/hooks';
import type { LogoDocument, Shape } from '../model/types';
import type { ShapeConstruction } from '../pipeline/resolve';
import { contourBounds } from '../export/bounds';
import { writePath } from '../export/write-path';
import type { Action, UiState } from './state';

const ROLE_GLYPH = { add: '+', cut: '−', intersect: '∩' } as const;
const ROLE_NAME = { add: 'add', cut: 'cut', intersect: 'intersect' } as const;

function kindOf(s: Shape): string {
  if (s.paint.kind === 'stroke') return 'line';
  return s.path.vertices.length === 1 ? 'circle' : 'fill';
}

function repeatOf(s: Shape): string {
  const r = s.repeat;
  if (r.kind === 'rotate') return `×${r.count}${r.mirrored ? ' ⇋' : ''}`;
  if (r.kind === 'mirror') return 'mirror';
  if (r.kind === 'translate') return `×${r.count} line`;
  return '';
}

function Thumb({ shape, construction }: { shape: Shape; construction: ShapeConstruction | undefined }) {
  const contours = construction?.contours ?? [];
  const b = contourBounds(contours);
  if (!b) return <span class="thumb" aria-hidden="true" />;
  const w = b.maxX - b.minX, h = b.maxY - b.minY, side = Math.max(w, h, 1e-6), pad = side * 0.12;
  const vb = `${b.minX - (side - w) / 2 - pad} ${b.minY - (side - h) / 2 - pad} ${side + 2 * pad} ${side + 2 * pad}`;
  const d = writePath(contours, { scale: 1, precision: 4 });
  const add = shape.role === 'add';
  return (
    <svg class="thumb" viewBox={vb} aria-hidden="true">
      <path d={d} fill={add ? 'var(--canvas-mark)' : 'none'} stroke={add ? 'none' : 'var(--canvas-cut)'} stroke-width={add ? 0 : (side + 2 * pad) / 16} />
    </svg>
  );
}

const Eye = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25">
    <path d="M1.5 8C3 5 5.3 3.5 8 3.5S13 5 14.5 8C13 11 10.7 12.5 8 12.5S3 11 1.5 8Z" />
    <circle cx="8" cy="8" r="2" />
    {off ? <path d="M2.5 13.5 13.5 2.5" /> : null}
  </svg>
);
const Lock = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25">
    <rect x="3.5" y="7.5" width="9" height="6.5" rx="1" />
    <path d={on ? 'M5.5 7.5V5.5a2.5 2.5 0 0 1 5 0v2' : 'M5.5 7.5V5.5a2.5 2.5 0 0 1 4.9-.7'} />
  </svg>
);

interface Props {
  doc: LogoDocument;
  state: UiState;
  construction: readonly ShapeConstruction[];
  dispatch: Dispatch<Action>;
}

export function ShapesList({ doc, state, construction, dispatch }: Props) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const selected = new Set(doc.shapes.filter((s) => s.path.vertices.some((v) => state.selection.includes(v.id))).map((s) => s.id));

  const select = (s: Shape, add: boolean) => {
    if (s.locked) { dispatch({ type: 'status', text: 'This shape is locked. Unlock it to select its points.' }); return; }
    const ids = s.path.vertices.map((v) => v.id);
    const next = add
      ? (selected.has(s.id) ? state.selection.filter((id) => !ids.includes(id)) : [...state.selection, ...ids])
      : ids;
    if (state.mode !== 'adjust') dispatch({ type: 'mode', mode: 'adjust' });
    dispatch({ type: 'select', ids: next });
  };
  const move = (s: Shape, to: number) => {
    const from = doc.shapes.indexOf(s);
    const delta = to - from;
    if (delta !== 0) dispatch({ type: 'command', command: { type: 'reorderShape', shapeId: s.id, delta }, label: 'Reorder shapes' });
  };
  const setFlag = (s: Shape, flag: 'hidden' | 'locked') => {
    const on = !s[flag];
    dispatch({ type: 'command', command: { type: 'setShapeFlags', shapeId: s.id, [flag]: on }, label: on ? (flag === 'hidden' ? 'Hide shape' : 'Lock shape') : (flag === 'hidden' ? 'Show shape' : 'Unlock shape') });
    if (flag === 'locked' && on) {
      const ids = new Set(s.path.vertices.map((v) => v.id));
      dispatch({ type: 'select', ids: state.selection.filter((id) => !ids.has(id)) });
    }
  };

  if (doc.shapes.length === 0) return <p class="note">No shapes yet. Place points on the canvas to start one.</p>;

  return (
    <ol class="shapes-list" aria-label="Shapes, in the order they are applied" onDragLeave={(e) => { if (e.currentTarget === e.target) setDropAt(null); }}>
      {doc.shapes.map((s, i) => {
        const c = construction.find((k) => k.shapeId === s.id);
        const rep = repeatOf(s);
        return (
          <li key={s.id}
            class={`shape-row${selected.has(s.id) ? ' selected' : ''}${s.hidden ? ' hidden' : ''}${s.locked ? ' locked' : ''}${dragId === s.id ? ' dragging' : ''}${dropAt === i && dragId && dragId !== s.id ? ' drop-target' : ''}`}
            data-shape={s.id}
            draggable
            onDragStart={(e) => { setDragId(s.id); e.dataTransfer?.setData('text/plain', s.id); if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'; }}
            onDragOver={(e) => { if (!dragId) return; e.preventDefault(); setDropAt(i); }}
            onDrop={(e) => { e.preventDefault(); const sh = doc.shapes.find((x) => x.id === dragId); if (sh) move(sh, i); setDragId(null); setDropAt(null); }}
            onDragEnd={() => { setDragId(null); setDropAt(null); }}
            onMouseEnter={() => dispatch({ type: 'hoverShape', shapeId: s.id })}
            onMouseLeave={() => dispatch({ type: 'hoverShape', shapeId: null })}
          >
            <button type="button" class="shape-main" aria-pressed={selected.has(s.id)}
              title={`${ROLE_NAME[s.role]}${s.locked ? ' · locked' : ''}${s.hidden ? ' · hidden' : ''}. Click to select, Shift-click to add, drag or Alt+↑/↓ to reorder.`}
              onClick={(e) => select(s, e.shiftKey)}
              onFocus={() => dispatch({ type: 'hoverShape', shapeId: s.id })}
              onBlur={() => dispatch({ type: 'hoverShape', shapeId: null })}
              onKeyDown={(e) => {
                if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                  e.preventDefault(); e.stopPropagation();
                  move(s, Math.max(0, Math.min(doc.shapes.length - 1, i + (e.key === 'ArrowUp' ? -1 : 1))));
                }
              }}>
              <span class={`role-glyph role-${s.role}`} aria-label={ROLE_NAME[s.role]}>{ROLE_GLYPH[s.role]}</span>
              <Thumb shape={s} construction={c} />
              <span class="shape-label" aria-label={`Shape ${i + 1}, ${kindOf(s)}${rep ? `, repeat ${rep}` : ''}`}>{i + 1} {kindOf(s)}{rep ? <span class="note"> {rep}</span> : null}</span>
            </button>
            <button type="button" class="icon-btn" aria-pressed={!!s.hidden} aria-label={`${s.hidden ? 'Show' : 'Hide'} shape ${i + 1}`} title={s.hidden ? 'Show' : 'Hide (leave out of the mark)'} onClick={() => setFlag(s, 'hidden')}><Eye off={!!s.hidden} /></button>
            <button type="button" class="icon-btn" aria-pressed={!!s.locked} aria-label={`${s.locked ? 'Unlock' : 'Lock'} shape ${i + 1}`} title={s.locked ? 'Unlock' : 'Lock (points can’t be selected)'} onClick={() => setFlag(s, 'locked')}><Lock on={!!s.locked} /></button>
          </li>
        );
      })}
    </ol>
  );
}
