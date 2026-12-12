import authReducer from '../features/auth/authSlice'
import customerSessionReducer from '../features/customer/table-session/sessionSlice'
import { configureStore } from '@reduxjs/toolkit'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    customerSession: customerSessionReducer,
  },
})
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
