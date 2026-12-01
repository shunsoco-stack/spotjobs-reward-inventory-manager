'use client';
import { useMemo, useState } from 'react';
import { CSV_RECORD_DATA_HEADER, previewCsvImport, suggestCsvMapping, type ColumnMapping, type ParsedCsv } from '@/lib/csv';
import type { AppData } from '@/lib/storage';
import type { WorkRecord } from '@/lib/core';
import { dateLabel, typeLabel } from './ui';

const fields: { id: keyof ColumnMapping; label: string; required?: boolean }[] = [
  { id: 'date', label: '日付', required: true },
  { id: 'type', label: '作業の種類' },
  { id: 'quantity', label: '本数', required: true },
  { id: 'area', label: '地域' },
  { id: 'earlyCount', label: '早期対象本数' },
  { id: 'note', label: 'メモ' },
];

export default function CsvImportPanel({ parsed, data, onImport }: { parsed: ParsedCsv; data: AppData; onImport: (records: WorkRecord[]) => Promise<boolean> }) {
  const [mapping, setMapping] = useState<ColumnMapping>(() => suggestCsvMapping(parsed.headers));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasRecordData = parsed.headers.includes(CSV_RECORD_DATA_HEADER);
  const preview = useMemo(() => previewCsvImport(parsed, mapping, data.settings, data.records), [parsed, mapping, data.settings, data.records]);

  async function save() {
    setBusy(true);
    setFailed(false);
    try {
      setFailed(!(await onImport(preview.records)));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="csv-import">
    {hasRecordData
      ? <p className="notice">このアプリから出力したCSVです。単価履歴を含む「記録データ（JSON）」列から復元します。他の列を手編集した場合は、JSON列を削除してから取り込んでください。</p>
      : <>
        <p>CSVの列を選び、取り込む内容を確認してください。</p>
        <p className="field-hint">UTF-8形式で、最初の行に見出しを入れてください。作業の省略は補充、地域の省略は設定値を使用します。報酬条件は現在の設定で保存されます。</p>
        <div className="field-grid">{fields.map(field => <label className="field" key={field.id}>
          {field.label}{field.required && '（必須）'}
          <select value={mapping[field.id] ?? -1} disabled={busy} onChange={event => {
            const index = Number(event.target.value);
            setMapping({ ...mapping, [field.id]: index < 0 && !field.required ? undefined : index });
            setFailed(false);
          }}>
            <option value={-1}>列を選択</option>
            {parsed.headers.map((header, index) => <option key={index} value={index}>{header || `列${index + 1}`}</option>)}
          </select>
        </label>)}</div>
      </>}
    <h3>取り込みプレビュー · {preview.records.length}件</h3>
    {preview.errors.length > 0 && <div className="warning" role="alert"><div>
      <strong>{preview.errors.length}件のエラーがあります</strong>
      {preview.errors.slice(0, 8).map(error => <p key={error.row}>{error.row}行目：{error.message}</p>)}
      <p>{hasRecordData ? '元のCSVを確認してください。' : '元のCSVまたは列選択を修正してください。'}</p>
    </div></div>}
    <div className="import-preview-list">{preview.records.slice(0, 20).map(record => <div key={record.id}>
      <span>{dateLabel(record.date)} · {typeLabel(record.type)}</span><strong>{record.quantity}本</strong>
      {record.type === 'refill' && <small>{data.settings.regionNames[record.area]}</small>}
    </div>)}</div>
    {preview.records.length > 20 && <p className="field-hint">先頭20件を表示しています。</p>}
    <p className="notice">既存の記録に追加します。取り込み後の「元に戻す」で取消できます。</p>
    {failed && <p className="form-error" role="alert">保存できませんでした。取り込み内容を確認して、もう一度お試しください。</p>}
    <button type="button" className="button button-primary" disabled={busy || !preview.records.length || !!preview.errors.length} onClick={() => void save()}>
      {busy ? '取り込み中…' : `${preview.records.length}件を取り込む`}
    </button>
  </div>;
}
