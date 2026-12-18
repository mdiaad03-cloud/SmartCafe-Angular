import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CafeService } from '../../service/cafe.service';
import { Order } from '../../models/order.model';
import { OrderItem } from '../../models/order-item.model';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html',
  styleUrls: ['./order.component.css']
})
export class OrderComponent implements OnInit, OnDestroy {
  orderId: number = 0;
  order?: Order;
  items: OrderItem[] = [];
  steps: string[] = ['PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  error: string = '';
  timer: number = 0;

  constructor(
    private cafe: CafeService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.orderId = Number(this.route.snapshot.paramMap.get('orderId'));
    this.loadOrder();
    this.timer = window.setInterval(() => this.loadOrder(), 4000);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  async loadOrder() {
    try {
      let orders = await this.cafe.getOrders();
      let order = orders.find(item => item.id === this.orderId);
      if (!order) {
        this.error = 'Order not found.';
        return;
      }

      this.items = await this.cafe.getOrderItems(this.orderId);
      this.order = order;
      this.error = '';

      if (order.status === 'READY' || order.status === 'DELIVERED') {
        clearInterval(this.timer);
      }
    } catch {
      this.error = 'Could not update this order. Retrying…';
    }
  }

  isDone(step: string): boolean {
    if (!this.order) return false;
    return this.steps.indexOf(step) <= this.steps.indexOf(this.order.status);
  }

  get service(): number {
    if (!this.order) return 0;
    let subtotal = 0;
    for (let item of this.items) {
      subtotal += item.quantity * item.unitPrice;
    }
    return this.order.total - subtotal;
  }
}
