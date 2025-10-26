import { useEffect, useState } from 'react';
import { api } from '../lib/api';

interface SubForm { name: string; endpointUrl: string; eventTypes: string; }

export default function SubscriptionsPage() {
  const [subs, setSubs] = useState<any[]>([]);
  const [form, setForm] = useState<SubForm>({ name: '', endpointUrl: '', eventTypes: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api.getSubscriptions().then(setSubs).catch(e => setError(e.message)); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      let endpointUrl = form.endpointUrl.trim();
      if (endpointUrl && !/^https?:\/\//i.test(endpointUrl)) {
        endpointUrl = `http://${endpointUrl}`;
      }
      const body = { name: form.name.trim(), endpointUrl, eventTypes: form.eventTypes.split(',').map(s => s.trim()).filter(Boolean) };
      const created = await api.createSubscription(body);
      setSubs(await api.getSubscriptions());
      alert(`Created subscription id=${created.id} secret=${created.secret}`);
      setForm({ name: '', endpointUrl: '', eventTypes: '' });
    } catch (e: any) { setError(e.message); }
    finally { setCreating(false); }
  }
  return (
    <div className="stack">
      <h1>Subscriptions</h1>
      {error && <div className="badge badge-red">{error}</div>}
      <div className="card" style={{ maxWidth: 620 }}>
        <div className="card-header"><h2 className="card-title">Create Subscription</h2><span className="card-subtitle">Webhook Target</span></div>
        <form onSubmit={submit} className="form-grid cols-2" style={{ gap: '0.85rem' }}>
          <div style={{ gridColumn: '1 / -1' }}><input required placeholder="Name" className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
          <div style={{ gridColumn: '1 / -1' }}><input required placeholder="Endpoint URL (e.g. http://localhost:5001/webhooks/jobs)" className="input" value={form.endpointUrl} onChange={e => setForm(f => ({ ...f, endpointUrl: e.target.value }))} /></div>
          <div style={{ gridColumn: '1 / -1' }}><input required placeholder="Event Types (comma)" className="input" value={form.eventTypes} onChange={e => setForm(f => ({ ...f, eventTypes: e.target.value }))} /></div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '.5rem' }}>
            <button disabled={creating} className="btn" type="submit">Create</button>
            <button type="button" disabled={creating} className="btn-secondary" onClick={() => setForm({ name: 'Jobs Listener', endpointUrl: 'http://localhost:5001/webhooks/jobs', eventTypes: 'job.created, job.updated' })}>Example</button>
          </div>
        </form>
      </div>
      <div className="card">
        <div className="card-header"><h2 className="card-title">Existing Subscriptions</h2><span className="card-subtitle">Read-only</span></div>
        <div className="table-wrapper" style={{ maxHeight: 360 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Endpoint</th>
                <th>Event Types</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {subs.map(s => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td className="truncate" title={s.endpointUrl} style={{ maxWidth: 240 }}>{s.endpointUrl}</td>
                  <td>{Array.isArray(s.eventTypes) ? s.eventTypes.join(', ') : ''}</td>
                  <td>{s.isActive ? <span className="badge badge-green">Yes</span> : <span className="badge badge-red">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
