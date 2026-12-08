import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { SuggestionsService } from '../../../../core/services/Suggestions/suggestions.service';
import { Isuggest } from '../../../../core/models/isuggest.interface';
import { Router, RouterLink } from '@angular/router';
import { UserDataService } from '../../../../core/services/userData/user-data.service';
import { FollowPipe } from '../../../../shared/pipes/follow/follow-pipe';
import { FormsModule, ɵInternalFormsSharedModule } from '@angular/forms';
import { single } from 'rxjs';

@Component({
  selector: 'app-right-side-feed',
  imports: [RouterLink, FollowPipe, ɵInternalFormsSharedModule , FormsModule],
  templateUrl: './right-side-feed.component.html',
})
export class RightSideFeedComponent implements OnInit {
  private readonly suggestionsService = inject(SuggestionsService);
  private readonly userDataService = inject(UserDataService);
  private readonly router = inject(Router);
  searchWord = signal('')
  suggestions: WritableSignal<Isuggest[]> = signal([]);
  ngOnInit(): void {
    this.suggestionsService.getSuggestions(1).subscribe((res) => {
      this.suggestions.set(res.data.suggestions);
    });
  }
  gotoUserProfile(userId: string) {
    console.log(userId);
    this.userDataService.getUserPosts(userId).subscribe((res) => {
      this.router.navigate(['/profile', userId]);
    });
  }

  followingUsers = signal<Record<string, boolean>>({});
  followUnfollowUser(userId: string) {
  this.suggestionsService.followUnFollowUser(userId).subscribe({
    next: (res) => {
      if (res.success) {
        this.followingUsers.update((users) => ({
          ...users,
          [userId]: res.data.following,
        }));

        this.userDataService.updateFollowingCount(res.data.following);
      }
    },
    error: (err) => {
      console.log(err);
    },
  });
}
  isFollowing(userId: string): boolean {
    return this.followingUsers()[userId] ?? false;
  }
}
