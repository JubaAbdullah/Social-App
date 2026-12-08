
import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { UserDataService } from '../../core/services/userData/user-data.service';
import { MyProfile } from '../../core/models/my-profile.interface';
import { DatePipe, NgClass } from '@angular/common';
import { AuthService } from '../../core/auth/services/auth/auth.service';
import { Ipost } from '../../core/models/ipost.interface';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { PostsService } from '../../core/services/posts/posts.service';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { CommentsService } from '../../core/services/comments/comments.service';
import { CommentsComponent } from '../feed/components/center-feed/components/comments/comments.component';
import { Icomments } from '../../core/models/icomments.interface';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

type PrivacyOption = 'public' | 'following' | 'only_me';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    DatePipe,
    TimeAgoPipe,
    RouterLink,
    NgClass,
    CommentsComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent implements OnInit {
  private readonly userDataService = inject(UserDataService);
  private readonly authService = inject(AuthService);
  private readonly postsService = inject(PostsService);
  private readonly router = inject(Router);
  private readonly commentsService = inject(CommentsService);
  private readonly activatedRoute = inject(ActivatedRoute);

  savedPosts = this.postsService.savedPosts;
  activeTab = signal<'myPosts' | 'saved'>('myPosts');
  userData = this.authService.userData;

  myProfileData: WritableSignal<MyProfile> = signal({} as MyProfile);
  userPosts: WritableSignal<Ipost[]> = signal([]);
  currentTime = signal(Date.now());

  activeMenuPostId = signal<string | null>(null);
  likedPosts = signal<string[]>([]);
  showTopCommentMenu = signal<string | null>(null);
  postData: WritableSignal<Ipost[]> = signal([]);
  userId = signal('');

  // Profile Photo & Cover Upload
  photoPreview = signal<string | null>(null);
  coverPreview = signal<string | null>(null);

  isUploadingPhoto = signal(false);
  isUploadingCover = signal(false);
  isRemovingCover = signal(false);

  // Remove Cover Confirmation Modal
  showRemoveCoverModal = signal(false);

  // Share Post
  showShareModal = signal(false);
  sharingPost = signal<Ipost | null>(null);
  isSharingPost = signal(false);
  shareBodyInput = new FormControl('');

  ngOnInit(): void {
    this.authService.getUserData();

    this.activatedRoute.paramMap.subscribe((res) => {
      const id = res.get('id');

      if (!id) return;

      this.userId.set(id);

      this.getUserProfile(id);
      this.loadMyPosts();
    });
  }

  // Check if current profile belongs to logged-in user
  isOwnProfile(): boolean {
    return this.userId() === this.userData()?._id;
  }

  // Update logged-in user data after profile refresh
  private updateCurrentUserImages(): void {
    if (!this.isOwnProfile()) return;

    const profile = this.myProfileData();
    const currentUser = this.userData();

    const updatedUser = {
      ...currentUser,
      photo: profile.photo,
      cover: profile.cover,
    };

    this.authService.userData.set(updatedUser);

    localStorage.setItem('socialUser', JSON.stringify(updatedUser));
  }

  // Upload Profile Photo
  selectProfilePhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      input.value = '';
      return;
    }

    if (!this.isOwnProfile() || this.isUploadingPhoto()) {
      input.value = '';
      return;
    }

    this.photoPreview.set(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append('photo', file);

    this.isUploadingPhoto.set(true);

    this.userDataService.uploadProfilePhoto(formData).subscribe({
      next: () => {
        this.userDataService.getUserProfile(this.userId()).subscribe({
          next: (res) => {
            this.myProfileData.set(res.data.user);
            this.updateCurrentUserImages();

            this.photoPreview.set(null);
            this.isUploadingPhoto.set(false);
            input.value = '';
          },
          error: (error) => {
            console.error('Get Updated Profile Error:', error);
            this.photoPreview.set(null);
            this.isUploadingPhoto.set(false);
            input.value = '';
          },
        });
      },
      error: (error) => {
        console.error('Profile Photo Upload Error:', error);
        this.photoPreview.set(null);
        this.isUploadingPhoto.set(false);
        input.value = '';
      },
    });
  }

  // Upload Cover Photo
  selectCoverPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      input.value = '';
      return;
    }

    if (
      !this.isOwnProfile() ||
      this.isUploadingCover() ||
      this.isRemovingCover()
    ) {
      input.value = '';
      return;
    }

    this.coverPreview.set(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append('cover', file);

    this.isUploadingCover.set(true);

    this.userDataService.uploadCoverPhoto(formData).subscribe({
      next: () => {
        this.userDataService.getUserProfile(this.userId()).subscribe({
          next: (res) => {
            this.myProfileData.set(res.data.user);
            this.updateCurrentUserImages();

            this.coverPreview.set(null);
            this.isUploadingCover.set(false);
            input.value = '';
          },
          error: (error) => {
            console.error('Get Updated Profile Error:', error);
            this.coverPreview.set(null);
            this.isUploadingCover.set(false);
            input.value = '';
          },
        });
      },
      error: (error) => {
        console.error('Cover Photo Upload Error:', error);
        this.coverPreview.set(null);
        this.isUploadingCover.set(false);
        input.value = '';
      },
    });
  }

  // Open Remove Cover Confirmation Modal
  openRemoveCoverModal(): void {
    if (
      !this.isOwnProfile() ||
      this.isRemovingCover() ||
      this.isUploadingCover() ||
      !this.myProfileData().cover
    ) {
      return;
    }

    this.showRemoveCoverModal.set(true);
  }

  // Close Remove Cover Confirmation Modal
  closeRemoveCoverModal(): void {
    if (this.isRemovingCover()) return;

    this.showRemoveCoverModal.set(false);
  }

  // Remove Cover Photo
  removeCoverPhoto(): void {
    if (
      !this.isOwnProfile() ||
      this.isRemovingCover() ||
      this.isUploadingCover() ||
      !this.myProfileData().cover
    ) {
      return;
    }

    this.isRemovingCover.set(true);

    this.userDataService.removeCoverPhoto().subscribe({
      next: () => {
        this.myProfileData.update((profile) => ({
          ...profile,
          cover: '',
        }));

        this.coverPreview.set(null);
        this.updateCurrentUserImages();

        this.isRemovingCover.set(false);
        this.showRemoveCoverModal.set(false);
      },
      error: (error) => {
        console.error('Remove Cover Error:', error);
        this.isRemovingCover.set(false);
      },
    });
  }

  gotoUserProfile(userId: string) {
    this.router.navigate(['/profile', userId]);
  }

  getSavedPostsUser() {
    this.activeTab.set('saved');

    this.postsService.getBookMarks().subscribe((res) => {
      this.userPosts.set(res.data.bookmarks);
    });
  }

  getUserProfile(userId: string) {
    this.userDataService.getUserProfile(userId).subscribe((res) => {
      this.myProfileData.set(res.data.user);
      this.updateCurrentUserImages();
    });
  }

  getUserPosts(userId: string) {
    this.activeTab.set('myPosts');

    this.userDataService.getUserPosts(userId).subscribe((res) => {
      this.userPosts.set(res.data.posts);
      this.postsService.syncSavedPosts(res.data.posts);
    });
  }

  deletePost(postId: string): void {
    this.postsService.deletePost(postId).subscribe({
      next: () => {
        if (this.activeTab() === 'saved') {
          this.loadSavedPosts();
        } else {
          this.loadMyPosts();
        }
      },
    });
  }

  selectMyPosts() {
    this.activeTab.set('myPosts');
    this.loadMyPosts();
  }

  selectSavedPosts() {
    this.activeTab.set('saved');
    this.loadSavedPosts();
  }

  loadSavedPosts() {
    this.postsService.getBookMarks().subscribe((res) => {
      this.userPosts.set(res.data.bookmarks);
    });
  }

  loadMyPosts() {
    if (!this.userId()) return;

    this.userDataService.getUserPosts(this.userId()).subscribe((res) => {
      this.userPosts.set(res.data.posts);
      this.postsService.syncSavedPosts(res.data.posts);
    });
  }

  likeUnlike(postId: string) {
    this.postsService.likeUnlikePost(postId).subscribe((res) => {
      if (res.data.liked) {
        this.likedPosts.update((posts) => [...posts, postId]);
      } else {
        this.likedPosts.update((posts) =>
          posts.filter((id) => id !== postId),
        );
      }

      this.userPosts.update((posts) =>
        posts.map((post) =>
          post._id === postId
            ? {
                ...post,
                likes: res.data.post?.likes ?? post.likes,
                likesCount: res.data.likesCount,
              }
            : post,
        ),
      );
    });
  }

  // Delete Top Comment
  deleteTopComment(postId: string, commentId: string) {
    this.commentsService.deleteComment(postId, commentId).subscribe({
      next: () => {
        this.userPosts.update((posts) =>
          posts.map((post) =>
            post._id === postId
              ? {
                  ...post,
                  topComment: null,
                  commentsCount: Math.max(0, post.commentsCount - 1),
                }
              : post,
          ),
        );

        this.showTopCommentMenu.set(null);
      },
    });
  }

  // Like Top Comment
  likeUnlikeTopComment(postId: string, commentId: string) {
    this.commentsService.likeUnLikeComment(postId, commentId).subscribe({
      next: (res) => {
        const updatedComment = res.data.comment;

        this.userPosts.update((posts) =>
          posts.map((post) =>
            post._id === postId
              ? {
                  ...post,
                  topComment: updatedComment,
                }
              : post,
          ),
        );
      },
    });
  }

  updateCommentsCount(postId: string, action: 'add' | 'delete') {
    this.userPosts.update((posts) =>
      posts.map((post) =>
        post._id === postId
          ? {
              ...post,
              commentsCount:
                action === 'add'
                  ? post.commentsCount + 1
                  : Math.max(0, post.commentsCount - 1),
            }
          : post,
      ),
    );
  }

  updateTopComment(postId: string, updatedComment: Icomments) {
    this.userPosts.update((posts) =>
      posts.map((post) =>
        post._id === postId
          ? {
              ...post,
              topComment: updatedComment,
            }
          : post,
      ),
    );
  }

  toggleSavedPost(postId: string) {
    this.postsService.savedPost(postId);
    this.activeMenuPostId.set(null);
  }

  // Share Post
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

        this.userPosts.update((posts) =>
          posts.map((post) =>
            post._id === originalPost._id
              ? {
                  ...post,
                  sharesCount: post.sharesCount + 1,
                }
              : post,
          ),
        );

        if (
          this.activeTab() === 'myPosts' &&
          this.userId() === this.userData()._id
        ) {
          this.userPosts.update((posts) => [
            sharedPost,
            ...posts.filter((post) => post._id !== sharedPost._id),
          ]);
        }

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

  // Edit Post
  showEditModal = signal(false);
  editingPost = signal<Ipost | null>(null);
  editBodyInput = new FormControl('');

  editPrivacyInput = new FormControl<PrivacyOption>('public', {
    nonNullable: true,
  });

  editSelectedImg: File | null = null;
  editImagePreview = signal<string | null>(null);
  isUpdatingPost = signal(false);

  openEditPost(post: Ipost) {
    this.editingPost.set(post);

    this.editBodyInput.setValue(post.body ?? '');
    this.editPrivacyInput.setValue(post.privacy as PrivacyOption);
    this.editImagePreview.set(post.image || null);

    this.editSelectedImg = null;

    this.activeMenuPostId.set(null);
    this.showEditModal.set(true);
  }

  selectEditImg(e: Event) {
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

  removeEditImage() {
    this.editSelectedImg = null;
    this.editImagePreview.set(this.editingPost()?.image || null);
  }

  submitEditPost(e: Event) {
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

        if (this.activeTab() === 'saved') {
          this.loadSavedPosts();
        } else {
          this.loadMyPosts();
        }
      },

      error: (err) => {
        console.log(err);
        this.isUpdatingPost.set(false);
      },
    });
  }

  closeEditModal() {
    if (this.isUpdatingPost()) return;

    this.showEditModal.set(false);
    this.editingPost.set(null);

    this.editBodyInput.reset('');
    this.editPrivacyInput.reset('public');

    this.editSelectedImg = null;
    this.editImagePreview.set(null);
  }

  // Edit Top Comment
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

    this.commentsService
      .updateComment(post._id, comment._id, formData)
      .subscribe({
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
}
