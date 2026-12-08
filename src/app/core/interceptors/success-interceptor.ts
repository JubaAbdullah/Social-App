
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { tap } from 'rxjs';
import { ApiResponse } from '../models/iapi-response.interface';

export const successInterceptor: HttpInterceptorFn = (req, next) => {
  const toastrService = inject(ToastrService);

  return next(req).pipe(
    tap((res) => {

      if (!(res instanceof HttpResponse)) return;

      // Ignore GET and other non-modifying requests
      const allowedMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

      if (!allowedMethods.includes(req.method)) return;

      const body = res.body as ApiResponse | null;

      if (!body?.message) return;

      toastrService.success(body.message, 'Success!', {
        progressBar: true,
        timeOut: 2000,
        closeButton: true,
      });

    }),
  );
};
