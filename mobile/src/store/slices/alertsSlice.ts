import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AlertsState, Alert } from '@/types';

const initialState: AlertsState = {
  alerts: [],
  loading: false,
  error: null,
};

const alertsSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {
    setAlerts: (state, action: PayloadAction<Alert[]>) => {
      state.alerts = action.payload;
    },
    addAlert: (state, action: PayloadAction<Alert>) => {
      state.alerts.unshift(action.payload);
    },
    updateAlert: (state, action: PayloadAction<Alert>) => {
      const idx = state.alerts.findIndex((a) => a.id === action.payload.id);
      if (idx !== -1) {
        state.alerts[idx] = action.payload;
      }
    },
    removeAlert: (state, action: PayloadAction<string>) => {
      state.alerts = state.alerts.filter((a) => a.id !== action.payload);
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setAlerts, addAlert, updateAlert, removeAlert, setLoading, setError } =
  alertsSlice.actions;

export default alertsSlice.reducer;