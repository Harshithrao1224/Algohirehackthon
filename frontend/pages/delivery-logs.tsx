import { useEffect, useState } from 'react';
import { api } from '../lib/api';

function statusBadge(status: string) {
  if (status === 'success') return <span className="badge badge-green">Success</span>;
  if (status === 'pending') return <span className="badge badge-yellow">Pending</span>;
  return <span className="badge badge-red">{status}</span>;
}

export default function DeliveryLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [error, setError] = useState('');
  const refresh = async () => { try { setLogs(await api.getDeliveryLogs()); } catch (e: any) { setError(e.message); } };
  useEffect(() => { refresh(); }, []);
  async function retry(id: string) {
    try { await api.retryDelivery(id); await refresh(); } catch (e: any) { setError(e.message); }
  }
  return (
    <div className="stack">
      <h1>Delivery Logs</h1>
      {error && <div className="badge badge-red">{error}</div>}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Deliveries</h2>
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <button onClick={refresh} className="btn-ghost" style={{ fontSize: '11px' }}>Refresh</button>
          </div>
        </div>
        <div className="table-wrapper" style={{ maxHeight: '70vh' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Subscription</th>
                <th>Attempt</th>
                <th>Status</th>
                <th>Resp</th>
                <th>Latency</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td title={l.eventId}>{l.eventId.slice(0,8)}…</td>
                  <td title={l.subscriptionId}>{l.subscriptionId.slice(0,8)}…</td>
                  <td>{l.attempt}</td>
                  <td>{statusBadge(l.status)}</td>
                  <td>{l.responseStatus ?? '-'}</td>
                  <td>{l.latencyMs ?? '-'}</td>
                  <td>
                    {l.status !== 'success' && <button onClick={() => retry(l.id)} className="btn-ghost" style={{ fontSize: '11px', padding: '.25rem .5rem' }}>Retry</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
