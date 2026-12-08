import {
  Component,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
  OnDestroy,
} from '@angular/core';

import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../../core/auth/services/auth/auth.service';
import { NotificationsService } from '../../../../core/services/notifications/notifications.service';
import { ThemeMode, ThemeService } from '../../../../core/services/theme/theme.service';
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent implements OnInit, OnDestroy {
  private elementRef = inject(ElementRef);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationsService = inject(NotificationsService);
  private readonly themeService = inject(ThemeService);
  // Theme
  theme = this.themeService.theme;
  isDark = this.themeService.isDark;

  setTheme(mode: ThemeMode): void {
    this.themeService.setTheme(mode);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  // User Data
  userData = this.authService.userData;

  // Notifications
  unreadCount = this.notificationsService.unreadCount;

  // Dropdown
  showDropdown = signal(false);

  toggleDropdown(): void {
    this.showDropdown.update((value) => !value);
  }

  @HostListener('document:click', ['$event'])
  closeDropdown(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.showDropdown.set(false);
    }
  }

  ngOnInit(): void {
    this.authService.getUserData();
    this.loadUnreadCount();
  }

  loadUnreadCount(): void {
    this.notificationsService.getUnreadCount().subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationsService.setUnreadCount(response.data.unreadCount);
        }
      },
      error: (error) => {
        console.error('Failed to load unread notifications count:', error);
      },
    });
  }

  // Logout
  showLogoutModal = signal(false);
  logoutCountdown = signal<number | null>(null);

  private logoutTimer?: ReturnType<typeof setInterval>;

  openLogoutModal(): void {
    this.showLogoutModal.set(true);
  }

  closeLogoutModal(): void {
    this.clearLogoutTimer();
    this.logoutCountdown.set(null);
    this.showLogoutModal.set(false);
  }

  cancelLogout(): void {
    this.clearLogoutTimer();
    this.logoutCountdown.set(null);
  }

  private clearLogoutTimer(): void {
    if (this.logoutTimer) {
      clearInterval(this.logoutTimer);
      this.logoutTimer = undefined;
    }
  }

  ngOnDestroy(): void {
    this.clearLogoutTimer();
  }

  startLogoutCountdown(): void {
    if (this.logoutTimer) return;

    this.logoutCountdown.set(5);

    this.logoutTimer = setInterval(() => {
      const current = this.logoutCountdown()!;

      if (current <= 1) {
        this.clearLogoutTimer();
        localStorage.clear();
        this.router.navigate(['/login']);
        return;
      }

      this.logoutCountdown.set(current - 1);
    }, 1000);
  }

  confirmLogout(): void {
    localStorage.clear();
    this.showLogoutModal.set(false);
    this.router.navigate(['/login']);
  }
}
