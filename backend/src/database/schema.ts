import { sqliteTable, text, integer, real, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

// ============================================================
// Timestamp helper
// ============================================================
const nowTimestamp = () => new Date();

// ============================================================
// 1. users
// ============================================================
export const users = sqliteTable('users', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  avatar: text('avatar'),
  biometricKey: text('biometric_key'),
  isVerified: integer('is_verified', { mode: 'boolean' }).default(false).notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).default(true).notNull(),
  role: text('role', { enum: ['user', 'admin'] }).default('user').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

// ============================================================
// 2. portfolios
// ============================================================
export const portfolios = sqliteTable('portfolios', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  isDefault: integer('is_default', { mode: 'boolean' }).default(false).notNull(),
  color: text('color'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;

// ============================================================
// 3. holdings
// ============================================================
export const holdings = sqliteTable('holdings', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  portfolioId: text('portfolio_id').notNull().references(() => portfolios.id, { onDelete: 'cascade' }),
  symbol: text('symbol').notNull(),
  companyName: text('company_name'),
  sector: text('sector'),
  quantity: integer('quantity').notNull(),
  buyPrice: real('buy_price').notNull(),
  buyDate: text('buy_date'),
  totalInvested: real('total_invested').notNull(),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type Holding = typeof holdings.$inferSelect;
export type NewHolding = typeof holdings.$inferInsert;

// ============================================================
// 4. transactions
// ============================================================
export const transactions = sqliteTable('transactions', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  holdingId: text('holding_id').notNull().references(() => holdings.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['buy', 'sell', 'dividend'] }).notNull(),
  quantity: integer('quantity').notNull(),
  price: real('price').notNull(),
  totalAmount: real('total_amount').notNull(),
  fees: real('fees').default(0).notNull(),
  date: text('date').notNull(),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

// ============================================================
// 5. alerts
// ============================================================
export const alerts = sqliteTable('alerts', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  symbol: text('symbol').notNull(),
  alertType: text('alert_type', { enum: ['above', 'below', 'percent_change'] }).notNull(),
  targetPrice: real('target_price'),
  targetPercent: real('target_percent'),
  currentPrice: real('current_price'),
  isTriggered: integer('is_triggered', { mode: 'boolean' }).default(false).notNull(),
  triggeredAt: integer('triggered_at', { mode: 'timestamp' }),
  isActive: integer('is_active', { mode: 'boolean' }).default(true).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type NewAlert = typeof alerts.$inferInsert;

// ============================================================
// 6. watchlist
// ============================================================
export const watchlist = sqliteTable('watchlist', {
  id: text('id').$defaultFn(() => uuidv4()).primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  symbol: text('symbol').notNull(),
  groupName: text('group_name').default('Default'),
  notes: text('notes'),
  addedAt: integer('added_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type WatchlistItem = typeof watchlist.$inferSelect;
export type NewWatchlistItem = typeof watchlist.$inferInsert;

// ============================================================
// 7. stock_prices (caching historical prices)
// ============================================================
export const stockPrices = sqliteTable('stock_prices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  symbol: text('symbol').notNull(),
  open: real('open'),
  high: real('high'),
  low: real('low'),
  close: real('close'),
  volume: integer('volume'),
  change: real('change'),
  changePercent: real('change_percent'),
  date: text('date').notNull(),
  source: text('source', { enum: ['nepse_alpha', 'sharesansar', 'merolagani'] }),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
}, (table) => ({
  stock_prices_symbol_date_unique: uniqueIndex('stock_prices_symbol_date_unique').on(table.symbol, table.date),
}));

export type StockPrice = typeof stockPrices.$inferSelect;
export type NewStockPrice = typeof stockPrices.$inferInsert;

// ============================================================
// 8. market_indices
// ============================================================
export const marketIndices = sqliteTable('market_indices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  value: real('value'),
  change: real('change'),
  changePercent: real('change_percent'),
  date: text('date').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
}, (table) => ({
  market_indices_name_date_unique: uniqueIndex('market_indices_name_date_unique').on(table.name, table.date),
}));

export type MarketIndex = typeof marketIndices.$inferSelect;
export type NewMarketIndex = typeof marketIndices.$inferInsert;

// ============================================================
// 9. refresh_tokens
// ============================================================
export const refreshTokens = sqliteTable('refresh_tokens', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  isRevoked: integer('is_revoked', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;

// ============================================================
// 10. fcm_tokens (push notifications)
// ============================================================
export const fcmTokens = sqliteTable('fcm_tokens', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull(),
  platform: text('platform', { enum: ['ios', 'android'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
}, (table) => ({
  fcm_tokens_user_id_token_unique: uniqueIndex('fcm_tokens_user_id_token_unique').on(table.userId, table.token),
}));

export type FcmToken = typeof fcmTokens.$inferSelect;
export type NewFcmToken = typeof fcmTokens.$inferInsert;

// ============================================================
// 11. password_reset_tokens
// ============================================================
export const passwordResetTokens = sqliteTable('password_reset_tokens', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  isUsed: integer('is_used', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(nowTimestamp).notNull(),
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type NewPasswordResetToken = typeof passwordResetTokens.$inferInsert;

// ============================================================
// Relations
// ============================================================

// User relations
export const usersRelations = relations(users, ({ many }) => ({
  portfolios: many(portfolios),
  alerts: many(alerts),
  watchlist: many(watchlist),
  refreshTokens: many(refreshTokens),
  fcmTokens: many(fcmTokens),
  passwordResetTokens: many(passwordResetTokens),
}));

// Portfolio relations
export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
  user: one(users, {
    fields: [portfolios.userId],
    references: [users.id],
  }),
  holdings: many(holdings),
}));

// Holding relations
export const holdingsRelations = relations(holdings, ({ one, many }) => ({
  portfolio: one(portfolios, {
    fields: [holdings.portfolioId],
    references: [portfolios.id],
  }),
  transactions: many(transactions),
}));

// Transaction relations
export const transactionsRelations = relations(transactions, ({ one }) => ({
  holding: one(holdings, {
    fields: [transactions.holdingId],
    references: [holdings.id],
  }),
}));

// Alert relations
export const alertsRelations = relations(alerts, ({ one }) => ({
  user: one(users, {
    fields: [alerts.userId],
    references: [users.id],
  }),
}));

// Watchlist relations
export const watchlistRelations = relations(watchlist, ({ one }) => ({
  user: one(users, {
    fields: [watchlist.userId],
    references: [users.id],
  }),
}));

// Refresh token relations
export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, {
    fields: [refreshTokens.userId],
    references: [users.id],
  }),
}));

// FCM token relations
export const fcmTokensRelations = relations(fcmTokens, ({ one }) => ({
  user: one(users, {
    fields: [fcmTokens.userId],
    references: [users.id],
  }),
}));

// Password reset token relations
export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, {
    fields: [passwordResetTokens.userId],
    references: [users.id],
  }),
}));

// ============================================================
// Schema export
// ============================================================
const schema = {
  users,
  portfolios,
  holdings,
  transactions,
  alerts,
  watchlist,
  stockPrices,
  marketIndices,
  refreshTokens,
  fcmTokens,
  passwordResetTokens,
};

export default schema;
export type DatabaseSchema = typeof schema;