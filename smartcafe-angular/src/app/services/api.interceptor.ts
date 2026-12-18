import { Injectable } from '@angular/core';
import { HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { tap, timeout } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  constructor(private auth:AuthService){}

  intercept(request:HttpRequest<unknown>, next:HttpHandler){
    if (!request.url.startsWith('/api/')) return next.handle(request);
    const token=this.auth.token;
    const login=request.url==='/api/auth/login';
    if (token && !login){
      const headers=request.headers.set('Authorization', 'Bearer '+token);
      request=request.clone({headers});
    }

    return next.handle(request).pipe(
      timeout(20000),
      tap({
        error:err=>{
          if (login || err.status!==401) return;
          if (localStorage.getItem('smartcafe_token')) this.auth.logout();
        }
      })
    );
  }
}
