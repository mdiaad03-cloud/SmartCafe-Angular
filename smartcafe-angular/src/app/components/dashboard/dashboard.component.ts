import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CafeService } from '../../service/cafe.service';
import { AuthService } from '../../service/auth.service';
import { Order } from '../../models/order.model';
import { OrderItem } from '../../models/order-item.model';
import { CafeTable } from '../../models/cafe-table.model';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  orders: Order[] = [];
  tables: CafeTable[] = [];
  orderItems: Record<number, OrderItem[]> = {};
  filters: string[] = ['ALL', 'PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  filter: string = 'ALL';
  error: string = '';
  loading: boolean = true;
  busy: boolean = false;
  timer: number = 0;

  constructor(
    private cafe: CafeService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    if (!this.auth.isAdmin()) {
      this.router.navigateByUrl('/admin/login');
      return;
    }
    this.loadDashboard();
    this.timer = window.setInterval(() => this.loadDashboard(), 5000);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  async loadDashboard() {
    try {
      let orders = await this.cafe.getOrders();
      let tables = await this.cafe.getTables();
      this.tables = tables.sort((a, b) => a.number - b.number);
      this.orders = this.sortOrders(orders);
      this.error = '';
    } catch {
      this.error = 'Could not load the dashboard. Retrying…';
    } finally {
      this.loading = false;
    }
  }

  sortOrders(orders: Order[]) {
    orders.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    let active = orders.filter(order => this.inProgress(order));
    let done = orders.filter(order => !this.inProgress(order));
    return active.concat(done);
  }

  inProgress(order: Order): boolean {
    return order.status === 'PENDING' || order.status === 'PREPARING';
  }

  count(status: string): number {
    return this.orders.filter(order => order.status === status).length;
  }

  get visibleOrders(): Order[] {
    if (this.filter === 'ALL') return this.orders;
    return this.orders.filter(order => order.status === this.filter);
  }

  tableBusy(table: CafeTable): boolean {
    return this.orders.some(order => order.tableSession.cafeTable.id === table.id && this.inProgress(order));
  }

  async showItems(order: Order) {
    if (this.orderItems[order.id]) {
      delete this.orderItems[order.id];
      return;
    }

    try {
      this.orderItems[order.id] = await this.cafe.getOrderItems(order.id);
    } catch {
      this.error = 'Could not load order #' + order.id;
    }
  }

  async nextStep(order: Order) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      let status = order.status === 'PENDING' ? 'PREPARING' : 'READY';
      await this.cafe.changeStatus(order.id, status);
      this.loadDashboard();
    } catch {
      this.error = 'Could not update order #' + order.id;
    } finally {
      this.busy = false;
    }
  }

  async endSession(table: CafeTable) {
    if (this.busy) return;
    if (!confirm('End the session for table ' + table.number + '?')) return;

    this.busy = true;
    this.error = '';
    try {
      await this.cafe.endSession(table.id);
      this.loadDashboard();
    } catch {
      this.error = 'Could not end this session.';
    } finally {
      this.busy = false;
    }
  }
}
