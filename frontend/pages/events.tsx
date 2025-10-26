import { useState, useEffect } from 'react';
import { api } from '../lib/api';

export default function EventsPage() {
  const [type, setType] = useState('job.created');
  const [payload, setPayload] = useState('{}');
  const [result, setResult] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [refreshToggle, setRefreshToggle] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => { (async () => { try { setEvents(await api.getEvents({ limit: 25 })); } catch (e:any){ setError(e.message);} })(); }, [refreshToggle]);
  async function view(id: string) { try { setSelected(await api.getEvent(id)); } catch (e: any) { setError(e.message); } }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const data = JSON.parse(payload);
      const r = await api.ingestEvent({ type, data });
      setResult(r);
    } catch (e: any) {
      setError(e.message);
    }
  }
  return (
    <div className="stack">
      <h1>Events</h1>
      <div className="card" style={{ maxWidth: 560 }}>
        <div className="card-header"><h2 className="card-title">Ingest Event (Manual)</h2><span className="card-subtitle">Testing</span></div>
        <form onSubmit={submit} className="stack-sm">
          <input className="input" value={type} onChange={e => setType(e.target.value)} />
          <textarea className="input" style={{ fontFamily: 'monospace', minHeight: 160 }} value={payload} onChange={e => setPayload(e.target.value)} />
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <button className="btn" type="submit">Send</button>
            <button type="button" className="btn-secondary" onClick={() => setPayload(JSON.stringify({ hello: 'world', t: Date.now() }, null, 2))}>Example JSON</button>
          </div>
        </form>
        {error && <div className="badge badge-red">{error}</div>}
        {result && <pre className="code-block" style={{ marginTop: '.75rem', maxHeight: 170 }}>{JSON.stringify(result, null, 2)}</pre>}
      </div>
      <div className="stack" style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Recent Events</h2><button onClick={() => setRefreshToggle(t => t + 1)} className="btn-ghost" style={{ fontSize: '11px' }}>Refresh</button></div>
          <div className="table-wrapper" style={{ maxHeight: 320 }}>
            <table className="data-table">
              <thead>
                <tr><th>Type</th><th>ID</th><th>Created</th><th></th></tr>
              </thead>
              <tbody>
                {events.map(ev => (
                  <tr key={ev.id}>
                    <td>{ev.type}</td>
                    <td title={ev.id}>{ev.id.slice(0,8)}…</td>
                    <td>{new Date(ev.createdAt).toLocaleTimeString()}</td>
                    <td><button className="btn-ghost" style={{ fontSize: '11px', padding: '.25rem .45rem' }} onClick={() => view(ev.id)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h2 className="card-title">Event Detail</h2></div>
          {selected ? (
            <pre className="code-block" style={{ maxHeight: 300 }}>{JSON.stringify(selected, null, 2)}</pre>
          ) : <div className="text-muted" style={{ fontSize: '13px' }}>Select an event to view its deliveries.</div>}
        </div>
      </div>
    </div>
  );
}
