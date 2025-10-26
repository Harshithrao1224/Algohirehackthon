import IORedis from 'ioredis';
import { config } from '../config/env';

// Allow a development fallback when Redis is not available.
// Set USE_MEMORY_REDIS=1 to force memory stub.
// Set USE_MEMORY_REDIS_AUTO=1 to auto switch after a few connection errors.
const forceMemory = process.env.USE_MEMORY_REDIS === '1';
const autoMemory = process.env.USE_MEMORY_REDIS_AUTO === '1';

interface SimpleRedisLike {
	get(key: string): Promise<string | null>;
	set(key: string, value: string, ...args: any[]): Promise<'OK'>;
}

class MemoryRedis implements SimpleRedisLike {
	private store = new Map<string, { value: string; expiresAt?: number }>();
	async get(key: string): Promise<string | null> {
		const entry = this.store.get(key);
		if (!entry) return null;
		if (entry.expiresAt && Date.now() > entry.expiresAt) {
			this.store.delete(key);
			return null;
		}
		return entry.value;
	}
	async set(key: string, value: string, mode?: string, ttl?: number): Promise<'OK'> {
		let expiresAt: number | undefined;
		if (mode === 'EX' && typeof ttl === 'number') {
			expiresAt = Date.now() + ttl * 1000;
		}
		this.store.set(key, { value, expiresAt });
		return 'OK';
	}
}

let redis: any;
let usingMemory = false;

function switchToMemory(reason: string) {
	if (usingMemory) return;
	redis = new MemoryRedis();
	usingMemory = true;
	// eslint-disable-next-line no-console
	console.warn(`[DEV] Switched to in-memory Redis fallback: ${reason}`);
}

if (forceMemory) {
	switchToMemory('forced (USE_MEMORY_REDIS=1)');
} else {
	redis = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
	let lastLog = 0;
	let errorCount = 0;
	redis.on('error', (err: any) => {
		const now = Date.now();
		if (now - lastLog > 10000) { // log at most every 10s
			lastLog = now;
			// eslint-disable-next-line no-console
			console.error('[Redis] connection error:', err?.code || err?.message);
			if (process.env.REDIS_OPTIONAL === '1') {
				console.warn('[Redis] REDIS_OPTIONAL=1 set. Will auto-swap to memory after first error.');
			}
		}
		errorCount++;
		if (process.env.REDIS_OPTIONAL === '1' && errorCount === 1) {
			switchToMemory('REDIS_OPTIONAL=1 immediate swap on first error');
			return;
		}
		if (autoMemory && errorCount >= 5 && !usingMemory) {
			switchToMemory('auto after 5 errors (USE_MEMORY_REDIS_AUTO=1)');
		}
	});
}

export { redis, usingMemory };
