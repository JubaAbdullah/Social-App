export interface Icomments {
  _id: string;
  image?: string;
  content: string;
  commentCreator: CommentCreator;
  post: string;
  parentComment: string | null;
  likes: any[];
  createdAt: string;
  repliesCount?: number;
}

interface CommentCreator {
  _id: string;
  name: string;
  username: string;
  photo: string;
}