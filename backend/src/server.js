import dns from 'dns';
import { createClient } from '@supabase/supabase-js';
import { loadConfig } from './config.js';
import { createCache } from './cache.js';
import { createApp } from './app.js';

dns.setDefaultResultOrder('ipv4first');

const SUPABASE_TIMEOUT_MS = 10000;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);
  try {
    return await originalFetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
};

const config = loadConfig();
const db = createClient(config.supabaseUrl, config.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const cache = createCache(config.cacheTtlMs);
const app = createApp({ db, cache });

const server = app.listen(config.port, () => {
  console.log(`ZhekaFit API слушает порт ${config.port}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
