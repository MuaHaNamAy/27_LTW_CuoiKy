import { configureStore } from '@reduxjs/toolkit';
import attemptReducer from './attemptSlice';

export const store = configureStore({
  reducer: {
    attempt: attemptReducer,
  },
});