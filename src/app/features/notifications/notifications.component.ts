
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';

import { NotificationsService } from '../../core/services/notifications/notifications.service';

import {
  INotification,
  INotificationComment,
  INotificationPost,
} from '../../core/models/inotification.interface';

type NotificationFilter = 'all' | 'unread' | 'read';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './notifications.component.html',
})
export class NotificationsComponent implements OnInit {
  private readonly notificationsService = inject(NotificationsService);
  private readonly router = inject(Router);

  // Filters
  activeFilter = signal<NotificationFilter>('all');

  // Pagination
  currentPage = signal(1);
  readonly limit = 10;

  // Loading States
  isMarkingAll = signal(false);

  // Notifications
  notifications = this.notificationsService.notifications;

  // Unread Count
  unreadCount = this.notificationsService.unreadCount;

  // Pagination Data
  pagination = this.notificationsService.pagination;

  // Loading State
  isLoading = this.notificationsService.isLoading;

  // Filtered Notifications
  filteredNotifications = computed(() => {
    const notifications = this.notifications();

    switch (this.activeFilter()) {
      case 'unread':
        return notifications.filter(
          (notification) => notification.isRead === false,
        );

      case 'read':
        return notifications.filter(
          (notification) => notification.isRead === true,
        );

      default:
        return notifications;
    }
  });

  ngOnInit(): void {
    this.loadNotifications();
    this.loadUnreadCount();
  }

  // Load Notifications
  loadNotifications(page: number = 1): void {
    this.currentPage.set(page);
    this.notificationsService.isLoading.set(true);

    // Always fetch all notifications.
    // All, Read and Unread are filtered locally.
    this.notificationsService
      .getNotifications(undefined, page, this.limit)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.notificationsService.setNotifications(
              response.data.notifications,
              response.meta.pagination,
            );
          }

          this.notificationsService.isLoading.set(false);
        },

        error: (error) => {
          console.error('Failed to load notifications:', error);
          this.notificationsService.isLoading.set(false);
        },
      });
  }

  // Load Unread Count
  loadUnreadCount(): void {
    this.notificationsService.getUnreadCount().subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationsService.setUnreadCount(
            response.data.unreadCount,
          );
        }
      },

      error: (error) => {
        console.error('Failed to load unread count:', error);
      },
    });
  }

  // Change Filter
  changeFilter(filter: NotificationFilter): void {
    if (this.activeFilter() === filter) return;

    this.activeFilter.set(filter);
    this.loadNotifications(1);
  }

  // Mark One Notification As Read
  markAsRead(notification: INotification): void {
    if (notification.isRead) return;

    this.notificationsService
      .markNotificationAsRead(notification._id)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.notificationsService.updateNotification(
              response.data.notification,
            );

            this.loadUnreadCount();
          }
        },

        error: (error) => {
          console.error('Failed to mark notification as read:', error);
        },
      });
  }

  // Mark All Notifications As Read
  markAllAsRead(): void {
    if (this.unreadCount() === 0 || this.isMarkingAll()) return;

    this.isMarkingAll.set(true);

    this.notificationsService.markAllNotificationsAsRead().subscribe({
      next: (response) => {
        if (response.success) {
          this.notificationsService.markAllLocallyAsRead();
          this.loadUnreadCount();

          if (this.activeFilter() === 'unread') {
            this.loadNotifications(1);
          }
        }

        this.isMarkingAll.set(false);
      },

      error: (error) => {
        console.error('Failed to mark all notifications as read:', error);
        this.isMarkingAll.set(false);
      },
    });
  }

  // Handle Notification Click
  onNotificationClick(notification: INotification): void {
    if (!notification.isRead) {
      this.markAsRead(notification);
    }

    this.navigateToNotification(notification);
  }

  // Navigate According To Notification Type
  private navigateToNotification(notification: INotification): void {
    if (notification.type === 'follow_user') {
      this.router.navigate(['/profile', notification.actor._id]);
      return;
    }

    if (notification.entityType === 'post') {
      const postId = notification.entityId;

      if (postId) {
        this.router.navigate(['/post-details', postId]);
      }

      return;
    }

    if (notification.entityType === 'comment') {
      const comment = notification.entity as INotificationComment | null;
      const post = comment?.post;
      const postId = typeof post === 'string' ? post : post?._id;

      if (postId) {
        this.router.navigate(['/post-details', postId]);
      }

      return;
    }

    if (notification.entityType === 'user') {
      this.router.navigate(['/profile', notification.entityId]);
    }
  }

  // Get Notification Message
  getNotificationMessage(notification: INotification): string {
    switch (notification.type) {
      case 'like_post':
        return 'liked your post';

      case 'comment_post':
        return notification.entityType === 'comment'
          ? 'commented on your post'
          : 'interacted with your post';

      case 'follow_user':
        return 'started following you';

      case 'share_post':
        return 'shared your post';

      case 'like_comment':
        return 'liked your comment';

      case 'reply_comment':
        return 'replied to your comment';

      default:
        return 'sent you a notification';
    }
  }

  // Get Notification Icon
  getNotificationIcon(type: string): string {
    switch (type) {
      case 'like_post':
      case 'like_comment':
        return 'fa-heart';

      case 'comment_post':
      case 'reply_comment':
        return 'fa-comment';

      case 'follow_user':
        return 'fa-user-plus';

      case 'share_post':
        return 'fa-share';

      default:
        return 'fa-bell';
    }
  }

  // Get Notification Icon Background
  getNotificationIconColor(type: string): string {
    switch (type) {
      case 'like_post':
      case 'like_comment':
        return 'bg-rose-50 text-rose-500';

      case 'comment_post':
      case 'reply_comment':
        return 'bg-blue-50 text-blue-600';

      case 'follow_user':
        return 'bg-sky-50 text-sky-600';

      case 'share_post':
        return 'bg-indigo-50 text-indigo-600';

      default:
        return 'bg-slate-100 text-slate-600';
    }
  }

  // Get Entity Preview
  getEntityPreview(notification: INotification): string {
    if (!notification.entity) return '';

    if (notification.entityType === 'comment') {
      const comment = notification.entity as INotificationComment;
      return comment.content ?? '';
    }

    if (notification.entityType === 'post') {
      const post = notification.entity as INotificationPost;
      return post.body ?? '';
    }

    return '';
  }

  // Get Actor Name
  getActorName(notification: INotification): string {
    return notification.actor?.name ?? 'Someone';
  }

  // Get Actor Photo
  getActorPhoto(notification: INotification): string {
    return notification.actor?.photo || 'https://placehold.co/100x100?text=User';
  }

  // Track Notifications
  trackNotification(index: number, notification: INotification): string {
    return notification._id;
  }

  // Pagination: Previous Page
  previousPage(): void {
    if (this.currentPage() <= 1) return;

    this.loadNotifications(this.currentPage() - 1);
  }

  // Pagination: Next Page
  nextPage(): void {
    const pagination = this.pagination();

    if (!pagination) return;

    if (this.currentPage() >= pagination.numberOfPages) return;

    this.loadNotifications(this.currentPage() + 1);
  }

  // Check If Previous Page Exists
  get hasPreviousPage(): boolean {
    return this.currentPage() > 1;
  }

  // Check If Next Page Exists
  get hasNextPage(): boolean {
    const pagination = this.pagination();

    return !!pagination && this.currentPage() < pagination.numberOfPages;
  }

  // Format Notification Time
  getNotificationTime(date: string): string {
    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return '';
    }

    return notificationDate.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
}
