import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html'
})
export class NavbarComponent {
  constructor(
    public cart:CartService,
    public auth:AuthService,
    public router:Router
  ){}

  get isTablePage(){
    return this.router.url.startsWith('/table/');
  }

  get cartName(){
    if (this.cart.session) return "Table "+this.cart.session.tableNumber;
    return "Cart";
  }

  async openCart(){
    if (!this.isTablePage && this.router.url!=='/'){
      await this.router.navigateByUrl('/');
    }
    this.cart.showCart=true;
    document.getElementById('cart')?.scrollIntoView({block:'nearest'});
  }
}
