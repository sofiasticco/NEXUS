
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Theme = "dark" | "light";

type ThemeContextType = {
  theme: Theme;
  mounted: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined
);

export function useNexusTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useNexusTheme debe utilizarse dentro de ThemeProvider."
    );
  }

  return context;
}

export default function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  // Inicializar el tema guardado.
  useEffect(() => {
    let initialTheme: Theme = "dark";

    try {
      const savedTheme = localStorage.getItem("nexus-theme");

      if (savedTheme === "light" || savedTheme === "dark") {
        initialTheme = savedTheme;
      }
    } catch {
      initialTheme = "dark";
    }

    document.documentElement.setAttribute(
      "data-theme",
      initialTheme
    );

    setThemeState(initialTheme);
    setMounted(true);
  }, []);

  // Cambiar el tema y sincronizarlo con el navegador.
  const setTheme = useCallback((nextTheme: Theme) => {
    document.documentElement.setAttribute(
      "data-theme",
      nextTheme
    );

    setThemeState(nextTheme);

    try {
      localStorage.setItem("nexus-theme", nextTheme);
    } catch {
      // El cambio visual seguirá funcionando durante la sesión.
    }
  }, []);

  // Alternar entre modo oscuro y claro.
  const toggleTheme = useCallback(() => {
    setThemeState((currentTheme) => {
      const nextTheme: Theme =
        currentTheme === "dark" ? "light" : "dark";

      document.documentElement.setAttribute(
        "data-theme",
        nextTheme
      );

      try {
        localStorage.setItem("nexus-theme", nextTheme);
      } catch {
        // Sin persistencia, el tema seguirá activo durante la sesión.
      }

      return nextTheme;
    });
  }, []);

  const contextValue = useMemo(
    () => ({
      theme,
      mounted,
      toggleTheme,
      setTheme,
    }),
    [theme, mounted, toggleTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}

      <button
        type="button"
        className="nexus-theme-toggle"
        onClick={toggleTheme}
        disabled={!mounted}
        aria-label={
          theme === "dark"
            ? "Activar tema claro"
            : "Activar tema oscuro"
        }
        aria-pressed={theme === "light"}
        title={
          theme === "dark"
            ? "Activar modo claro"
            : "Activar modo oscuro"
        }
        style={{
          opacity: mounted ? 1 : 0,
          pointerEvents: mounted ? "auto" : "none",
        }}
      >
        <span className="nexus-theme-icon" aria-hidden="true">
          {theme === "dark" ? "☀" : "☾"}
        </span>
      </button>
    </ThemeContext.Provider>
  );
}
