
export interface INotificationUser {
  _id: string;
  name: string;
  photo: string;
  username?: string;
}

export interface INotificationCommentCreator extends INotificationUser {
  followersCount?: number;
  followingCount?: number;
  bookmarksCount?: number;
  id?: string;
}

export type NotificationType =
  | 'like_post'
  | 'comment_post'
  | 'follow_user'
  | 'share_post'
  | 'like_comment'
  | 'reply_comment';

export type NotificationEntityType = 'post' | 'comment' | 'user';

export interface INotificationPost {
  _id: string;
  body?: string;
  image?: string;
  user?: string | INotificationUser;
  commentsCount?: number;
  topComment?: any;
  sharesCount?: number;
  likesCount?: number;
  isShare?: boolean;
  id?: string;
}

export interface INotificationComment {
  _id: string;
  content?: string;
  commentCreator?: INotificationCommentCreator;
  post?: string | INotificationPost;
  likesCount?: number;
  isReply?: boolean;
  id?: string;
}

export interface INotification {
  _id: string;
  recipient: INotificationUser;
  actor: INotificationUser;
  type: NotificationType;
  entityType: NotificationEntityType;
  entityId: string;
  isRead: boolean;
  createdAt: string;
  readAt: string | null;
  entity:
    | INotificationPost
    | INotificationComment
    | INotificationUser
    | null;
}

export interface INotificationsPagination {
  currentPage: number;
  limit: number;
  total: number;
  numberOfPages: number;
}

export interface INotificationsResponse {
  success: boolean;
  message: string;
  data: {
    notifications: INotification[];
  };
  meta: {
    feedMode: string;
    pagination: INotificationsPagination;
  };
}

export interface IUnreadCountResponse {
  success: boolean;
  message: string;
  data: {
    unreadCount: number;
  };
}

export interface IMarkNotificationAsReadResponse {
  success: boolean;
  message: string;
  data: {
    notification: INotification;
  };
}

export interface IMarkAllNotificationsAsReadResponse {
  success: boolean;
  message: string;
  data: {
    modifiedCount: number;
  };
}
