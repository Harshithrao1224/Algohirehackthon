import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function HealthPage() {
  const [health, setHealth] = useState<any>();
  const [error, setError] = useState('');
  useEffect(() => { api.health().then(setHealth).catch(e => setError(e.message)); }, []);
  return (
    <div className="stack">
      <h1>System Health</h1>
      {error && <div className="badge badge-red">{error}</div>}
      <div className="card" style={{ maxWidth: 600 }}>
        <div className="card-header"><h2 className="card-title">Health Endpoint Response</h2><span className="card-subtitle">Raw JSON</span></div>
        <pre className="code-block" style={{ maxHeight: 240 }}>{JSON.stringify(health, null, 2)}</pre>
      </div>
    </div>
  );
}
