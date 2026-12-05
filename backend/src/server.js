import { createClient } from '@supabase/supabase-js';
import { loadConfig } from './config.js';
import { createCache } from './cache.js';
import { createApp } from './app.js';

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
