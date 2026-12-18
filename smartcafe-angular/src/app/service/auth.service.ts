import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private url = '/api/auth';

  constructor(private http: HttpClient) {}

  login(username: string, password: string): Observable<any> {
    return this.http.post<any>(this.url + '/login', { username: username.trim(), password: password });
  }

  saveLogin(res: any) {
    localStorage.setItem('smartcafe_token', res.token);
    localStorage.setItem('smartcafe_username', res.username);
    localStorage.setItem('smartcafe_role', res.role);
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
