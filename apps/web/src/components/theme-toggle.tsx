"use client";

import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "vballhub-theme";

export function ThemeToggle() {
  function toggleTheme() {
    const next = document.documentElement.classList.toggle("dark");
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      return;
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Moon className="h-4 w-4 dark:hidden" />
      <Sun className="hidden h-4 w-4 dark:block" />
    </button>
  );
}
