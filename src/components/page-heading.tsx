'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { KineticGlyphs } from './ui';
import type { View } from './work-views';
import styles from './view-controls.module.css';

export function PageHeading({ view, title, date, onBack }: { view: View; title: string; date: string; onBack: () => void }) {
  const collapsible = view === 'history' || view === 'weekly';
  const marker = useRef<HTMLSpanElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!marker.current) return;

    // The marker scrolls away while the heading stays at the top of the viewport.
    const observer = new IntersectionObserver(([entry]) => {
      setCollapsed(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [collapsible]);

  return <>
    {collapsible && <span ref={marker} className={styles.headingMarker} aria-hidden="true"/>}
    <div className={`page-heading${collapsible ? ` ${styles.collapsibleHeading}` : ''}`} data-collapsed={collapsible ? collapsed : undefined}>
      <div>
        {['inventory', 'weekly', 'simulator'].includes(view) && <button type="button" className="text-button back-link" onClick={onBack}><ArrowLeft size={17}/>ホーム</button>}
        <h1><span className="kinetic-readable">{title}</span><KineticGlyphs text={title} startDelay={35} step={42}/></h1>
      </div>
      <span>{date}</span>
    </div>
  </>;
}
