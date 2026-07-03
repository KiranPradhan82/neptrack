# Neptrack

**Nepal Stock Exchange (NEPSE) Portfolio Management App**

Cross-platform mobile app (Android + iOS) for tracking NEPSE stock holdings, live prices, P&L, price alerts with push notifications, charts, offline support, and dark/light themes.

## Architecture

```
neptrack/
├── backend/          # NestJS REST API + WebSocket server
│   └── src/
│       ├── common/       # Guards, filters, decorators, interceptors
│       ├── config/       # Environment configuration
│       ├── database/     # Drizzle ORM schema + Turso/libSQL connection
│       └── modules/
│           ├── auth/         # JWT auth, register, login, password reset
│           ├── market/       # NEPSE scraping pipeline, WebSocket gateway
│           ├── portfolio/    # Portfolio CRUD
│           ├── holdings/     # Holdings CRUD with P&L
│           ├── alerts/       # Price alert management
│           ├── watchlist/    # Watchlist management
│           ├── notifications/# Push notification (FCM/APNs)
│           └── export/       # CSV/PDF export
│
└── mobile/           # React Native (TypeScript)
    └── src/
        ├── components/   # Reusable UI components
        ├── navigation/   # React Navigation setup
        ├── screens/      # All app screens (16+)
        ├── services/     # API & WebSocket services
        ├── store/        # Redux Toolkit slices
        ├── theme/        # Light/dark theme system
        ├── types/        # TypeScript interfaces
        └── utils/        # Formatters & helpers
```

## Tech Stack

### Backend
- **Framework:** NestJS 10 (TypeScript)
- **Database:** Turso (libSQL/SQLite) via Drizzle ORM
- **Cache:** Upstash Redis (REST API)
- **Real-time:** Socket.IO WebSocket gateway
- **Auth:** JWT (passport-jwt) + bcrypt
- **Scraping:** Axios + Cheerio (NEPSE Alpha, Sharesansar, Merolagani)
- **Email:** Nodemailer
- **Deploy:** Railway (Docker)

### Mobile
- **Framework:** React Native 0.73 + TypeScript
- **State:** Redux Toolkit + redux-persist (MMKV)
- **Navigation:** React Navigation 6
- **Charts:** Victory Native + react-native-chart-kit
- **Offline:** MMKV + SQLite (embedded replicas)
- **Notifications:** FCM (Android) + APNs (iOS)

## Quick Start (Backend)

```bash
cd backend
cp .env.example .env   # Fill in your credentials
npm install
npm run build
npm run start:dev
```

API runs at `http://localhost:3000`
Swagger docs at `http://localhost:3000/api/docs`

## Quick Start (Mobile)

```bash
cd mobile
npm install
npx react-native run-android   # or run-ios
```

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/biometric-login` | Biometric login |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| POST | `/api/v1/auth/logout` | Logout |
| POST | `/api/v1/auth/forgot-password` | Request password reset |
| POST | `/api/v1/auth/reset-password` | Reset password |
| GET | `/api/v1/auth/me` | Get current user |
| PUT | `/api/v1/auth/profile` | Update profile |

### Market (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/market/prices` | All live stock prices |
| GET | `/api/v1/market/indices` | Market indices |
| GET | `/api/v1/market/stock/:symbol` | Stock detail |
| GET | `/api/v1/market/stock/:symbol/history` | Historical prices |
| GET | `/api/v1/market/gainers` | Top gainers |
| GET | `/api/v1/market/losers` | Top losers |
| GET | `/api/v1/market/search?q=` | Search stocks |
| GET | `/api/v1/market/sectors` | Sector performance |
| GET | `/api/v1/market/status` | Market status |

### WebSocket: `/market`
- `subscribe` → `{ symbols: ['NABIL', 'NBL'] }`
- `unsubscribe` → `{ symbols: ['NABIL'] }`
- Events: `price_update`, `index_update`, `market_status`

### Portfolios, Holdings, Alerts, Watchlist, Export
All require Bearer JWT token. See Swagger docs for full details.

## Database Schema

Tables: `users`, `portfolios`, `holdings`, `transactions`, `alerts`, `watchlist`, `stock_prices`, `market_indices`, `refresh_tokens`, `fcm_tokens`, `password_reset_tokens`

Push schema to Turso:
```bash
cd backend
npx drizzle-kit push
```

## Deployment (Railway)

1. Connect GitHub repo to Railway
2. Set environment variables from `.env.example`
3. Railway auto-detects `railway.json` build config
4. Or use Dockerfile directly

## Environment Variables

See `backend/.env.example` for all required variables.

## License

Private - All rights reserved.