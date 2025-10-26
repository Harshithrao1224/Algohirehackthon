const base = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api';
const adminToken = process.env.NEXT_PUBLIC_ADMIN_TOKEN;

async function json<T>(url: string, options?: RequestInit): Promise<T> {
  const headers: Record<string,string> = { 'Content-Type': 'application/json' };
  if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
  const res = await fetch(url, { headers, ...options });
  if (!res.ok) throw new Error(`Request failed ${res.status}`);
  return res.json();
}

export const api = {
  getSubscriptions: () => json<any[]>(`${base}/subscriptions`),
  createSubscription: (body: any) => json<{ id: string; secret: string }>(`${base}/subscriptions`, { method: 'POST', body: JSON.stringify(body) }),
  getEvents: (params?: { type?: string; limit?: number }) => {
    const q = new URLSearchParams();
    q.set('limit', String(params?.limit || 50));
    if (params?.type) q.set('type', params.type);
    return json<any[]>(`${base}/events?${q.toString()}`);
  },
  getEvent: (id: string) => json<any>(`${base}/events/${id}`),
  ingestEvent: (body: any) => json<{ id: string }>(`${base}/events`, { method: 'POST', body: JSON.stringify(body) }),
  getDeliveryLogs: () => json<any[]>(`${base}/delivery-logs`),
  retryDelivery: (id: string) => json<{ retried: boolean }>(`${base}/delivery-logs/${id}/retry`, { method: 'POST' }),
  health: () => json<{ status: string; env: string }>(`${base}/health`),
  metricsText: async () => {
    const headers: Record<string,string> = {};
    if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    const res = await fetch(`${base}/metrics`, { headers });
    if (!res.ok) throw new Error(`Request failed ${res.status}`);
    return res.text();
  },
  stats: () => json<{ events:number; subscriptions:number; deliveries:number; deliveriesSuccess:number; deliveriesFailed:number }>(`${base}/stats`)
};
