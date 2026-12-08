import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../../core/auth/services/auth/auth.service';
import { UserDataService } from '../../../../core/services/userData/user-data.service';
import { PostsService } from '../../../../core/services/posts/posts.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-left-side-feed',
  imports: [RouterLink, RouterLinkActive, NgClass],
  templateUrl: './left-side-feed.component.html',
  styleUrl: './left-side-feed.component.css',
})
export class LeftSideFeedComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly userDataService = inject(UserDataService);
  private readonly postsService = inject(PostsService);

  userProfile = this.userDataService.userProfile;
  userData = this.authService.userData;
  @Output() showSavedPosts = new EventEmitter<void>();
  @Output() showMyPosts = new EventEmitter<void>();
  @Output() showAllPosts = new EventEmitter<void>();
  @Output() showCommunitiesPosts = new EventEmitter<void>();
  activeMenu = signal('feed');

  ngOnInit(): void {
    this.authService.getUserData();
    this.getUserProfile(this.userData()._id);
  }
  getUserProfile(userId: string) {
    this.userDataService.getUserProfile(userId).subscribe((res) => {
      this.userDataService.userProfile.set(res.data.user);
    });
  }
}
