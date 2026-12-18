import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../service/cart.service';
import { AuthService } from '../../service/auth.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  constructor(
    public cart: CartService,
    public auth: AuthService,
    public router: Router
  ) {}

  get isTablePage(): boolean {
    return this.router.url.startsWith('/table/');
  }

  get cartName(): string {
    if (this.cart.session) return 'Table ' + this.cart.session.tableNumber;
    return 'Cart';
  }

  openCart() {
    if (!this.isTablePage && this.router.url !== '/') {
      this.router.navigateByUrl('/').then(() => this.showCart());
    } else {
      this.showCart();
    }
  }

  showCart() {
    this.cart.showCart = true;
    document.getElementById('cart')?.scrollIntoView({ block: 'nearest' });
  }

  signOut() {
    this.auth.logout();
    this.router.navigateByUrl('/admin/login');
  }
}
