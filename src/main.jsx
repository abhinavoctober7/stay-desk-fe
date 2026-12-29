import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import './index.css'
import { store } from './store/store'
import { AuthProvider } from './lib/AuthContext'
import { ThemeProvider, useTheme } from './lib/ThemeContext'
import App from './App.jsx'

// Toaster's own `theme` prop needs the live value, not a hardcoded one, so
// this sits inside ThemeProvider rather than alongside it.
function Root() {
  const { theme } = useTheme()
  return (
    <>
      <App />
      <Toaster
        position="top-right"
        theme={theme}
        richColors
        closeButton
        toastOptions={{
          style: {
            background: 'var(--surface)',
            color: 'var(--foreground)',
            border: '1px solid var(--border)',
          },
        }}
      />
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <Root />
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
