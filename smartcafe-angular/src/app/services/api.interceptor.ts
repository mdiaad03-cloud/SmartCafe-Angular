import { Injectable } from '@angular/core';
import { HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { tap } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  constructor(private auth:AuthService){}

  intercept(request:HttpRequest<unknown>, next:HttpHandler){
    const token=this.auth.token;
    const isLogin=request.url==='/api/auth/login';

    if (request.url.startsWith('/api/') && token && !isLogin){
      const headers=request.headers.set('Authorization', 'Bearer '+token);
      request=request.clone({headers});
    }

    return next.handle(request).pipe(
      tap({
        error:err=>{
          if (err.status===401 && !isLogin) this.auth.logout();
        }
      })
    );
  }
}
