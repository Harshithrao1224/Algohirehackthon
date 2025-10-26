import { Request, Response, NextFunction } from 'express';

export function adminAuth(req: Request, res: Response, next: NextFunction) {
  const configured = process.env.ADMIN_TOKEN;
  if (!configured) {
    return res.status(500).json({ error: 'ADMIN_TOKEN not configured' });
  }
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing bearer token' });
  }
  const token = header.substring('Bearer '.length).trim();
  if (token !== configured) {
    return res.status(401).json({ error: 'Invalid admin token' });
  }
  return next();
}
