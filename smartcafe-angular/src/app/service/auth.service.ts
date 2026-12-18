import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

interface Admin {
  username: string;
  token: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private url = '/api/auth';

  constructor(private http: HttpClient) {}

  async login(username: string, password: string) {
    let user = { username: username.trim(), password };
    let admin = await firstValueFrom(this.http.post<Admin>(this.url + '/login', user));
    if (admin.role !== 'ADMIN') throw new Error();

    localStorage.setItem('smartcafe_token', admin.token);
    localStorage.setItem('smartcafe_username', admin.username);
    localStorage.setItem('smartcafe_role', admin.role);
  }

  getToken(): string {
    return localStorage.getItem('smartcafe_token') || '';
  }

  getUsername(): string {
    return localStorage.getItem('smartcafe_username') || '';
  }

  isAdmin(): boolean {
    return localStorage.getItem('smartcafe_role') === 'ADMIN';
  }

  logout() {
    localStorage.removeItem('smartcafe_token');
    localStorage.removeItem('smartcafe_username');
    localStorage.removeItem('smartcafe_role');
  }
}
