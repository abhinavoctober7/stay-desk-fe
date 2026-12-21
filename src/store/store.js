import { configureStore } from "@reduxjs/toolkit"
import { setupListeners } from "@reduxjs/toolkit/query"
import { apiSlice } from "./apiSlice"
import { toastMiddleware } from "./toastMiddleware"

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiSlice.middleware, toastMiddleware),
})

// Enables refetchOnFocus/refetchOnReconnect behavior for RTK Query hooks.
setupListeners(store.dispatch)
