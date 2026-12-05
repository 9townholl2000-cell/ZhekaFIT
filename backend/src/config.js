const required = ['SUPABASE_URL', 'SUPABASE_KEY'];

export function loadConfig(env = process.env) {
  const missing = required.filter((name) => !env[name]);
  if (missing.length) {
    throw new Error(`Не заданы переменные окружения: ${missing.join(', ')}`);
  }
  return {
    port: Number(env.PORT) || 3000,
    supabaseUrl: env.SUPABASE_URL,
    supabaseKey: env.SUPABASE_KEY,
    cacheTtlMs: (Number(env.CACHE_TTL_SECONDS) || 300) * 1000,
    corsOrigin: env.CORS_ORIGIN || 'https://zhekafit.localhost',
  };
}
