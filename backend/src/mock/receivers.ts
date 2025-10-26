import express from 'express';
import crypto from 'crypto';

const app = express();
app.use(express.json());

function logDelivery(name: string, req: express.Request) {
  const sig = req.header('X-AlgoHire-Signature');
  console.log(`[Receiver:${name}] Event ${req.header('X-AlgoHire-Event-Id')} type=${req.body?.type} signature=${sig?.slice(0,12)} payloadKeys=${Object.keys(req.body?.data||{}).length}`);
}

app.post('/webhooks/jobs', (req, res) => {
  logDelivery('jobs', req);
  res.json({ ok: true, received: true });
});
app.post('/webhooks/candidates', (req, res) => {
  logDelivery('candidates', req);
  res.json({ ok: true });
});
app.post('/webhooks/assessments', (req, res) => {
  logDelivery('assessments', req);
  // Simulate occasional failure for retry testing
  if (Math.random() < 0.3) {
    return res.status(500).json({ error: 'Random failure for retry demo' });
  }
  res.json({ ok: true });
});

// Generic catch-all to help manual tests
app.post('/webhooks/:any', (req, res) => {
  logDelivery(req.params.any, req);
  res.json({ ok: true });
});

const port = parseInt(process.env.RECEIVERS_PORT || '5001', 10);
app.listen(port, () => {
  console.log(`[Mock Receivers] listening on ${port}`);
  console.log('Endpoints:\n  /webhooks/jobs\n  /webhooks/candidates\n  /webhooks/assessments');
});
