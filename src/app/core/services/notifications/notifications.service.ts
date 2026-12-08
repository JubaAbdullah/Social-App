
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';

import {
  IMarkAllNotificationsAsReadResponse,
  IMarkNotificationAsReadResponse,
  INotification,
  INotificationsPagination,
  INotificationsResponse,
  IUnreadCountResponse,
} from '../../models/inotification.interface';

import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NotificationsService {
  private readonly httpClient = inject(HttpClient);

  // Notifications State
  notifications: WritableSignal<INotification[]> = signal([]);

  // Unread Notifications Count
  unreadCount: WritableSignal<number> = signal(0);

  // Pagination State
  pagination: WritableSignal<INotificationsPagination | null> = signal(null);

  // Loading State
  isLoading = signal(false);

  // Get Notifications
  getNotifications(
    unread?: boolean,
    page: number = 1,
    limit: number = 10,
  ): Observable<INotificationsResponse> {
    const params: Record<string, string> = {
      page: String(page),
      limit: String(limit),
    };

    // Add unread only when a filter is selected.
    if (unread !== undefined) {
      params['unread'] = String(unread);
    }

    return this.httpClient.get<INotificationsResponse>(
      `${environment.baseUrl}/notifications`,
      { params },
    );
  }

  // Get Unread Count
  getUnreadCount(): Observable<IUnreadCountResponse> {
    return this.httpClient.get<IUnreadCountResponse>(
      `${environment.baseUrl}/notifications/unread-count`,
    );
  }

  // Mark One Notification As Read
  markNotificationAsRead(
    notificationId: string,
  ): Observable<IMarkNotificationAsReadResponse> {
    return this.httpClient.patch<IMarkNotificationAsReadResponse>(
      `${environment.baseUrl}/notifications/${notificationId}/read`,
      {},
    );
  }

  // Mark All Notifications As Read
  markAllNotificationsAsRead(): Observable<IMarkAllNotificationsAsReadResponse> {
    return this.httpClient.patch<IMarkAllNotificationsAsReadResponse>(
      `${environment.baseUrl}/notifications/read-all`,
      {},
    );
  }

  // Set Notifications
  setNotifications(
    notifications: INotification[],
    pagination: INotificationsPagination,
    append: boolean = false,
  ): void {
    this.notifications.update((currentNotifications) => {
      if (!append) {
        return notifications;
      }

      const existingIds = new Set(
        currentNotifications.map((notification) => notification._id),
      );

      const newNotifications = notifications.filter(
        (notification) => !existingIds.has(notification._id),
      );

      return [...currentNotifications, ...newNotifications];
    });

    this.pagination.set(pagination);
  }

  // Update Unread Count
  setUnreadCount(count: number): void {
    this.unreadCount.set(count);
  }

  // Update One Notification Locally
  updateNotification(notification: INotification): void {
    this.notifications.update((notifications) =>
      notifications.map((item) =>
        item._id === notification._id ? notification : item,
      ),
    );
  }

  // Mark All Notifications As Read Locally
  markAllLocallyAsRead(): void {
    this.notifications.update((notifications) =>
      notifications.map((notification) => ({
        ...notification,
        isRead: true,
        readAt: notification.readAt ?? new Date().toISOString(),
      })),
    );

    this.unreadCount.set(0);
  }

  // Reset Notifications State
  resetNotifications(): void {
    this.notifications.set([]);
    this.unreadCount.set(0);
    this.pagination.set(null);
    this.isLoading.set(false);
  }
}
