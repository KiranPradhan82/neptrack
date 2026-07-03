import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { MarketState, StockPrice, MarketIndex } from '@/types';

const initialState: MarketState = {
  prices: {},
  indices: [],
  searchResults: [],
  gainers: [],
  losers: [],
  loading: false,
  error: null,
  isMarketOpen: false,
};

const marketSlice = createSlice({
  name: 'market',
  initialState,
  reducers: {
    setPrices: (state, action: PayloadAction<Record<string, StockPrice>>) => {
      state.prices = action.payload;
    },
    updatePrice: (state, action: PayloadAction<StockPrice>) => {
      state.prices[action.payload.symbol] = action.payload;
    },
    setIndices: (state, action: PayloadAction<MarketIndex[]>) => {
      state.indices = action.payload;
    },
    updateIndex: (state, action: PayloadAction<MarketIndex>) => {
      const idx = state.indices.findIndex((i) => i.name === action.payload.name);
      if (idx !== -1) {
        state.indices[idx] = action.payload;
      } else {
        state.indices.push(action.payload);
      }
    },
    setSearchResults: (state, action: PayloadAction<StockPrice[]>) => {
      state.searchResults = action.payload;
    },
    setGainers: (state, action: PayloadAction<StockPrice[]>) => {
      state.gainers = action.payload;
    },
    setLosers: (state, action: PayloadAction<StockPrice[]>) => {
      state.losers = action.payload;
    },
    setMarketOpen: (state, action: PayloadAction<boolean>) => {
      state.isMarketOpen = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearSearch: (state) => {
      state.searchResults = [];
    },
  },
});

export const {
  setPrices,
  updatePrice,
  setIndices,
  updateIndex,
  setSearchResults,
  setGainers,
  setLosers,
  setMarketOpen,
  setLoading,
  setError,
  clearSearch,
} = marketSlice.actions;

export default marketSlice.reducer;