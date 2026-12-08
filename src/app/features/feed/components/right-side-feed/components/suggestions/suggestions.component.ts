import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { Isuggest } from '../../../../../../core/models/isuggest.interface';
import { Router, RouterLink } from '@angular/router';
import { SuggestionsService } from '../../../../../../core/services/Suggestions/suggestions.service';
import { UserDataService } from '../../../../../../core/services/userData/user-data.service';
import { FollowPipe } from '../../../../../../shared/pipes/follow/follow-pipe';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-suggestions',
  imports: [RouterLink , FollowPipe , FormsModule],
  templateUrl: './suggestions.component.html',
  styleUrl: './suggestions.component.css',
})
export class SuggestionsComponent implements OnInit {
  private readonly suggestionsService = inject(SuggestionsService);
  private readonly userDataService = inject(UserDataService);
  private readonly router = inject(Router);
  suggestions: WritableSignal<Isuggest[]> = signal([]);
  followingUsers = signal<Record<string, boolean>>({});
  searchWord = signal('')
  number = signal(1);
  isLoading = signal(false);

  ngOnInit(): void {
    this.loadSuggestions();
  }
  loadSuggestions(): void {
    this.suggestionsService.getSuggestions(this.number()).subscribe((res) => {
      console.log(res.data.suggestions);
      this.suggestions.set(res.data.suggestions);
      this.isLoading.set(false);
    });
  }
  getUsers(): void {
    this.isLoading.set(true);
    this.number.update((num) => num +1);
    this.loadSuggestions();
  }
  gotoUserProfile(userId: string) {
    console.log(userId);
    this.userDataService.getUserPosts(userId).subscribe((res) => {
      this.router.navigate(['/profile', userId]);
    });
  }

  followUnfollowUser(userId: string) {
    this.suggestionsService.followUnFollowUser(userId).subscribe({
      next: (res) => {
        if (res.success) {
          // Update Follow Button
          this.followingUsers.update((users) => ({
            ...users,
            [userId]: res.data.following,
          }));

          // Update Sidebar Following Count
          this.userDataService.updateFollowingCount(res.data.following);
        }
      },
      error: (err) => {
        console.log(err);
      },
    });
  }
}
