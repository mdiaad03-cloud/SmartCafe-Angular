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

  loadOrder() {
    this.cafe.getOrders().subscribe({
      next: orders => {
        let order = orders.find(o => o.id === this.orderId);
        if (!order) {
          this.error = 'Order not found.';
          return;
        }
        this.cafe.getOrderItems(this.orderId).subscribe({
          next: items => {
            this.items = items;
            this.order = order;
            this.error = '';

            // When the order is ready we do not need to refresh anymore
            if (order!.status === 'READY' || order!.status === 'DELIVERED') clearInterval(this.timer);
          },
          error: () => this.error = 'Could not update this order. Retrying…'
        });
      },
      error: () => this.error = 'Could not update this order. Retrying…'
    });
  }

  // A step is colored when the order reached it or passed it
  isDone(step: string): boolean {
    return this.steps.indexOf(step) <= this.steps.indexOf(this.order!.status);
  }

  get service(): number {
    let subtotal = 0;
    for (let item of this.items) {
      subtotal += item.quantity * item.unitPrice;
    }
    return this.order!.total - subtotal;
  }
}
