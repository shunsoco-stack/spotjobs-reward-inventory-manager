import { useRef, type PointerEvent, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import styles from './swipe-record-row.module.css';

const directionThreshold = 10;

type SwipeGesture = {
  pointerId: number;
  startX: number;
  startY: number;
  startOffset: number;
  width: number;
  offset: number;
  dragging: boolean;
};

export function SwipeRecordRow({ children, revealed, onRevealChange, onDelete, deleteLabel }: {
  children: ReactNode;
  revealed: boolean;
  onRevealChange: (revealed: boolean) => void;
  onDelete: () => void;
  deleteLabel: string;
}) {
  const deleteButton = useRef<HTMLButtonElement>(null);
  const gesture = useRef<SwipeGesture | null>(null);
  const suppressClick = useRef(false);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const width = deleteButton.current?.offsetWidth ?? 0;
    if (!width) return;
    suppressClick.current = false;
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: 0,
      width,
      offset: 0,
      dragging: false,
    };
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    if (!event.buttons) {
      finishSwipe(event, false);
      return;
    }
    const front = event.currentTarget;
    const dx = event.clientX - swipe.startX;
    if (!swipe.dragging) {
      const dy = Math.abs(event.clientY - swipe.startY);
      if (Math.max(Math.abs(dx), dy) < directionThreshold) return;
      suppressClick.current = true;
      const horizontal = Math.abs(dx) > dy;
      if (!horizontal) {
        gesture.current = null;
        return;
      }
      const transform = getComputedStyle(front).transform;
      swipe.startOffset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41;
      if (dx > 0 && swipe.startOffset >= 0) {
        gesture.current = null;
        return;
      }
      swipe.dragging = true;
      front.setPointerCapture(event.pointerId);
    }
    swipe.offset = Math.min(0, Math.max(-swipe.width, swipe.startOffset + dx));
    front.style.setProperty('--swipe-drag-offset', `${swipe.offset}px`);
    front.dataset.dragging = '';
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>, settle: boolean) {
    const swipe = gesture.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (!swipe.dragging) return;
    if (settle) onRevealChange(swipe.offset < -swipe.width / 2);
    const front = event.currentTarget;
    delete front.dataset.dragging;
    front.style.removeProperty('--swipe-drag-offset');
  }

  return <div className={styles.row} data-swipe-open={revealed} onKeyDown={event => {
    if (!revealed || event.key !== 'Escape') return;
    event.preventDefault();
    event.currentTarget.querySelector('button')?.focus({ preventScroll: true });
    onRevealChange(false);
  }}>
    <div
      className={styles.front}
      onPointerDown={startSwipe}
      onPointerMove={moveSwipe}
      onPointerUp={event => finishSwipe(event, true)}
      onPointerCancel={event => finishSwipe(event, false)}
      onLostPointerCapture={event => {
        // Touch first captures on the edit button, then transfers here after direction lock.
        if (event.target === event.currentTarget) finishSwipe(event, false);
      }}
      onClickCapture={event => {
        if (!suppressClick.current || event.detail === 0) return;
        event.preventDefault();
        event.stopPropagation();
        suppressClick.current = false;
      }}
    >{children}</div>
    <button
      ref={deleteButton}
      className={styles.deleteButton}
      type="button"
      tabIndex={revealed ? 0 : -1}
      aria-hidden={!revealed}
      aria-label={deleteLabel}
      aria-haspopup="dialog"
      onClick={event => {
        if (!revealed) return;
        event.currentTarget.focus({ preventScroll: true });
        onDelete();
      }}
    ><Trash2 size={18} aria-hidden="true"/>削除</button>
  </div>;
}
