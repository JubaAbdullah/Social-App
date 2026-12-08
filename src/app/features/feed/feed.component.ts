
import { Component, ViewChild } from '@angular/core';
import { LeftSideFeedComponent } from './components/left-side-feed/left-side-feed.component';
import { CenterFeedComponent } from './components/center-feed/center-feed.component';
import { RightSideFeedComponent } from './components/right-side-feed/right-side-feed.component';

@Component({
  selector: 'app-feed',
  imports: [LeftSideFeedComponent, CenterFeedComponent, RightSideFeedComponent],
  templateUrl: './feed.component.html',
  styleUrl: './feed.component.css',
})
export class FeedComponent {
  @ViewChild(CenterFeedComponent)
  centerFeed!: CenterFeedComponent;

  loadSavedPosts() {
    this.centerFeed.getSavedPosts();
  }

  loadMyPosts() {
    this.centerFeed.getMyPosts();
  }

  loadCommunitiesPosts() {
    this.centerFeed.getCommunitiesPosts();
  }
}
