import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Order, OrderItem } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html'
})
export class OrderComponent implements OnInit, OnDestroy {
  orderId:number=0;
  order?:Order;
  items:OrderItem[]=[];
  steps=['PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  error:string="";
  private timer:number=0;

  constructor(
    private api:ApiService,
    private route:ActivatedRoute
  ){}

  ngOnInit(){
    this.orderId=Number(this.route.snapshot.paramMap.get('orderId'));
    this.loadOrder();
    this.timer=window.setInterval(()=>this.loadOrder(), 4000);
  }

  ngOnDestroy(){
    clearInterval(this.timer);
  }

  async loadOrder(){
    try {
      const orders=await this.api.getOrders();
      const order=orders.find(order=>order.id===this.orderId);
      if (!order){
        this.error="Order not found.";
        return;
      }
      this.items=await this.api.getOrderItems(this.orderId);
      this.order=order;
      this.error="";

      // لما الطلب يجهز مش محتاجين نحدّث تاني
      if (order.status==="READY" || order.status==="DELIVERED") clearInterval(this.timer);
    } catch {
      this.error="Could not update this order. Retrying…";
    }
  }

  // الخطوة بتتلوّن لو الطلب وصلها أو عدّاها
  isDone(step:string){
    return this.steps.indexOf(step)<=this.steps.indexOf(this.order!.status);
  }

  get service(){
    let subtotal=0;
    for (const item of this.items){
      subtotal+=item.quantity*item.unitPrice;
    }
    return this.order!.total-subtotal;
  }
}
