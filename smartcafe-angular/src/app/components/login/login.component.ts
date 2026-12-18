import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  username: string = '';
  password: string = '';
  busy: boolean = false;
  error: string = '';

  constructor(private auth: AuthService, private router: Router) {}

  async login() {
    if (this.busy || !this.username.trim() || !this.password) return;
    this.busy = true;
    this.error = '';

    try {
      await this.auth.login(this.username, this.password);
      this.router.navigateByUrl('/dashboard');
    } catch {
      this.error = 'Could not sign in. Check your credentials and connection.';
    } finally {
      this.password = '';
      this.busy = false;
    }
  }
}
