import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CafeService } from '../../service/cafe.service';
import { CartService } from '../../service/cart.service';
import { Category } from '../../models/category.model';
import { MenuItem } from '../../models/menu-item.model';
import { CartItem } from '../../models/cart-item.model';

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
  pageSize: number = 6;
  lastId: number = 0;
  prevIds: number[] = [];
  hasMore: boolean = false;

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

  async loadMenu() {
    let token = this.route.snapshot.paramMap.get('qrToken');
    this.loading = true;
    this.error = '';
    this.selectedDrink = undefined;

    if (token && token !== this.cart.session?.qrToken) {
      this.cart.setSession(null);
    }

    try {
      let [result, categories] = await Promise.all([
        this.cafe.getItemsPage(0, 0, this.pageSize),
        this.cafe.getCategories()
      ]);
      this.lastId = 0;
      this.prevIds = [];
      this.hasMore = !result.last;
      this.setMenu(result.content, categories);
      if (token) await this.joinTable(token);
      await this.loadCart();
    } catch {
      this.error = 'Could not load the menu. Check your connection and try again.';
    } finally {
      this.loading = false;
      if (!this.categories.includes(this.cart.category)) this.cart.category = 'All';
    }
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

  async joinTable(token: string) {
    let table = await this.cafe.getTable(token);
    let session = await this.cafe.startSession(table.id);

    this.cart.setSession({
      sessionId: session.id,
      tableId: table.id,
      tableNumber: table.number || table.id,
      qrToken: token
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

  async nextPage() {
    if (!this.hasMore || !this.items.length) return;
    let nextId = this.items[this.items.length - 1].id;
    this.error = '';
    try {
      let result = await this.cafe.getItemsPage(nextId, 0, this.pageSize);
      this.prevIds.push(this.lastId);
      this.lastId = nextId;
      this.items = result.content;
      this.hasMore = !result.last;
    } catch {
      this.error = 'Could not load next page. Please try again.';
    }
  }

  async prevPage() {
    if (!this.prevIds.length) return;
    let prevId = this.prevIds[this.prevIds.length - 1];
    this.error = '';
    try {
      let result = await this.cafe.getItemsPage(prevId, 0, this.pageSize);
      this.prevIds.pop();
      this.lastId = prevId;
      this.items = result.content;
      this.hasMore = !result.last;
    } catch {
      this.error = 'Could not load previous page. Please try again.';
    }
  }

  get cartTitle(): string {
    if (this.cart.session) return 'Table ' + this.cart.session.tableNumber;
    return 'Table';
  }

  async loadCart() {
    let session = this.cart.session;
    if (!session) return;

    let active = await this.cafe.getActiveSession(session.tableId);
    if (session !== this.cart.session) return;

    if (active?.id !== session.sessionId || active.status !== 'ACTIVE') {
      this.cart.setSession(null);
      this.cart.showCart = false;
      this.selectedDrink = undefined;
      this.error = 'This table session has ended. Choose your table again.';
      return;
    }

    let items = await this.cafe.getCart(session.sessionId);
    if (session === this.cart.session) this.cart.rows = items;
  }

  async refreshCart() {
    if (this.loading || this.busy || document.hidden) return;
    try {
      await this.loadCart();
    } catch {
      // The timer will try again in 3 seconds.
    }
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
    if (this.busy) return;
    let sessionId = this.cart.session.sessionId;
    let name = this.customerName.trim();
    this.updateCart(this.cafe.addToCart(sessionId, drink.id, name));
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
    if (this.busy) return;
    this.updateCart(this.cafe.removeFromCart(row.id));
  }

  async updateCart(request: Promise<unknown>) {
    this.busy = true;
    this.error = '';
    try {
      await request;
      await this.loadCart();
    } catch {
      this.error = 'Could not update the cart. Please try again.';
    } finally {
      this.busy = false;
    }
  }

  async sendOrder() {
    let session = this.cart.session;
    if (!session || this.busy || !this.cart.count) return;

    this.busy = true;
    this.error = '';
    try {
      let order = await this.cafe.createOrder(session.tableId);
      this.cart.rows = [];
      localStorage.setItem('smartcafe_order', String(order.id));
      this.router.navigate(['/order', order.id]);
    } catch {
      this.error = 'Could not send the order. Please try again.';
    } finally {
      this.busy = false;
    }
  }

  leaveTable() {
    this.cart.setSession(null);
    this.cart.showCart = false;
    this.error = '';
    if (this.router.url === '/') this.loadMenu();
    else this.router.navigateByUrl('/');
  }
}
