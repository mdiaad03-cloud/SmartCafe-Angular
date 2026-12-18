import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CanActivate, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface Admin {
  token:string;
  username:string;
  role:string;
}

@Injectable({ providedIn: 'root' })
export class AuthService implements CanActivate {
  constructor(
    private http:HttpClient,
    private router:Router
  ){}

  get token(){
    const token=localStorage.getItem('smartcafe_token');
    if (!token || localStorage.getItem('smartcafe_role')!='ADMIN') return '';
    try {
      const data=token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const expiresAt=JSON.parse(atob(data)).exp*1000;
      if (expiresAt>Date.now()) return token;
      return '';
    } catch {
      return '';
    }
  }

  canActivate(){
    if (this.token) return true;
    return this.router.parseUrl('/admin/login');
  }

  async login(username:string, password:string){
    const user={username:username.trim(), password};
    const admin=await firstValueFrom(this.http.post<Admin>('/api/auth/login', user));
    if (admin.role!=='ADMIN') throw new Error();
    localStorage.setItem('smartcafe_token', admin.token);
    localStorage.setItem('smartcafe_role', admin.role);
    localStorage.setItem('smartcafe_username', admin.username);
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
