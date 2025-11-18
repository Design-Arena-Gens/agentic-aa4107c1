"use client";

import { useMemo, useState } from 'react';
import { v4 as uuid } from 'uuid';

type FieldType = 'text' | 'number' | 'date' | 'email' | 'url';

type Field = {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
};

export default function HomePage() {
  const [fields, setFields] = useState<Field[]>([
    { id: uuid(), label: 'Name', type: 'text', required: true },
    { id: uuid(), label: 'Email', type: 'email' },
    { id: uuid(), label: 'Company', type: 'text' }
  ]);

  const [inputMode, setInputMode] = useState<'text' | 'url'>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [sheetId, setSheetId] = useState('');
  const [sheetName, setSheetName] = useState('Leads');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    if (inputMode === 'text') return text.trim().length > 0;
    return url.trim().length > 0;
  }, [inputMode, text, url]);

  function updateField(idx: number, patch: Partial<Field>) {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  }

  function addField() {
    setFields((prev) => [...prev, { id: uuid(), label: 'New Field', type: 'text' }]);
  }

  function removeField(idx: number) {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/agents/append', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields,
          text: inputMode === 'text' ? text : undefined,
          url: inputMode === 'url' ? url : undefined,
          spreadsheetId: sheetId || undefined,
          sheetName: sheetName || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Request failed');
      setResult(data);
      if (data?.rowValues) setRows((prev) => [data.rowValues, ...prev]);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card">
      <form onSubmit={handleSubmit} className="form">
        <section className="section">
          <h2>Data Source</h2>
          <div className="row">
            <label>
              <input
                type="radio"
                checked={inputMode === 'text'}
                onChange={() => setInputMode('text')}
              />
              Paste text
            </label>
            <label>
              <input type="radio" checked={inputMode === 'url'} onChange={() => setInputMode('url')} /> Fetch from URL
            </label>
          </div>
          {inputMode === 'text' ? (
            <textarea
              className="textarea"
              placeholder="Paste content here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
            />
          ) : (
            <input
              className="input"
              placeholder="https://example.com/page"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          )}
        </section>

        <section className="section">
          <h2>Fields</h2>
          <div className="fields">
            {fields.map((field, idx) => (
              <div className="field" key={field.id}>
                <input
                  className="input"
                  value={field.label}
                  onChange={(e) => updateField(idx, { label: e.target.value })}
                />
                <select
                  className="select"
                  value={field.type}
                  onChange={(e) => updateField(idx, { type: e.target.value as FieldType })}
                >
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="email">Email</option>
                  <option value="url">URL</option>
                </select>
                <label className="req">
                  <input
                    type="checkbox"
                    checked={!!field.required}
                    onChange={(e) => updateField(idx, { required: e.target.checked })}
                  />
                  Required
                </label>
                <button type="button" className="btn ghost" onClick={() => removeField(idx)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn" onClick={addField}>
            + Add Field
          </button>
        </section>

        <section className="section">
          <h2>Spreadsheet</h2>
          <div className="grid">
            <input
              className="input"
              placeholder="Google Spreadsheet ID (optional if set in env)"
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
            />
            <input
              className="input"
              placeholder="Sheet name (tab)"
              value={sheetName}
              onChange={(e) => setSheetName(e.target.value)}
            />
          </div>
        </section>

        <div className="actions">
          <button className="btn primary" type="submit" disabled={!canSubmit || submitting}>
            {submitting ? 'Running?' : 'Extract & Append Row'}
          </button>
        </div>
      </form>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="section">
          <h2>Result</h2>
          <pre className="pre">{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}

      {rows.length > 0 && (
        <div className="section">
          <h2>Recent Rows (latest first)</h2>
          <div className="table">
            {rows.map((row, i) => (
              <div className="row" key={i}>
                {row.map((cell: any, j: number) => (
                  <div className="cell" key={j}>
                    {String(cell ?? '')}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="note">
        Tip: Set env vars `OPENAI_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`,
        and `GOOGLE_SPREADSHEET_ID` for full Sheets integration. Without them, a mock fallback is used.
      </div>
    </div>
  );
}
