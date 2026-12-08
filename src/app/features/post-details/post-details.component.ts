import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { PostsService } from '../../core/services/posts/posts.service';
import { Ipost } from '../../core/models/ipost.interface';
import { CommentsComponent } from '../feed/components/center-feed/components/comments/comments.component';
import { AuthService } from '../../core/auth/services/auth/auth.service';
import { CommentsService } from '../../core/services/comments/comments.service';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { NgClass } from '@angular/common';
import { UserDataService } from '../../core/services/userData/user-data.service';

type PrivacyOption = 'public' | 'following' | 'only_me';

@Component({
  selector: 'app-post-details',
  standalone: true,
  imports: [CommentsComponent, RouterLink, ReactiveFormsModule, TimeAgoPipe, NgClass],
  templateUrl: './post-details.component.html',
  styleUrl: './post-details.component.css',
})
export class PostDetailsComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly postsService = inject(PostsService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly commentsService = inject(CommentsService);
  private readonly userDataService = inject(UserDataService);

  // Current Time
  currentTime = signal(Date.now());

  userData = this.authService.userData;
  savedPosts = this.postsService.savedPosts;

  activeMenuPostId = signal<string | null>(null);
  showTopCommentMenu = signal<string | null>(null);

  postId = signal('');
  postData = signal<Ipost | null>(null);

  ngOnInit(): void {
    this.authService.getUserData();

    this.activatedRoute.paramMap.subscribe((res) => {
      this.postId.set(res.get('id')!);
      this.getPostDetails();
    });
  }

  getPostDetails(): void {
    this.postsService.getSinglePost(this.postId()).subscribe({
      next: (res) => {
        this.postData.set(res.data.post);
        this.postsService.syncSavedPosts([res.data.post]);
      },
    });
  }

  allPosts(): void {
    this.postsService.getAllPosts().subscribe({
      next: (res) => {
        console.log(res.data.posts);
      },
    });
  }

  deletePost(postId: string): void {
    this.postsService.deletePost(postId).subscribe({
      next: (res) => {
        console.log(res);
        this.allPosts();

        setTimeout(() => {
          this.router.navigate(['/feed']);
        }, 1000);
      },
    });
  }

  likeUnlike(postId: string): void {
    this.postsService.likeUnlikePost(postId).subscribe({
      next: (res) => {
        this.postData.set(res.data.post);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  toggleSavedPost(postId: string): void {
    this.postsService.savedPost(postId);
    this.activeMenuPostId.set(null);
  }

  // ==============================
  // Share Post
  // ==============================

  showShareModal = signal(false);
  sharingPost = signal<Ipost | null>(null);
  isSharingPost = signal(false);

  shareBodyInput = new FormControl('');

  openShareModal(post: Ipost): void {
    this.sharingPost.set(post);
    this.shareBodyInput.reset('');
    this.showShareModal.set(true);
  }

  closeShareModal(): void {
    if (this.isSharingPost()) return;

    this.showShareModal.set(false);
    this.sharingPost.set(null);
    this.shareBodyInput.reset('');
  }

  submitSharePost(e: Event): void {
    e.preventDefault();

    const originalPost = this.sharingPost();

    if (!originalPost || this.isSharingPost()) return;

    const body = this.shareBodyInput.value?.trim() ?? '';

    this.isSharingPost.set(true);

    this.postsService.sharePost(originalPost._id, body).subscribe({
      next: (res) => {
        const sharedPost: Ipost = res.data.post;

        // Update Shares Count
        this.postData.update((post) => {
          if (!post || post._id !== originalPost._id) return post;

          return {
            ...post,
            sharesCount: (post.sharesCount ?? 0) + 1,
          };
        });

        console.log('Shared Post:', sharedPost);

        this.isSharingPost.set(false);
        this.showShareModal.set(false);
        this.sharingPost.set(null);
        this.shareBodyInput.reset('');
      },

      error: (err) => {
        console.log('Share Post Error:', err);
        this.isSharingPost.set(false);
      },
    });
  }

  // ==============================
  // Edit Post
  // ==============================

  showEditModal = signal(false);
  editingPost = signal<Ipost | null>(null);

  editBodyInput = new FormControl('');
  editPrivacyInput = new FormControl<PrivacyOption>('public', {
    nonNullable: true,
  });

  editSelectedImg: File | null = null;
  editImagePreview = signal<string | null>(null);
  isUpdatingPost = signal(false);

  openEditPost(post: Ipost): void {
    this.editingPost.set(post);

    this.editBodyInput.setValue(post.body ?? '');
    this.editPrivacyInput.setValue(post.privacy);

    this.editImagePreview.set(post.image || null);
    this.editSelectedImg = null;

    this.activeMenuPostId.set(null);
    this.showEditModal.set(true);
  }

  selectEditImg(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      this.editSelectedImg = target.files[0];

      const fileReader = new FileReader();
      fileReader.readAsDataURL(this.editSelectedImg);

      fileReader.onload = () => {
        this.editImagePreview.set(fileReader.result as string);
      };
    }
  }

  removeEditImage(): void {
    this.editSelectedImg = null;
    this.editImagePreview.set(this.editingPost()?.image || null);
  }

  submitEditPost(e: Event): void {
    e.preventDefault();

    const post = this.editingPost();
    if (!post) return;

    const body = this.editBodyInput.value?.trim() ?? '';

    if (!body && !this.editImagePreview()) return;

    const formData = new FormData();

    formData.append('body', body);
    formData.append('privacy', this.editPrivacyInput.value);

    if (this.editSelectedImg) {
      formData.append('image', this.editSelectedImg);
    }

    this.isUpdatingPost.set(true);

    this.postsService.upDatePosts(post._id, formData).subscribe({
      next: (res) => {
        console.log('Updated Post:', res);

        this.showEditModal.set(false);
        this.editingPost.set(null);
        this.isUpdatingPost.set(false);

        this.getPostDetails();
      },

      error: (err) => {
        console.log(err);
        this.isUpdatingPost.set(false);
      },
    });
  }

  closeEditModal(): void {
    if (this.isUpdatingPost()) return;

    this.showEditModal.set(false);
    this.editingPost.set(null);

    this.editBodyInput.reset('');
    this.editPrivacyInput.reset('public');

    this.editSelectedImg = null;
    this.editImagePreview.set(null);
  }

  // ==============================
  // Edit Top Comment
  // ==============================

  editingTopCommentId = signal<string | null>(null);
  editTopCommentInput = new FormControl('');

  editTopCommentSelectedImg = signal<File | null>(null);
  editTopCommentImagePreview = signal<string | null>(null);

  isUpdatingTopComment = signal(false);

  // Start Edit Top Comment
  startEditTopComment(post: Ipost): void {
    const comment = post.topComment;
    if (!comment) return;

    this.editingTopCommentId.set(post._id);
    this.editTopCommentInput.setValue(comment.content ?? '');

    this.editTopCommentSelectedImg.set(null);
    this.editTopCommentImagePreview.set(comment.image || null);

    this.showTopCommentMenu.set(null);
  }

  // Select New Top Comment Image
  selectEditTopCommentImage(e: Event): void {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      const file = target.files[0];

      this.editTopCommentSelectedImg.set(file);

      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = () => {
        this.editTopCommentImagePreview.set(reader.result as string);
      };
    }
  }

  // Restore Original Top Comment Image
  restoreTopCommentImage(post: Ipost): void {
    this.editTopCommentSelectedImg.set(null);
    this.editTopCommentImagePreview.set(post.topComment?.image || null);
  }

  // Cancel Edit Top Comment
  cancelEditTopComment(): void {
    if (this.isUpdatingTopComment()) return;

    this.editingTopCommentId.set(null);
    this.editTopCommentInput.reset('');

    this.editTopCommentSelectedImg.set(null);
    this.editTopCommentImagePreview.set(null);
  }

  // Update Top Comment in Post Details
  updateTopComment(postId: string, updatedComment: NonNullable<Ipost['topComment']>): void {
    this.postData.update((post) => {
      if (!post || post._id !== postId) return post;

      return {
        ...post,
        topComment: updatedComment,
      };
    });
  }

  // Submit Edit Top Comment
  submitEditTopComment(e: Event, post: Ipost): void {
    e.preventDefault();

    const comment = post.topComment;
    if (!comment) return;

    const content = this.editTopCommentInput.value?.trim() ?? '';

    if (!content && !this.editTopCommentImagePreview()) return;

    const formData = new FormData();
    formData.append('content', content);

    if (this.editTopCommentSelectedImg()) {
      formData.append('image', this.editTopCommentSelectedImg()!);
    }

    this.isUpdatingTopComment.set(true);

    this.commentsService.updateComment(post._id, comment._id, formData).subscribe({
      next: (res) => {
        console.log('Updated Top Comment:', res);

        const updatedComment = res.data.comment;

        this.updateTopComment(post._id, updatedComment);

        this.isUpdatingTopComment.set(false);
        this.cancelEditTopComment();
      },

      error: (err) => {
        console.log(err);
        this.isUpdatingTopComment.set(false);
      },
    });
  }

  // ==============================
  // Like Top Comment
  // ==============================

  likeUnlikeTopComment(postId: string, commentId: string): void {
    this.commentsService.likeUnLikeComment(postId, commentId).subscribe({
      next: (res) => {
        const updatedComment = res.data.comment;
        this.updateTopComment(postId, updatedComment);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  // ==============================
  // Delete Top Comment
  // ==============================

  deleteTopComment(postId: string, commentId: string): void {
    this.commentsService.deleteComment(postId, commentId).subscribe({
      next: () => {
        this.postData.update((post) => {
          if (!post || post._id !== postId) return post;

          return {
            ...post,
            topComment: null,
            commentsCount: Math.max(0, post.commentsCount - 1),
          };
        });

        this.showTopCommentMenu.set(null);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }
  // Navigate To User Profile
  gotoUserProfile(userId: string) {
    console.log(userId);

    this.userDataService.getUserPosts(userId).subscribe((res) => {
      this.router.navigate(['/profile', userId]);
    });
  }

}
