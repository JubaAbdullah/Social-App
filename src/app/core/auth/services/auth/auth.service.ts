import { UserData } from './../../../models/user-data.interface';

import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

  private readonly httpClient = inject(HttpClient);

  userData : WritableSignal<UserData> = signal({} as UserData )

  // get User data 
  getUserData(){
    this.userData.set(JSON.parse(localStorage.getItem("socialUser")!))
  }

  // Register
  sendRegisterData(data: object): Observable<any> {
    return this.httpClient.post(
      `${environment.baseUrl}/users/signup`,
      data
    );
  }


  // Login
  sendLoginData(data: object): Observable<any> {
    return this.httpClient.post(
      `${environment.baseUrl}/users/signin`,
      data
    );
  }


}
