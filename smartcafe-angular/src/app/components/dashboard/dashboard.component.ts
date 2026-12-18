import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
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

  loadDashboard() {
    this.cafe.getOrders().subscribe({
      next: orders => {
        this.cafe.getTables().subscribe({
          next: tables => {
            for (let table of tables) {
              if (!table.number) table.number = table.id;
            }
            this.tables = tables.sort((a, b) => a.number - b.number);

            // Orders in progress first, the oldest on top
            orders.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
            let active = orders.filter(order => this.inProgress(order));
            let done = orders.filter(order => !this.inProgress(order));
            this.orders = [...active, ...done];
            this.error = '';
            this.loading = false;
          },
          error: () => this.loadFailed()
        });
      },
      error: () => this.loadFailed()
    });
  }

  loadFailed() {
    this.error = 'Could not load the dashboard. Retrying…';
    this.loading = false;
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

  showItems(order: Order) {
    if (this.orderItems[order.id]) {
      delete this.orderItems[order.id];
      return;
    }
    this.cafe.getOrderItems(order.id).subscribe({
      next: items => this.orderItems[order.id] = items,
      error: () => this.error = 'Could not load order #' + order.id
    });
  }

  nextStep(order: Order) {
    let status = order.status === 'PENDING' ? 'PREPARING' : 'READY';
    this.run(this.cafe.changeStatus(order.id, status), 'Could not update order #' + order.id);
  }

  endSession(table: CafeTable) {
    if (!confirm('End the session for table ' + table.number + '?')) return;
    this.run(this.cafe.endSession(table.id), 'Could not end this session.');
  }

  // Runs any action, then refreshes the dashboard
  run(action: Observable<any>, errorMessage: string) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    action.subscribe({
      next: () => {
        this.busy = false;
        this.loadDashboard();
      },
      error: () => {
        this.error = errorMessage;
        this.busy = false;
      }
    });
  }
}
