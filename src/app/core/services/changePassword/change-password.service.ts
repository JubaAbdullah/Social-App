
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface IChangePassword {
  password: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class ChangePasswordService {
  private readonly httpClient = inject(HttpClient);

  changePassword(body: IChangePassword): Observable<any> {
    return this.httpClient.patch(
      `${environment.baseUrl}/users/change-password`,
      body
    );
  }
}
