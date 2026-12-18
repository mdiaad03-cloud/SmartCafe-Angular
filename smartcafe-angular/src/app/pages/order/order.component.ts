import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Order, OrderItem } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html'
})
export class OrderComponent implements OnInit, OnDestroy {
  order?:Order;
  items:OrderItem[]=[];
  steps=['PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  paymentMethod:string="CASH";
  paying:boolean=false;
  error:string="";
  paymentError:string="";
  private timer:number=0;
  private orderId:number=0;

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

  get subtotal(){
    let total=0;
    for (const item of this.items){
      total+=item.quantity*item.unitPrice;
    }
    return total;
  }

  isDone(step:string, status:string){
    return this.steps.indexOf(step)<=this.steps.indexOf(status);
  }

  async loadOrder(){
    try {
      const orders=await this.api.getOrders();
      const order=orders.find(order=>order.id===this.orderId);
      if (!order){
        this.error='Order not found.';
        return;
      }
      this.items=await this.api.getOrderItems(this.orderId);
      this.order=order;
      this.error="";
      if (order.status==='READY' || order.status==='DELIVERED') clearInterval(this.timer);
    } catch {
      this.error='Could not update this order. Retrying…';
    }
  }

  async pay(){
    if (!this.order || this.paying || this.order.paymentStatus==='PAID') return;
    this.paying=true;
    this.paymentError="";
    try {
      this.order=await this.api.pay(this.order.id, this.paymentMethod);
    } catch {
      this.paymentError='Payment not confirmed. Check the order status.';
    } finally {
      this.paying=false;
    }
  }
}
