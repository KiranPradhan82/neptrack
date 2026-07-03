export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'change-me-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh-secret',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY ?? '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY ?? '7d',
  },
  turso: {
    url: process.env.TURSO_DATABASE_URL ?? '',
    authToken: process.env.TURSO_AUTH_TOKEN ?? '',
  },
  redis: {
    url: process.env.REDIS_URL ?? '',
    token: process.env.REDIS_TOKEN ?? '',
  },
  mail: {
    host: process.env.MAIL_HOST ?? 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT ?? '587', 10),
    user: process.env.MAIL_USER ?? '',
    password: process.env.MAIL_PASSWORD ?? '',
    from: process.env.MAIL_FROM ?? '"Neptrack" <noreply@neptrack.app>',
  },
  fcm: {
    serverKey: process.env.FCM_SERVER_KEY ?? '',
  },
  market: {
    openHour: parseInt(process.env.MARKET_OPEN_HOUR ?? '11', 10),
    closeHour: parseInt(process.env.MARKET_CLOSE_HOUR ?? '15', 10),
    openDay: parseInt(process.env.MARKET_OPEN_DAY ?? '0', 10),
    closeDay: parseInt(process.env.MARKET_CLOSE_DAY ?? '4', 10),
  },
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3001',
});