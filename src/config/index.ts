import dotenv from 'dotenv';
dotenv.config();

function getEnv(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

export const config = {
  get nodeEnv() { return getEnv('NODE_ENV', 'development'); },
  get port() { return parseInt(getEnv('PORT', '5000'), 10); },
  jwt: {
    get secret() { return getEnv('JWT_SECRET', 'default-secret-change-me'); },
    get expiresIn() { return getEnv('JWT_EXPIRES_IN', '7d'); },
  },
  database: {
    get path() { return getEnv('DATABASE_PATH', './data/noor-hotel.db'); },
  },
  rateLimit: {
    get windowMs() { return parseInt(getEnv('RATE_LIMIT_WINDOW_MS', '900000'), 10); },
    get max() { return parseInt(getEnv('RATE_LIMIT_MAX', '100'), 10); },
  },
};
