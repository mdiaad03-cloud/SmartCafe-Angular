import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector:'app-navbar',
  templateUrl:'./navbar.component.html'
})
export class NavbarComponent {
  constructor(public cart:CartService,public auth:AuthService,public router:Router){}

  async openCart(){
    if (!this.router.url.startsWith('/table/') && this.router.url!='/') await this.router.navigateByUrl('/');
    this.cart.showCart=true;
    document.getElementById('cart')?.scrollIntoView({block:'nearest'});
  }
}
