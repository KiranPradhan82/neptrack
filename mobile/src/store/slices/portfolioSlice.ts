import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { PortfolioState, Portfolio, Holding, Transaction } from '@/types';
import { portfolio_service } from '@/services/portfolio.service';

const initialState: PortfolioState = {
  portfolios: [],
  selectedPortfolio: null,
  holdings: [],
  transactions: [],
  loading: false,
  error: null,
};

export const fetchPortfolios = createAsyncThunk(
  'portfolio/fetchPortfolios',
  async (_, { rejectWithValue }) => {
    try {
      const data = await portfolio_service.getPortfolios();
      return data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.message || 'Failed to fetch portfolios');
    }
  },
);

export const fetchPortfolioDetail = createAsyncThunk(
  'portfolio/fetchPortfolioDetail',
  async (portfolioId: string, { rejectWithValue }) => {
    try {
      const data = await portfolio_service.getPortfolio(portfolioId);
      return data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.message || 'Failed to fetch portfolio');
    }
  },
);

export const createPortfolio = createAsyncThunk(
  'portfolio/createPortfolio',
  async (
    { name, description }: { name: string; description?: string },
    { rejectWithValue },
  ) => {
    try {
      const data = await portfolio_service.createPortfolio({ name, description });
      return data;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.message || 'Failed to create portfolio');
    }
  },
);

export const deletePortfolio = createAsyncThunk(
  'portfolio/deletePortfolio',
  async (portfolioId: string, { rejectWithValue }) => {
    try {
      await portfolio_service.deletePortfolio(portfolioId);
      return portfolioId;
    } catch (error: any) {
      return rejectWithValue(error?.response?.data?.message || 'Failed to delete portfolio');
    }
  },
);

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState,
  reducers: {
    setPortfolios: (state, action: PayloadAction<Portfolio[]>) => {
      state.portfolios = action.payload;
    },
    setSelectedPortfolio: (state, action: PayloadAction<Portfolio | null>) => {
      state.selectedPortfolio = action.payload;
    },
    setHoldings: (state, action: PayloadAction<Holding[]>) => {
      state.holdings = action.payload;
    },
    setTransactions: (state, action: PayloadAction<Transaction[]>) => {
      state.transactions = action.payload;
    },
    addPortfolio: (state, action: PayloadAction<Portfolio>) => {
      state.portfolios.push(action.payload);
    },
    updatePortfolio: (state, action: PayloadAction<Portfolio>) => {
      const idx = state.portfolios.findIndex((p) => p.id === action.payload.id);
      if (idx !== -1) {
        state.portfolios[idx] = action.payload;
      }
      if (state.selectedPortfolio?.id === action.payload.id) {
        state.selectedPortfolio = action.payload;
      }
    },
    removePortfolio: (state, action: PayloadAction<string>) => {
      state.portfolios = state.portfolios.filter((p) => p.id !== action.payload);
      if (state.selectedPortfolio?.id === action.payload) {
        state.selectedPortfolio = null;
      }
    },
    addHolding: (state, action: PayloadAction<Holding>) => {
      state.holdings.push(action.payload);
    },
    updateHolding: (state, action: PayloadAction<Holding>) => {
      const idx = state.holdings.findIndex((h) => h.id === action.payload.id);
      if (idx !== -1) {
        state.holdings[idx] = action.payload;
      }
    },
    removeHolding: (state, action: PayloadAction<string>) => {
      state.holdings = state.holdings.filter((h) => h.id !== action.payload);
    },
    updateHoldingPrice: (
      state,
      action: PayloadAction<{ symbol: string; price: number; change: number; changePercent: number }>,
    ) => {
      state.holdings = state.holdings.map((h) => {
        if (h.symbol === action.payload.symbol) {
          const currentPrice = action.payload.price;
          const currentValue = h.quantity * currentPrice;
          const pnl = currentValue - h.totalInvested;
          const pnlPercent =
            h.totalInvested > 0 ? (pnl / h.totalInvested) * 100 : 0;
          return {
            ...h,
            currentPrice,
            currentValue,
            pnl,
            pnlPercent,
            change: action.payload.change,
            changePercent: action.payload.changePercent,
          };
        }
        return h;
      });
    },
    clearPortfolioData: (state) => {
      state.selectedPortfolio = null;
      state.holdings = [];
      state.transactions = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPortfolios.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPortfolios.fulfilled, (state, action) => {
        state.loading = false;
        state.portfolios = action.payload;
      })
      .addCase(fetchPortfolios.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchPortfolioDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPortfolioDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedPortfolio = action.payload.portfolio;
        state.holdings = action.payload.holdings || [];
        state.transactions = action.payload.transactions || [];
      })
      .addCase(fetchPortfolioDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createPortfolio.fulfilled, (state, action) => {
        state.portfolios.push(action.payload);
      })
      .addCase(deletePortfolio.fulfilled, (state, action) => {
        state.portfolios = state.portfolios.filter(
          (p) => p.id !== action.payload,
        );
        if (state.selectedPortfolio?.id === action.payload) {
          state.selectedPortfolio = null;
          state.holdings = [];
          state.transactions = [];
        }
      });
  },
});

export const {
  setPortfolios,
  setSelectedPortfolio,
  setHoldings,
  setTransactions,
  addPortfolio,
  updatePortfolio,
  removePortfolio,
  addHolding,
  updateHolding,
  removeHolding,
  updateHoldingPrice,
  clearPortfolioData,
} = portfolioSlice.actions;

export default portfolioSlice.reducer;