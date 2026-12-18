import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent {
  username:string="";
  password:string="";
  busy:boolean=false;
  error:string="";

  constructor(private auth:AuthService){}

  async login(){
    if (this.busy || !this.username.trim() || !this.password) return;
    this.busy=true;
    this.error="";
    try {
      await this.auth.login(this.username, this.password);
    } catch {
      this.error='Could not sign in. Check your credentials and connection.';
    } finally {
      this.password="";
      this.busy=false;
    }
  }
}
