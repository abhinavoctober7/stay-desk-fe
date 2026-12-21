import { configureStore } from "@reduxjs/toolkit"

// Root store. Feature slices (auth, tenant context, reservations, …) attach
// here as the corresponding backend modules come online. A plain pass-through
// reducer stands in until the first real slice lands — an empty `{}` reducer
// map makes Redux warn on every dispatch.
export const store = configureStore({
  reducer: (state = {}) => state,
})
