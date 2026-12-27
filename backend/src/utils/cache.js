import Redis from "ioredis";

const memoryStore = new Map();
let redisClient = null;
let redisReady = false;

if (process.env.REDIS_URL) {
    redisClient = new Redis(process.env.REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 1000,
    });

    redisClient.on("ready", () => {
        redisReady = true;
    });

    redisClient.on("error", () => {
        redisReady = false;
    });

    redisClient.connect().catch(() => {
        redisReady = false;
    });
}

export async function getCache(key) {
    if (redisClient && redisReady) {
        try {
            const raw = await redisClient.get(key);
            return raw ? JSON.parse(raw) : null;
        } catch {
            // Fallback to memory store
        }
    }

    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        memoryStore.delete(key);
        return null;
    }
    return entry.value;
}

export async function setCache(key, value, ttlSeconds = 60) {
    if (redisClient && redisReady) {
        try {
            await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds);
            return;
        } catch {
            // Fallback to memory store
        }
    }

    if (memoryStore.size > 500) {
        const firstKey = memoryStore.keys().next().value;
        if (firstKey) memoryStore.delete(firstKey);
    }
    memoryStore.set(key, {
        value,
        expiresAt: Date.now() + ttlSeconds * 1000,
    });
}

export async function delCachePattern(prefix) {
    for (const k of memoryStore.keys()) {
        if (k.startsWith(prefix)) {
            memoryStore.delete(k);
        }
    }

    if (redisClient && redisReady) {
        try {
            const keys = await redisClient.keys(`${prefix}*`);
            if (keys.length > 0) {
                await redisClient.del(...keys);
            }
        } catch {
            // Ignore cache eviction error
        }
    }
}
