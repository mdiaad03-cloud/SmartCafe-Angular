import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, forkJoin } from 'rxjs';
import { CafeService } from '../service/cafe.service';
import { CartService } from '../service/cart.service';
import { Category } from '../models/category.model';
import { MenuItem } from '../models/menu-item.model';
import { CartItem } from '../models/cart-item.model';

// Photos in assets/drinks that have a different name than the drink
const photos: Record<string, string> = {
  'iced caramel macchiato': 'caramel-macchiato',
  'iced white chocolate mocha': 'iced-spanish-latte',
  'flat white': 'cappuccino',
  'latte': 'cappuccino',
  'mocha': 'mocha-frappuccino',
  'java chip frappuccino': 'mocha-frappuccino',
  'strawberry acai refresher': 'strawberry-refresher',
  'mango dragonfruit refresher': 'karkadeh-berry-cooler'
};

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent implements OnInit, OnDestroy {
  items: MenuItem[] = [];
  categories: string[] = [];
  customerName: string = localStorage.getItem('smartcafe_name') || '';
  selectedDrink?: MenuItem;
  loading: boolean = true;
  busy: boolean = false;
  error: string = '';
  lastOrder: string | null = localStorage.getItem('smartcafe_order');
  timer: number = 0;
  routeChange?: Subscription;

  constructor(
    public cart: CartService,
    private cafe: CafeService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.routeChange = this.route.paramMap.subscribe(() => this.loadMenu());
    this.timer = window.setInterval(() => this.refreshCart(), 3000);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    this.routeChange?.unsubscribe();
    this.cart.showCart = false;
  }

  loadMenu() {
    let token = this.route.snapshot.paramMap.get('qrToken');
    this.loading = true;
    this.error = '';
    this.selectedDrink = undefined;

    if (token && token !== this.cart.session?.qrToken) {
      this.cart.setSession(null);
    }

    forkJoin([this.cafe.getItems(), this.cafe.getCategories()]).subscribe({
      next: ([items, categories]) => {
        this.setMenu(items, categories);
        if (token) this.joinTable(token);
        else this.loadCart(() => this.finishLoading(), () => this.loadFailed());
      },
      error: () => this.loadFailed()
    });
  }

  loadFailed() {
    this.error = 'Could not load the menu. Check your connection and try again.';
    this.finishLoading();
  }

  finishLoading() {
    this.loading = false;
    if (!this.categories.includes(this.cart.category)) this.cart.category = 'All';
  }

  setMenu(items: MenuItem[], categories: Category[]) {
    this.items = items;
    this.categories = ['All'];

    for (let category of categories) {
      this.addCategory(category.name);
    }
    for (let item of items) {
      this.addCategory(this.categoryOf(item));
    }
  }

  addCategory(name: string) {
    if (!this.categories.includes(name)) {
      this.categories.push(name);
    }
  }

  categoryOf(item: MenuItem): string {
    return item.category?.name || 'Other';
  }

  joinTable(token: string) {
    this.cafe.getTable(token).subscribe({
      next: table => {
        this.cafe.startSession(table.id).subscribe({
          next: session => {
            this.cart.setSession({
              sessionId: session.id,
              tableId: table.id,
              tableNumber: table.number || table.id,
              qrToken: token
            });
            this.loadCart(() => this.finishLoading(), () => this.loadFailed());
          },
          error: () => this.loadFailed()
        });
      },
      error: () => this.loadFailed()
    });
  }

  get filteredDrinks(): MenuItem[] {
    let searchText = this.cart.searchText.trim().toLowerCase();
    let category = this.cart.category;

    return this.items.filter(drink => {
      if (category !== 'All' && this.categoryOf(drink) !== category) return false;
      let text = drink.name + ' ' + this.categoryOf(drink);
      return text.toLowerCase().includes(searchText);
    });
  }

  clearSearch() {
    this.cart.searchText = '';
    this.cart.category = 'All';
  }

  get cartTitle(): string {
    if (this.cart.session) return 'Table ' + this.cart.session.tableNumber;
    return 'Table';
  }

  // Photo of the drink: the image from the server, or a file in assets/drinks
  photo(drink: MenuItem): string {
    if (drink.image && /^(https?:\/\/|\/)/.test(drink.image)) return drink.image;
    let drinkName = drink.name.toLowerCase().trim();
    let fileName = photos[drinkName] || drinkName.replace(/[^a-z0-9]+/g, '-');
    return 'assets/drinks/' + fileName + '.jpg';
  }

  fallback(event: Event) {
    let image = event.target as HTMLImageElement;
    if (image.src.endsWith('/default-drink.jpg')) return;
    image.src = 'assets/drinks/default-drink.jpg';
  }

  loadCart(done: () => void = () => {}, failed: () => void = () => {}) {
    let session = this.cart.session;
    if (!session) {
      done();
      return;
    }

    this.cafe.getActiveSession(session.tableId).subscribe({
      next: active => {
        if (!active || active.id !== session!.sessionId || active.status !== 'ACTIVE') {
          this.cart.setSession(null);
          this.cart.showCart = false;
          this.selectedDrink = undefined;
          this.error = 'This table session has ended. Choose your table again.';
          done();
          return;
        }
        this.cafe.getCart(session!.sessionId).subscribe({
          next: rows => {
            this.cart.rows = rows;
            done();
          },
          error: () => failed()
        });
      },
      error: () => failed()
    });
  }

  // The automatic refresh is silent, the next try is after 3 seconds
  refreshCart() {
    if (this.loading || this.busy || !this.cart.session || document.hidden) return;
    this.loadCart();
  }

  addToCart(drink: MenuItem) {
    if (!this.cart.session) {
      this.cart.showScanner = true;
      return;
    }
    if (!this.customerName.trim()) {
      this.selectedDrink = drink;
      return;
    }
    this.changeCart(this.cafe.addToCart(this.cart.session.sessionId, drink.id, this.customerName.trim()));
  }

  cancelName() {
    this.selectedDrink = undefined;
    this.customerName = '';
  }

  changeName() {
    this.customerName = '';
    localStorage.removeItem('smartcafe_name');
  }

  saveName() {
    if (!this.customerName.trim() || !this.selectedDrink) return;
    this.customerName = this.customerName.trim();
    localStorage.setItem('smartcafe_name', this.customerName);
    this.addToCart(this.selectedDrink);
    this.selectedDrink = undefined;
  }

  removeFromCart(row: CartItem) {
    this.changeCart(this.cafe.removeFromCart(row.id));
  }

  // Runs a cart change, then loads the cart again
  changeCart(action: Observable<any>) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    let failed = () => {
      this.error = 'Could not update the cart. Please try again.';
      this.busy = false;
    };
    action.subscribe({
      next: () => this.loadCart(() => this.busy = false, failed),
      error: failed
    });
  }

  sendOrder() {
    let session = this.cart.session;
    if (!session || this.busy || !this.cart.count) return;
    this.busy = true;
    this.error = '';
    this.cafe.createOrder(session.tableId).subscribe({
      next: order => {
        this.cart.rows = [];
        localStorage.setItem('smartcafe_order', String(order.id));
        this.router.navigate(['/order', order.id]);
        this.busy = false;
      },
      error: () => {
        this.error = 'Could not send the order. Please try again.';
        this.busy = false;
      }
    });
  }

  leaveTable() {
    this.cart.setSession(null);
    this.cart.showCart = false;
    this.error = '';
    if (this.router.url === '/') this.loadMenu();
    else this.router.navigateByUrl('/');
  }
}
