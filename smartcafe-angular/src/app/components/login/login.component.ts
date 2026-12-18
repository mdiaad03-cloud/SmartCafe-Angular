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

  login() {
    if (this.busy || !this.username.trim() || !this.password) return;
    this.busy = true;
    this.error = '';
    this.auth.login(this.username, this.password).subscribe({
      next: res => {
        if (res.role !== 'ADMIN') {
          this.failed();
          return;
        }
        this.auth.saveLogin(res);
        this.password = '';
        this.busy = false;
        this.router.navigateByUrl('/dashboard');
      },
      error: () => this.failed()
    });
  }

  failed() {
    this.error = 'Could not sign in. Check your credentials and connection.';
    this.password = '';
    this.busy = false;
  }
}
