import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SuggestionsService {
  private readonly httpClient = inject(HttpClient)


  getSuggestions( pageNumber : number):Observable<any>{
    return this.httpClient.get(`${environment.baseUrl}/users/suggestions?page=${pageNumber}&limit=20`)
  }
  followUnFollowUser(userId : string):Observable<any>{
    return this.httpClient.put(`${environment.baseUrl}/users/${userId}/follow`,{})
  }

}
