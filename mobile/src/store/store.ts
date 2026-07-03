import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import MMKVStorage from 'react-native-mmkv-storage';
import authReducer from './slices/authSlice';
import portfolioReducer from './slices/portfolioSlice';
import marketReducer from './slices/marketSlice';
import alertsReducer from './slices/alertsSlice';

const MMKV = new MMKVStorage.Loader().initialize();

const persistConfig = {
  key: 'neptrack',
  storage: new MMKVStorage.Adapter(MMKV),
  whitelist: ['auth'],
};

const store = configureStore({
  reducer: {
    auth: persistReducer(persistConfig, authReducer),
    portfolio: portfolioReducer,
    market: marketReducer,
    alerts: alertsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;