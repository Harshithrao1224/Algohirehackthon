import { signPayload } from '../utils/hmac';

describe('HMAC signing', () => {
  it('produces consistent sha256 signature', () => {
    const secret = 'test-secret';
    const body = JSON.stringify({ a: 1, b: 'x' });
    const sig1 = signPayload(secret, body);
    const sig2 = signPayload(secret, body);
    expect(sig1).toEqual(sig2);
    expect(sig1).toMatch(/^[a-f0-9]{64}$/);
  });
  it('changes when body changes', () => {
    const secret = 'test-secret';
    const body1 = JSON.stringify({ a: 1 });
    const body2 = JSON.stringify({ a: 2 });
    expect(signPayload(secret, body1)).not.toEqual(signPayload(secret, body2));
  });
});
