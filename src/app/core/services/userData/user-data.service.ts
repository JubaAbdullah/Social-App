
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { MyProfile } from '../../models/my-profile.interface';

@Injectable({
  providedIn: 'root',
})
export class UserDataService {
  private readonly httpClient = inject(HttpClient);

  userProfile: WritableSignal<MyProfile> = signal({} as MyProfile);

  getUserPosts(userId: string): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/users/${userId}/posts`);
  }

  getUserProfile(userId: string): Observable<any> {
    return this.httpClient.get(`${environment.baseUrl}/users/${userId}/profile`);
  }

  uploadProfilePhoto(formData: FormData): Observable<any> {
    return this.httpClient.put(`${environment.baseUrl}/users/upload-photo`, formData);
  }

  uploadCoverPhoto(formData: FormData): Observable<any> {
    return this.httpClient.put(`${environment.baseUrl}/users/upload-cover`, formData);
  }

  removeCoverPhoto(): Observable<any> {
    return this.httpClient.delete(`${environment.baseUrl}/users/cover`);
  }

  updateFollowingCount(isFollowing: boolean) {
    this.userProfile.update((profile) => ({
      ...profile,
      followingCount: Math.max(0, profile.followingCount + (isFollowing ? 1 : -1)),
    }));
  }
}
