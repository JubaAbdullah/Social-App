import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CommentsService {
  private readonly httpClient = inject(HttpClient);

  // Get Post Comments
  getPostCommets(postId: string): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/posts/${postId}/comments`);
  }

  // Create Comment
  createCommet(postId: string, body: FormData): Observable<any> {
    return this.httpClient.post(`${environment.baseUrl}/posts/${postId}/comments`, body);
  }

  // Like / Unlike Comment
  likeUnLikeComment(postId: string, commentId: string): Observable<any> {
    return this.httpClient.put(
      `${environment.baseUrl}/posts/${postId}/comments/${commentId}/like`,
      {},
    );
  }

  // Delete Comment
  deleteComment(postId: string, commentId: string): Observable<any> {
    return this.httpClient.delete(`${environment.baseUrl}/posts/${postId}/comments/${commentId}`);
  }

  // Update Comment
  updateComment(postId: string, commentId: string, body: FormData): Observable<any> {
    return this.httpClient.put(
      `${environment.baseUrl}/posts/${postId}/comments/${commentId}`,
      body,
    );
  }

  // Get Comment Replies
  getCommentReplies(
    postId: string,
    commentId: string,
    page: number = 1,
    limit: number = 10,
  ): Observable<any> {
    return this.httpClient.get(
      `${environment.baseUrl}/posts/${postId}/comments/${commentId}/replies?page=${page}&limit=${limit}`,
    );
  }

  // Create Reply
  createReply(postId: string, commentId: string, body: FormData): Observable<any> {
    return this.httpClient.post(
      `${environment.baseUrl}/posts/${postId}/comments/${commentId}/replies`,
      body,
    );
  }
  // Like / Unlike Reply
  likeUnLikeReply(postId: string, commentId: string, replyId: string): Observable<any> {
    return this.httpClient.put(
      `${environment.baseUrl}/posts/${postId}/comments/${commentId}/replies/${replyId}/like`,
      {},
    );
  }
}
