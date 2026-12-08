import { configureStore } from '@reduxjs/toolkit';
import { mapSlice } from './slices/mapSlice';
import { sensorDataSlice } from './slices/sensorDataSlice';

export const store = configureStore({
  reducer: {
    map: mapSlice.reducer,
    sensors: sensorDataSlice.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    serializableCheck: false,
  })
});
