
import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'ocean';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly storageKey = 'jcode-theme';

  theme = signal<ThemeMode>(this.getSavedTheme());

  isDark = signal(false);

  constructor() {
    this.applyTheme();
  }

  private getSavedTheme(): ThemeMode {
    const savedTheme = localStorage.getItem(this.storageKey);

    if (
      savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'ocean'
    ) {
      return savedTheme;
    }

    // Old "system" preference will fall back to Light
    return 'light';
  }

  setTheme(mode: ThemeMode): void {
    this.theme.set(mode);

    localStorage.setItem(this.storageKey, mode);

    this.applyTheme();
  }

  toggleTheme(): void {
    this.setTheme(this.isDark() ? 'light' : 'dark');
  }

  private applyTheme(): void {
    const currentTheme = this.theme();

    const darkMode = currentTheme === 'dark' || currentTheme === 'ocean';

    this.isDark.set(darkMode);

    document.documentElement.classList.toggle('dark', darkMode);

    document.documentElement.classList.toggle(
      'ocean',
      currentTheme === 'ocean'
    );
  }
}
