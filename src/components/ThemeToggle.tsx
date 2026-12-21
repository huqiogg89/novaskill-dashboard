"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

interface ThemeToggleProps {
  variant?: "icon" | "sidebar";
}

export function ThemeToggle({ variant = "icon" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
    setMounted(true);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    const root = document.documentElement;
    root.classList.add("theme-freeze");
    root.classList.remove("light", "dark");
    root.classList.add(next);
    void root.offsetHeight;
    requestAnimationFrame(() => {
      root.classList.remove("theme-freeze");
    });
    try {
      localStorage.setItem("novaskill-theme", next);
    } catch {
      // Ignore storage access restrictions
    }
  };

  const isDark = mounted && theme === "dark";
  const label = isDark ? "Светлая тема" : "Тёмная тема";

  if (variant === "sidebar") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? "Включить светлую тему" : "Включить тёмную тему"}
        className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]/60"
      >
        {isDark ? (
          <Sun className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
        )}
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Включить светлую тему" : "Включить тёмную тему"}
      title={isDark ? "Светлая тема" : "Тёмная тема"}
      className="inline-flex h-8 w-8 min-[360px]:h-9 min-[360px]:w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:h-11 sm:w-11"
    >
      {isDark ? (
        <Sun className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={1.75} />
      ) : (
        <Moon className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={1.75} />
      )}
    </button>
  );
}
