import { createContext, useContext, useEffect, useState } from "react"

const ThemeContext = createContext(null)
const STORAGE_KEY = "stayDesk:theme"

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === "light" || stored === "dark" ? stored : "dark"
  } catch {
    return "dark"
  }
}

// Dark stays the default (THEME.md's original "dark theme only" design) —
// light is an opt-in toggle, not a `prefers-color-scheme` follow. Applied as
// `data-theme` on <html> so index.css's `:root[data-theme="light"]` block
// (and nothing else) picks it up. index.html sets the same attribute
// synchronously, before React mounts, from the same storage key — this
// effect exists to keep state/DOM in sync after that, not to do the first
// paint's worth of work.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readStoredTheme)

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // ignore — e.g. storage disabled/private browsing
    }
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"))

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
