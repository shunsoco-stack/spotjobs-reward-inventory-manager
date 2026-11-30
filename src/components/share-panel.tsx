'use client';

import { useMemo, useState } from 'react';
import { ExternalLink, Share2, ShieldCheck, WifiOff } from 'lucide-react';
import type { Calculation } from '@/lib/core';
import { isNativeRuntime, openExternalUrl } from '@/lib/native-runtime';
import { buildPerformanceShareText, CANONICAL_APP_URL, createXShareUrl } from '@/lib/share';
import { SegmentedControl } from './segmented-control';
import styles from './view-controls.module.css';

const sharePeriods = [{ id: 'today', label: '今日' }, { id: 'week', label: '1週間' }] as const;

export default function SharePanel({ todaySummary, weekSummary, today, demo, online }: { todaySummary: Calculation; weekSummary: Calculation; today: string; demo: boolean; online: boolean }) {
  const [selection, setSelection] = useState<{ index: number; direction?: 'forward' | 'backward' }>({ index: 0 });
  const [shareError, setShareError] = useState('');
  const scope = sharePeriods[selection.index].id;
  const summary = scope === 'today' ? todaySummary : weekSummary;
  const text = useMemo(() => buildPerformanceShareText({ scope, summary, today, demo }), [scope, summary, today, demo]);
  const shareUrl = useMemo(() => createXShareUrl(text), [text]);

  return <div className="share-panel">
    <SegmentedControl label="共有する期間" options={sharePeriods} selectedIndex={selection.index} onSelect={index => {
      setSelection(current => index === current.index ? current : { index, direction: index ? 'forward' : 'backward' });
    }} className="share-period"/>

    <div className="share-preview" aria-live="polite" aria-atomic="true">
      <span>投稿内容のプレビュー</span>
      <p key={scope} className={selection.direction ? styles[selection.direction] : undefined} data-segment-direction={selection.direction} data-testid="share-preview">{text}{'\n'}{CANONICAL_APP_URL}</p>
    </div>

    <div className="share-privacy">
      <ShieldCheck size={20} aria-hidden="true"/>
      <p>Xに渡すのは上記の集計だけです。店舗名・メモ・個別履歴は含みません。</p>
    </div>

    {online
      ? <a className="button x-share-button" data-testid="x-share-link" href={shareUrl} target="_blank" rel="noopener noreferrer external" aria-label="Xの共有画面を別画面で開く" onClick={event => {
        if (!isNativeRuntime()) return;
        event.preventDefault();
        setShareError('');
        void openExternalUrl(shareUrl).catch(error => setShareError(error instanceof Error ? error.message : 'Xの共有画面を開けませんでした。'));
      }}><Share2 size={19} aria-hidden="true"/>Xで共有画面を開く<ExternalLink size={17} aria-hidden="true"/></a>
      : <button className="button share-offline-button" type="button" disabled><WifiOff size={19} aria-hidden="true"/>Xへの共有には通信が必要です</button>}
    {shareError && <p className="form-error" role="alert">{shareError}</p>}
    <p className="field-hint">投稿内容はXの画面で確認・編集してから送信できます。このアプリから自動投稿はしません。</p>
  </div>;
}
