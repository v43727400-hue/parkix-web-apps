import 'dotenv/config';

const requiredInProduction = ['JWT_SECRET', 'DB_PASSWORD'];

if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProduction) {
    if (!process.env[key] || process.env[key].length < 8) {
      throw new Error(`Missing or insecure ${key}. Refusing to start in production.`);
    }
  }
}

const asBool = (value) => ['true', '1', 'yes'].includes(String(value).toLowerCase());

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'parkix-dev-secret-change-before-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieSecure: asBool(process.env.COOKIE_SECURE) || process.env.NODE_ENV === 'production',
  alprMode: process.env.ALPR_MODE === 'real' ? 'real' : 'simulation',
  aiServiceUrl: (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, ''),
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 8000),
  aiInternalToken: process.env.AI_INTERNAL_TOKEN || '',
  simulateSensors: process.env.SIMULATE_SENSORS
    ? ['true', '1', 'yes'].includes(String(process.env.SIMULATE_SENSORS).toLowerCase())
    : process.env.NODE_ENV !== 'production',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'parkix_app',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'parkix_db',
  },
};

if (config.env !== 'production' && config.alprMode === 'simulation') {
  console.info('[parkix] ALPR_MODE=simulation — recognition output is labelled mock data.');
}
