import {
  Component,
  inject,
  input,
  OnInit,
  signal,
  WritableSignal,
  EventEmitter,
  Output,
} from '@angular/core';

import { CommentsService } from '../../../../../../core/services/comments/comments.service';
import { Icomments } from '../../../../../../core/models/icomments.interface';
import { AuthService } from '../../../../../../core/auth/services/auth/auth.service';

import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { TimeAgoPipe } from '../../../../../../shared/pipes/time-ago-pipe';

@Component({
  selector: 'app-comments',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass, TimeAgoPipe],
  templateUrl: './comments.component.html',
  styleUrl: './comments.component.css',
})
export class CommentsComponent implements OnInit {
  private readonly commentsService = inject(CommentsService);
  private readonly authService = inject(AuthService);

  // Inputs
  postId = input.required<string>();
  topCommentId = input('');
  topComment = input<Icomments | null>(null);

  // Outputs
  @Output() commentCreated = new EventEmitter<void>();
  @Output() commentDeleted = new EventEmitter<void>();
  @Output() topCommentUpdated = new EventEmitter<Icomments>();

  // User Data
  userData = this.authService.userData();

  // Comments
  postComments: WritableSignal<Icomments[]> = signal([]);

  // Current Time
  currentTime = signal(Date.now());

  // Comment Menu
  showCommentMenu = signal<string | null>(null);

  // Create Comment
  bodyInput = new FormControl('');

  selectedImage = signal<File | null>(null);
  imagePreview = signal<string | null>(null);

  isCreatingComment = signal(false);

  // Edit Comment
  editCommentId = signal<string | null>(null);
  editCommentInput = new FormControl('');

  editSelectedImage = signal<File | null>(null);
  editImagePreview = signal<string | null>(null);

  isUpdatingComment = signal(false);

  // Replies
  commentReplies = signal<{ [commentId: string]: Icomments[] }>({});

  showReplies = signal<string | null>(null);
  replyToCommentId = signal<string | null>(null);

  replyInput = new FormControl('');

  replySelectedImage = signal<File | null>(null);
  replyImagePreview = signal<string | null>(null);

  isCreatingReply = signal(false);

  // Edit Reply
  editReplyId = signal<string | null>(null);
  editReplyInput = new FormControl('');

  editReplySelectedImage = signal<File | null>(null);
  editReplyImagePreview = signal<string | null>(null);

  isUpdatingReply = signal(false);

  // Reply Menu
  showReplyMenu = signal<string | null>(null);

  ngOnInit(): void {
    this.getPostComments();
  }

  // ==========================================
  // GET POST COMMENTS
  // ==========================================

  getPostComments(): void {
    this.commentsService.getPostCommets(this.postId()).subscribe({
      next: (res) => {
        this.postComments.set(res.data.comments);
      },
      error: (err) => {
        console.log('Get Comments Error:', err);
      },
    });
  }

  // ==========================================
  // CREATE COMMENT IMAGE
  // ==========================================

  selectImg(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      const file = target.files[0];

      this.selectedImage.set(file);

      const reader = new FileReader();

      reader.readAsDataURL(file);

      reader.onload = () => {
        this.imagePreview.set(reader.result as string);
      };
    }
  }

  removeImage(): void {
    this.selectedImage.set(null);
    this.imagePreview.set(null);
  }

  // ==========================================
  // CREATE COMMENT
  // ==========================================

  submitCreate(e: Event): void {
    e.preventDefault();

    const content = this.bodyInput.value?.trim() ?? '';

    if (!content && !this.selectedImage()) return;

    const formData = new FormData();

    formData.append('content', content);

    if (this.selectedImage()) {
      formData.append('image', this.selectedImage()!);
    }

    this.createComment(formData);
  }

  createComment(formData: FormData): void {
    this.isCreatingComment.set(true);

    this.commentsService.createCommet(this.postId(), formData).subscribe({
      next: (res) => {
        const newComment = res.data.comment;

        this.postComments.update((comments) => [...comments, newComment]);

        this.bodyInput.reset('');
        this.selectedImage.set(null);
        this.imagePreview.set(null);

        this.isCreatingComment.set(false);

        this.commentCreated.emit();
      },

      error: (err) => {
        console.log('Create Comment Error:', err);
        this.isCreatingComment.set(false);
      },
    });
  }

  // ==========================================
  // LIKE / UNLIKE COMMENT
  // ==========================================

  getLikeUnlikeComment(postId: string, commentId: string): void {
    this.commentsService.likeUnLikeComment(postId, commentId).subscribe({
      next: (res) => {
        const updatedComment = res.data.comment;

        this.postComments.update((comments) =>
          comments.map((comment) => (comment._id === commentId ? updatedComment : comment)),
        );

        if (this.topComment()?._id === commentId) {
          this.topCommentUpdated.emit(updatedComment);
        }
      },

      error: (err) => {
        console.log('Like Comment Error:', err);
      },
    });
  }

  // ==========================================
  // DELETE COMMENT
  // ==========================================

  deleteComment(postId: string, commentId: string): void {
    this.commentsService.deleteComment(postId, commentId).subscribe({
      next: () => {
        this.postComments.update((comments) =>
          comments.filter((comment) => comment._id !== commentId),
        );

        this.showCommentMenu.set(null);
        this.commentDeleted.emit();
      },

      error: (err) => {
        console.log('Delete Comment Error:', err);
      },
    });
  }

  // ==========================================
  // EDIT COMMENT
  // ==========================================

  startEditComment(comment: Icomments): void {
    this.editCommentId.set(comment._id);

    this.editCommentInput.setValue(comment.content ?? '');

    this.editSelectedImage.set(null);
    this.editImagePreview.set(comment.image || null);

    this.showCommentMenu.set(null);
  }

  selectEditCommentImage(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      const file = target.files[0];

      this.editSelectedImage.set(file);

      const reader = new FileReader();

      reader.readAsDataURL(file);

      reader.onload = () => {
        this.editImagePreview.set(reader.result as string);
      };
    }
  }

  restoreEditCommentImage(): void {
    const comment = this.postComments().find((item) => item._id === this.editCommentId());

    this.editSelectedImage.set(null);
    this.editImagePreview.set(comment?.image || null);
  }

  cancelEditComment(): void {
    if (this.isUpdatingComment()) return;

    this.editCommentId.set(null);

    this.editCommentInput.reset('');

    this.editSelectedImage.set(null);
    this.editImagePreview.set(null);
  }

  submitEditComment(e: Event, commentId: string): void {
    e.preventDefault();

    const content = this.editCommentInput.value?.trim() ?? '';

    if (!content && !this.editImagePreview()) return;

    const formData = new FormData();

    formData.append('content', content);

    if (this.editSelectedImage()) {
      formData.append('image', this.editSelectedImage()!);
    }

    this.isUpdatingComment.set(true);

    this.commentsService.updateComment(this.postId(), commentId, formData).subscribe({
      next: (res) => {
        const updatedComment = res.data.comment;

        this.postComments.update((comments) =>
          comments.map((comment) => (comment._id === commentId ? updatedComment : comment)),
        );

        if (this.topComment()?._id === commentId) {
          this.topCommentUpdated.emit(updatedComment);
        }

        this.isUpdatingComment.set(false);
        this.cancelEditComment();
      },

      error: (err) => {
        console.log('Update Comment Error:', err);
        this.isUpdatingComment.set(false);
      },
    });
  }

  // ==========================================
  // REPLIES - UPDATE PARENT REPLIES COUNT
  // ==========================================

  private updateRepliesCount(parentCommentId: string, action: 'add' | 'delete'): void {
    // Update ordinary comment
    this.postComments.update((comments) =>
      comments.map((comment) => {
        if (comment._id !== parentCommentId) return comment;

        const currentCount = comment.repliesCount ?? 0;

        return {
          ...comment,
          repliesCount: action === 'add' ? currentCount + 1 : Math.max(0, currentCount - 1),
        };
      }),
    );

    // Update Top Comment
    const top = this.topComment();

    if (top && top._id === parentCommentId) {
      const currentCount = top.repliesCount ?? 0;

      this.topCommentUpdated.emit({
        ...top,
        repliesCount: action === 'add' ? currentCount + 1 : Math.max(0, currentCount - 1),
      });
    }
  }

  // ==========================================
  // TOGGLE REPLIES
  // ==========================================

  toggleReplies(commentId: string): void {
    if (this.showReplies() === commentId) {
      this.showReplies.set(null);
      return;
    }

    this.showReplies.set(commentId);

    this.getCommentReplies(commentId);
  }

  // ==========================================
  // GET COMMENT REPLIES
  // ==========================================

  getCommentReplies(commentId: string): void {
    this.commentsService.getCommentReplies(this.postId(), commentId).subscribe({
      next: (res) => {
        this.commentReplies.update((replies) => ({
          ...replies,
          [commentId]: res.data.replies,
        }));
      },

      error: (err) => {
        console.log('Get Replies Error:', err);
      },
    });
  }

  // ==========================================
  // START REPLY
  // ==========================================

  startReply(commentId: string): void {
  this.replyToCommentId.set(commentId);
  this.replyInput.reset('');
  this.replySelectedImage.set(null);
  this.replyImagePreview.set(null);
}

  // ==========================================
  // SELECT REPLY IMAGE
  // ==========================================

  selectReplyImage(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      const file = target.files[0];

      this.replySelectedImage.set(file);

      const reader = new FileReader();

      reader.readAsDataURL(file);

      reader.onload = () => {
        this.replyImagePreview.set(reader.result as string);
      };
    }
  }

  removeReplyImage(): void {
    this.replySelectedImage.set(null);
    this.replyImagePreview.set(null);
  }

  // ==========================================
  // SUBMIT REPLY
  // ==========================================

  submitReply(e: Event, parentCommentId: string): void {
    e.preventDefault();

    const content = this.replyInput.value?.trim() ?? '';

    if (!content && !this.replySelectedImage()) return;

    const formData = new FormData();

    formData.append('content', content);

    if (this.replySelectedImage()) {
      formData.append('image', this.replySelectedImage()!);
    }

    this.isCreatingReply.set(true);

    this.commentsService.createReply(this.postId(), parentCommentId, formData).subscribe({
      next: (res) => {
        const newReply = res.data.reply;

        this.commentReplies.update((replies) => ({
          ...replies,
          [parentCommentId]: [...(replies[parentCommentId] ?? []), newReply],
        }));

        this.updateRepliesCount(parentCommentId, 'add');

        this.showReplies.set(parentCommentId);

        this.replyInput.reset('');

        this.replySelectedImage.set(null);
        this.replyImagePreview.set(null);

        this.replyToCommentId.set(null);

        this.isCreatingReply.set(false);
      },

      error: (err) => {
        console.log('Create Reply Error:', err);
        this.isCreatingReply.set(false);
      },
    });
  }

  cancelReply(): void {
    if (this.isCreatingReply()) return;

    this.replyToCommentId.set(null);

    this.replyInput.reset('');

    this.replySelectedImage.set(null);
    this.replyImagePreview.set(null);
  }

  // ==========================================
  // LIKE / UNLIKE REPLY
  // ==========================================

  likeUnlikeReply(parentCommentId: string, replyId: string): void {
    this.commentsService.likeUnLikeComment(this.postId(), replyId).subscribe({
      next: (res) => {
        const updatedReply = res.data.comment;

        this.commentReplies.update((replies) => ({
          ...replies,
          [parentCommentId]: (replies[parentCommentId] ?? []).map((reply) =>
            reply._id === replyId ? updatedReply : reply,
          ),
        }));
      },

      error: (err) => {
        console.log('Like Reply Error:', err);
      },
    });
  }

  // ==========================================
  // DELETE REPLY
  // ==========================================

  deleteReply(parentCommentId: string, replyId: string): void {
    this.commentsService.deleteComment(this.postId(), replyId).subscribe({
      next: () => {
        this.commentReplies.update((replies) => ({
          ...replies,
          [parentCommentId]: (replies[parentCommentId] ?? []).filter(
            (reply) => reply._id !== replyId,
          ),
        }));

        this.updateRepliesCount(parentCommentId, 'delete');

        this.showReplyMenu.set(null);
      },

      error: (err) => {
        console.log('Delete Reply Error:', err);
      },
    });
  }

  // ==========================================
  // EDIT REPLY
  // ==========================================

  startEditReply(reply: Icomments): void {
    this.editReplyId.set(reply._id);

    this.editReplyInput.setValue(reply.content ?? '');

    this.editReplySelectedImage.set(null);
    this.editReplyImagePreview.set(reply.image || null);

    this.showReplyMenu.set(null);
  }

  selectEditReplyImage(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      const file = target.files[0];

      this.editReplySelectedImage.set(file);

      const reader = new FileReader();

      reader.readAsDataURL(file);

      reader.onload = () => {
        this.editReplyImagePreview.set(reader.result as string);
      };
    }
  }

  submitEditReply(e: Event, replyId: string): void {
    e.preventDefault();

    const content = this.editReplyInput.value?.trim() ?? '';

    if (!content && !this.editReplyImagePreview()) return;

    const formData = new FormData();

    formData.append('content', content);

    if (this.editReplySelectedImage()) {
      formData.append('image', this.editReplySelectedImage()!);
    }

    this.isUpdatingReply.set(true);

    this.commentsService.updateComment(this.postId(), replyId, formData).subscribe({
      next: (res) => {
        const updatedReply = res.data.comment ?? res.data.reply;

        this.commentReplies.update((replies) => {
          const updatedLists: { [commentId: string]: Icomments[] } = {};

          for (const parentId of Object.keys(replies)) {
            updatedLists[parentId] = replies[parentId].map((reply) =>
              reply._id === replyId ? updatedReply : reply,
            );
          }

          return updatedLists;
        });

        this.isUpdatingReply.set(false);
        this.cancelEditReply();
      },

      error: (err) => {
        console.log('Update Reply Error:', err);
        this.isUpdatingReply.set(false);
      },
    });
  }

  cancelEditReply(): void {
    if (this.isUpdatingReply()) return;

    this.editReplyId.set(null);

    this.editReplyInput.reset('');

    this.editReplySelectedImage.set(null);
    this.editReplyImagePreview.set(null);
  }
}
