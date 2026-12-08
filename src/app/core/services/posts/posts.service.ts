import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PostsService {
  private readonly httpClient = inject(HttpClient);

  savedPosts: WritableSignal<Set<string>> = signal(new Set());

  save = signal(false);

  getAllPosts(): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/posts`);
  }

  createPost(body: any): Observable<any> {
    return this.httpClient.post(`${environment.baseUrl}/posts`, body);
  }

  getSinglePost(postId: any): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/posts/${postId}`);
  }

  deletePost(postId: any): Observable<any> {
    return this.httpClient.delete(`${environment.baseUrl}/posts/${postId}`);
  }

  likeUnlikePost(postId: string): Observable<any> {
    return this.httpClient.put(`${environment.baseUrl}/posts/${postId}/like`, {});
  }

  bookMarkUnBookMarkPost(postId: string): Observable<any> {
    return this.httpClient.put(`${environment.baseUrl}/posts/${postId}/bookmark`, {});
  }

  // Share Post
  sharePost(postId: string, body: string): Observable<any> {
    return this.httpClient.post(`${environment.baseUrl}/posts/${postId}/share`, { body });
  }

  getBookMarks(): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/users/bookmarks`);
  }

  savedPost(postId: string) {
    this.bookMarkUnBookMarkPost(postId).subscribe({
      next: (res) => {
        if (res.success) {
          this.savedPosts.update((posts) => {
            const updated = new Set(posts);

            if (res.data.bookmarked) {
              updated.add(postId);
            } else {
              updated.delete(postId);
            }

            return updated;
          });
        }
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  isPostSaved(postId: string): boolean {
    return this.savedPosts().has(postId);
  }

  syncSavedPosts(posts: any[]) {
    this.savedPosts.update((currentPosts) => {
      const updated = new Set(currentPosts);

      for (const post of posts) {
        if (post.bookmarked) {
          updated.add(post._id);
        } else {
          updated.delete(post._id);
        }
      }

      return updated;
    });
  }

  upDatePosts(postId: string, body: any): Observable<any> {
    return this.httpClient.put(`${environment.baseUrl}/posts/${postId}`, body);
  }
  getFollowingPosts(): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/posts/feed?only=following&limit=10`);
  }
}
