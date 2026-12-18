import { Injectable } from '@angular/core';
import { HttpClient, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { CanActivate, Router } from '@angular/router';
import { firstValueFrom, tap, timeout } from 'rxjs';

interface Admin {
  token:string;
  username:string;
  role:string;
}

@Injectable({providedIn:'root'})
export class AuthService implements CanActivate {
  constructor(private http:HttpClient,private router:Router){}

  get token(){
    const token=localStorage.getItem('smartcafe_token');
    if (!token || localStorage.getItem('smartcafe_role')!='ADMIN') return '';
    try {
      const data=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      return JSON.parse(atob(data)).exp*1000>Date.now() ? token : '';
    } catch {
      return '';
    }
  }

  canActivate(){
    return this.token ? true : this.router.parseUrl('/admin/login');
  }

  async login(username:string,password:string){
    const admin=await firstValueFrom(this.http.post<Admin>('/api/auth/login',{username:username.trim(),password}));
    if (admin.role!=='ADMIN') throw new Error();
    localStorage.setItem('smartcafe_token',admin.token);
    localStorage.setItem('smartcafe_role',admin.role);
    localStorage.setItem('smartcafe_username',admin.username);
    if (!this.token) throw new Error();
    await this.router.navigateByUrl('/dashboard');
  }

  logout(){
    localStorage.removeItem('smartcafe_token');
    localStorage.removeItem('smartcafe_role');
    localStorage.removeItem('smartcafe_email');
    localStorage.removeItem('smartcafe_username');
    this.router.navigateByUrl('/admin/login');
  }
}

@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  constructor(private auth:AuthService){}

  intercept(req:HttpRequest<unknown>,next:HttpHandler){
    if (!req.url.startsWith('/api/')) return next.handle(req);
    const token=this.auth.token;
    const login=req.url==='/api/auth/login';
    if (token && !login) req=req.clone({setHeaders:{Authorization:'Bearer '+token}});
    return next.handle(req).pipe(timeout(20000),tap({
      error:err=>{
        if (err.status===401 && !login && localStorage.getItem('smartcafe_token')) this.auth.logout();
      }
    }));
  }
}
