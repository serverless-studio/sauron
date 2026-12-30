import { configureStore } from '@reduxjs/toolkit';
import { errorSuppressionApi } from './api/errorSuppressionApi';
import { slackChannelOverrideApi } from './api/slackChannelOverrideApi';

export const store = configureStore({
  reducer: {
    [errorSuppressionApi.reducerPath]: errorSuppressionApi.reducer,
    [slackChannelOverrideApi.reducerPath]: slackChannelOverrideApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      errorSuppressionApi.middleware,
      slackChannelOverrideApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
