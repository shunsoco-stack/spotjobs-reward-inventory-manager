import type { CSSProperties } from 'react';
import styles from './view-controls.module.css';

type SegmentedControlProps = {
  label: string;
  options: readonly { id: string; label: string }[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  className: string;
};

export function SegmentedControl({ label, options, selectedIndex, onSelect, className }: SegmentedControlProps) {
  const indicatorStyle = {
    '--segment-count': options.length,
    '--segment-index': selectedIndex,
  } as CSSProperties;

  return <div className={`segmented ${className} ${styles.segments}`} role="group" aria-label={label} style={indicatorStyle}>
    <div className={styles.indicatorTrack} aria-hidden="true"><div className={styles.indicator}/></div>
    {options.map((option, index) => <button
      key={option.id}
      type="button"
      aria-pressed={index === selectedIndex}
      className={`${index === selectedIndex ? 'selected ' : ''}${option.id}`}
      onClick={() => onSelect(index)}
    >{option.label}</button>)}
  </div>;
}
