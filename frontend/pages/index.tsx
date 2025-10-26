import { useEffect, useState } from 'react';
import { api } from '../lib/api';

interface Stats {
  events: number;
  subscriptions: number;
  deliveries: number;
  deliveriesSuccess: number;
  deliveriesFailed: number;
}

export default function Dashboard() {
  const [error, setError] = useState<string>('');
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => {
    api.stats().then(setStats).catch(e => setError(e.message));
  }, []);

  const successRate =
    stats && stats.deliveries > 0 ? stats.deliveriesSuccess / stats.deliveries : 0;
  const failRate = stats && stats.deliveries > 0 ? stats.deliveriesFailed / stats.deliveries : 0;

  return (
    <div className="stack">
      <h1>Webhook Relay Dashboard</h1>
      {error && <div className="badge badge-red">Error: {error}</div>}
      <div className="card" style={{ paddingBottom: '1rem' }}>
        <div className="card-header">
          <h2 className="card-title">Stats Overview</h2>
          <span className="card-subtitle">Realtime Snapshot</span>
        </div>
        <ul className="stats-grid">
          <li className="stat-card">
            <div className="cluster" style={{ justifyContent: 'space-between' }}>
              <span className="stat-label">Events</span>
              <span className="stat-icon">EV</span>
            </div>
            <div className="stat-value">{stats?.events ?? '-'}</div>
            <div className="stat-sub">Total ingested</div>
          </li>
          <li className="stat-card">
            <div className="cluster" style={{ justifyContent: 'space-between' }}>
              <span className="stat-label">Subscriptions</span>
              <span className="stat-icon">SB</span>
            </div>
            <div className="stat-value">{stats?.subscriptions ?? '-'}</div>
            <div className="stat-sub">Registered targets</div>
          </li>
          <li className="stat-card success">
            <div className="cluster" style={{ justifyContent: 'space-between' }}>
              <span className="stat-label">Success</span>
              <span className="stat-icon">OK</span>
            </div>
            <div className="stat-value">{stats?.deliveriesSuccess ?? '-'}</div>
            <div className="stat-bar">
              <span style={{ width: `${(successRate * 100).toFixed(1)}%` }} />
            </div>
            <div className="stat-sub">{(successRate * 100).toFixed(1)}% of deliveries</div>
          </li>
          <li className="stat-card fail">
            <div className="cluster" style={{ justifyContent: 'space-between' }}>
              <span className="stat-label">Failed</span>
              <span className="stat-icon">ER</span>
            </div>
            <div className="stat-value">{stats?.deliveriesFailed ?? '-'}</div>
            <div className="stat-bar fail">
              <span style={{ width: `${(failRate * 100).toFixed(1)}%` }} />
            </div>
            <div className="stat-sub">{(failRate * 100).toFixed(1)}% of deliveries</div>
          </li>
          <li className="stat-card">
            <div className="cluster" style={{ justifyContent: 'space-between' }}>
              <span className="stat-label">Total Deliv.</span>
              <span className="stat-icon">DL</span>
            </div>
            <div className="stat-value">{stats?.deliveries ?? '-'}</div>
            <div className="stat-sub">Attempts recorded</div>
          </li>
        </ul>
      </div>
    </div>
  );
}
