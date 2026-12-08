import {
  DestroyRef,
  Component,
  inject,
  OnInit,
  signal,
  computed,
  WritableSignal,
} from '@angular/core';

import { AuthService } from '../../../../core/auth/services/auth/auth.service';
import { PostsService } from '../../../../core/services/posts/posts.service';
import { Ipost } from '../../../../core/models/ipost.interface';
import { CommentsComponent } from './components/comments/comments.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { TimeAgoPipe } from '../../../../shared/pipes/time-ago-pipe';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Icomments } from '../../../../core/models/icomments.interface';
import { CommentsService } from '../../../../core/services/comments/comments.service';
import { NgClass } from '@angular/common';
import { UserDataService } from '../../../../core/services/userData/user-data.service';

type PrivacyOption = 'public' | 'following' | 'only_me';

@Component({
  selector: 'app-center-feed',
  imports: [CommentsComponent, TimeAgoPipe, ReactiveFormsModule, RouterLink, NgClass],
  templateUrl: './center-feed.component.html',
  styleUrl: './center-feed.component.css',
})
export class CenterFeedComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly postsService = inject(PostsService);
  private readonly commentsService = inject(CommentsService);
  private readonly userDataService = inject(UserDataService);
  private readonly router = inject(Router);

  savedPosts = this.postsService.savedPosts;
  userData = this.authService.userData;

  activeMenuPostId = signal<string | null>(null);
  postData: WritableSignal<Ipost[]> = signal([]);

  showTopCommentMenu = signal<string | null>(null);

  // Edit Top Comment
  editingTopCommentId = signal<string | null>(null);
  editTopCommentInput = new FormControl('');
  editTopCommentSelectedImg = signal<File | null>(null);
  editTopCommentImagePreview = signal<string | null>(null);
  isUpdatingTopComment = signal(false);

  currentFeedType = signal<'all' | 'saved' | 'myPosts' | 'communities'>('all'); // Share Post
  showShareModal = signal(false);
  sharingPost = signal<Ipost | null>(null);
  shareBodyInput = new FormControl('');
  isSharingPost = signal(false);

  // Image
  selecedImg!: File;

  imgToDisplay: WritableSignal<string | ArrayBuffer | null | undefined> = signal(null);

  imageSelected = signal(false);

  // Body
  bodyInput = new FormControl('');
  bodyValue = signal('');

  // Privacy
  privacyInput = new FormControl<PrivacyOption>('public', {
    nonNullable: true,
  });

  isPrivacyOpen = signal(false);

  // Create Post Validation
  canCreatePost = computed(() => {
    const hasBody = !!this.bodyValue().trim();
    const hasImage = this.imageSelected();

    return hasBody || hasImage;
  });

  todayDate = new Date()
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
    .toUpperCase();

  // Current Time
  currentTime = signal(Date.now());

  // DestroyRef
  private destroyRef = inject(DestroyRef);

  constructor() {
    this.bodyInput.valueChanges.subscribe((value) => {
      this.bodyValue.set(value ?? '');
    });

    interval(60_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.currentTime.set(Date.now());
      });
  }

  ngOnInit(): void {
    this.authService.getUserData();

    this.allPosts();

    if (this.postsService.save()) {
      this.postsService.getBookMarks().subscribe((res) => {
        this.postData.set(res.data.bookmarks);
      });
    }
  }

  // Feed Methods
  showAllPosts() {
    this.currentFeedType.set('all');
    this.allPosts();
  }

  getMyPosts() {
    this.currentFeedType.set('myPosts');

    const userId = this.userData()._id;

    this.userDataService.getUserPosts(userId).subscribe({
      next: (res) => {
        this.postData.set(res.data.posts);
      },
    });
  }

  getSavedPosts() {
    this.currentFeedType.set('saved');

    this.postsService.getBookMarks().subscribe((res) => {
      this.postData.set(res.data.bookmarks);
    });
  }

  allPosts(): void {
    this.postsService.getAllPosts().subscribe({
      next: (res) => {
        const posts: Ipost[] = res.data.posts;

        this.postData.set(posts);

        this.postsService.syncSavedPosts(posts);
      },
    });
  }

  refreshCurrentFeed() {
    if (this.currentFeedType() === 'saved') {
      this.getSavedPosts();
    } else if (this.currentFeedType() === 'myPosts') {
      this.getMyPosts();
    } else if (this.currentFeedType() === 'communities') {
      this.getCommunitiesPosts();
    } else {
      this.allPosts();
    }
  }

  // Privacy
  selectPrivacy(value: PrivacyOption) {
    this.privacyInput.setValue(value);
    this.isPrivacyOpen.set(false);
  }

  // Select Image
  selectImg(e: Event) {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      this.selecedImg = target.files[0];
      this.imageSelected.set(true);

      this.showImgFile();
    }
  }

  showImgFile() {
    const fileReader = new FileReader();

    fileReader.readAsDataURL(this.selecedImg);

    fileReader.onload = (img: ProgressEvent<FileReader>) => {
      this.imgToDisplay.set(img.target?.result);
    };
  }

  removeImage() {
    this.selecedImg = undefined!;
    this.imageSelected.set(false);
    this.imgToDisplay.set(null);
  }

  // Create Post
  submitCreate(e: SubmitEvent, form: HTMLFormElement) {
    e.preventDefault();

    if (!this.canCreatePost()) return;

    const myForm = new FormData();

    if (this.selecedImg) {
      myForm.append('image', this.selecedImg);
    }

    if (this.bodyInput.value?.trim()) {
      myForm.append('body', this.bodyInput.value.trim());
    }

    myForm.append('privacy', this.privacyInput.value);

    this.createpost(myForm, form);
  }

  createpost(myForm: FormData, form: HTMLFormElement) {
    this.postsService.createPost(myForm).subscribe({
      next: (res) => {
        this.refreshCurrentFeed();
        this.resetCreatePost(form);
      },
    });
  }

  upDatePosts(postId: string, body: any) {
    this.postsService.upDatePosts(postId, body).subscribe((res) => {
      console.log(res);
    });
  }

  resetCreatePost(form: HTMLFormElement) {
    form.reset();

    this.bodyInput.reset('');
    this.bodyValue.set('');

    this.privacyInput.reset('public');

    this.selecedImg = undefined!;
    this.imageSelected.set(false);
    this.imgToDisplay.set(null);

    this.isPrivacyOpen.set(false);
  }

  // Delete Post
  deletePost(postId: string): void {
    this.postsService.deletePost(postId).subscribe({
      next: (res) => {
        this.refreshCurrentFeed();
      },
    });
  }

  // Like Post
  likedPosts = signal<string[]>([]);

  likeUnlike(postId: string) {
    this.postsService.likeUnlikePost(postId).subscribe((res) => {
      if (res.data.liked) {
        this.likedPosts.update((posts) => [...posts, postId]);
      } else {
        this.likedPosts.update((posts) => posts.filter((id) => id !== postId));
      }

      this.refreshCurrentFeed();
    });
  }

  // Share Post
  openShareModal(post: Ipost): void {
    this.sharingPost.set(post);
    this.shareBodyInput.setValue('');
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

    const post = this.sharingPost();

    if (!post || this.isSharingPost()) return;

    const body = this.shareBodyInput.value?.trim() ?? '';

    this.isSharingPost.set(true);

    this.postsService.sharePost(post._id, body).subscribe({
      next: (res) => {
        const sharedPost: Ipost = res.data.post;

        this.postData.update((posts) => {
          const updatedPosts = posts.map((currentPost) =>
            currentPost._id === post._id
              ? {
                  ...currentPost,
                  sharesCount: sharedPost.sharedPost?.sharesCount ?? currentPost.sharesCount + 1,
                }
              : currentPost,
          );

          if (this.currentFeedType() === 'all') {
            return [
              sharedPost,
              ...updatedPosts.filter((currentPost) => currentPost._id !== sharedPost._id),
            ];
          }

          return updatedPosts;
        });

        this.isSharingPost.set(false);
        this.closeShareModal();
      },

      error: (err) => {
        console.log('Share Post Error:', err);
        this.isSharingPost.set(false);
      },
    });
  }

  // Comments Count
  updateCommentsCount(postId: string, action: 'add' | 'delete') {
    this.postData.update((posts) =>
      posts.map((post) =>
        post._id === postId
          ? {
              ...post,
              commentsCount:
                action === 'add' ? post.commentsCount + 1 : Math.max(0, post.commentsCount - 1),
            }
          : post,
      ),
    );
  }

  // Update Top Comment
  updateTopComment(postId: string, updatedComment: Icomments) {
    this.postData.update((posts) =>
      posts.map((post) =>
        post._id === postId
          ? {
              ...post,
              topComment: updatedComment,
            }
          : post,
      ),
    );

    console.log('PARENT RECEIVED:', updatedComment);
    console.log('UPDATED POSTS:', this.postData());
  }

  // Like Top Comment
  likeUnlikeTopComment(postId: string, commentId: string) {
    this.commentsService.likeUnLikeComment(postId, commentId).subscribe({
      next: (res) => {
        const updatedComment = res.data.comment;

        this.postData.update((posts) =>
          posts.map((post) =>
            post._id === postId
              ? {
                  ...post,
                  topComment: updatedComment,
                }
              : post,
          ),
        );

        console.log('Updated Top Comment:', updatedComment);
      },
    });
  }

  // Delete Top Comment
  deleteTopComment(postId: string, commentId: string) {
    this.commentsService.deleteComment(postId, commentId).subscribe({
      next: () => {
        this.postData.update((posts) =>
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

  // Navigate To User Profile
  gotoUserProfile(userId: string) {
    console.log(userId);

    this.userDataService.getUserPosts(userId).subscribe((res) => {
      this.router.navigate(['/profile', userId]);
    });
  }

  // Save Post
  toggleSavedPost(postId: string) {
    this.postsService.savedPost(postId);
    this.activeMenuPostId.set(null);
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

  isEditImageSelected = signal(false);

  isUpdatingPost = signal(false);

  openEditPost(post: Ipost) {
    this.editingPost.set(post);

    this.editBodyInput.setValue(post.body ?? '');

    this.editPrivacyInput.setValue(post.privacy);

    this.editImagePreview.set(post.image || null);

    this.editSelectedImg = null;

    this.isEditImageSelected.set(false);

    this.activeMenuPostId.set(null);

    this.showEditModal.set(true);
  }

  removeEditImage() {
    this.editSelectedImg = null;

    this.isEditImageSelected.set(false);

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

        this.refreshCurrentFeed();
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

    this.isEditImageSelected.set(false);
  }

  selectEditImg(e: Event) {
    const target = e.target as HTMLInputElement;

    if (target.files && target.files.length > 0) {
      this.editSelectedImg = target.files[0];

      this.isEditImageSelected.set(true);

      const fileReader = new FileReader();

      fileReader.readAsDataURL(this.editSelectedImg);

      fileReader.onload = () => {
        this.editImagePreview.set(fileReader.result as string);
      };
    }
  }
  getCommunitiesPosts() {
    this.currentFeedType.set('communities');
    this.postsService.getFollowingPosts().subscribe({
      next: (res) => {
        this.postData.set(res.data.posts);
        this.postsService.syncSavedPosts(res.data.posts);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }
}
