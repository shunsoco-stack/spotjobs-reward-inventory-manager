'use client';

import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { addDays, type Area } from '@/lib/core';

export const AREAS: Area[] = ['A', 'B', 'C', 'D', 'omitted'];
export const money = (n: number) => new Intl.NumberFormat('ja-JP').format(n);
export const shortDate = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
export const weekday = (date: string) => new Intl.DateTimeFormat('ja-JP', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
export const dateLabel = (date: string) => `${shortDate(date)}（${weekday(date)}）`;
export const typeLabel = (type: string) => type === 'refill' ? '補充' : type === 'pickup' ? '取出' : '棚卸';
type KineticStyle = CSSProperties & { '--kinetic-delay'?: string };

export function KineticGlyphs({ text, className = '', startDelay = 30, step = 45 }: { text: string; className?: string; startDelay?: number; step?: number }) {
  return <span key={text} className={`kinetic-glyphs ${className}`.trim()} data-text={text} aria-hidden="true">
    {Array.from(text).map((character, index) => <span
      key={`${character}-${index}`}
      className={`kinetic-glyph ${character === ' ' ? 'space' : ''}`}
      data-character={character}
      style={{ '--kinetic-delay': `${startDelay + index * step}ms` } as KineticStyle}
    >{character === ' ' ? '\u00a0' : character}</span>)}
  </span>;
}

export function newRecordId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}
export function Sheet({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (document.activeElement === document.body && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);
  return <dialog ref={ref} className={`sheet ${wide ? 'wide' : ''}`} aria-labelledby={id} onCancel={event => {
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }}>
    <div className="sheet-handle"/><header className="sheet-header"><h2 id={id}>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="閉じる"><X size={22}/></button></header>
    <div className="sheet-body">{children}</div>
  </dialog>;
}
export type WeekNavigation = 'previous' | 'next' | 'current';

export function WeekPicker({ week, current, onChange }: { week: string; current: string; onChange: (direction: WeekNavigation) => void }) {
  const range = `${shortDate(week)} — ${shortDate(addDays(week, 6))}`;
  const isCurrent = week === current;
  const currentLabel = isCurrent ? '今週' : '今週に戻る';
  return <div className="week-picker">
    <button type="button" className="icon-button" aria-label="前の週" onClick={() => onChange('previous')}><ChevronLeft size={20}/></button>
    <button type="button" className="week-label" aria-label={`${range}、${currentLabel}`} aria-disabled={isCurrent} tabIndex={isCurrent ? -1 : undefined} onClick={() => { if (!isCurrent) onChange('current'); }}>
      {range}<span>{currentLabel}</span>
    </button>
    <button type="button" className="icon-button" aria-label="次の週" disabled={week >= current} onClick={() => onChange('next')}><ChevronRight size={20}/></button>
  </div>;
}
export function Empty({ children }: { children: ReactNode }) { return <div className="empty-state">{children}</div>; }
