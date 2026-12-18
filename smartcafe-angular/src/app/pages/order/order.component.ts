import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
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
  private routeChange?:Subscription;
  private requestId:number=0;

  constructor(
    private api:ApiService,
    private route:ActivatedRoute
  ){}

  ngOnInit(){
    this.routeChange=this.route.paramMap.subscribe(params=>{
      this.order=undefined;
      this.items=[];
      this.paymentError="";
      this.loadOrder(Number(params.get('orderId')));
    });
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

  refreshOrder(orderId:number){
    this.timer=window.setTimeout(()=>this.loadOrder(orderId), 4000);
  }

  async loadOrder(orderId:number){
    clearTimeout(this.timer);
    const requestId=++this.requestId;
    this.error="";
    try {
      const orders=await this.api.getOrders();
      if (requestId!==this.requestId) return;
      const order=orders.find(order=>order.id===orderId);
      if (!order){
        this.error='Order not found.';
        return;
      }
      const items=await this.api.getOrderItems(orderId);
      if (requestId!==this.requestId) return;
      this.order=order;
      this.items=items;
      if (['READY', 'DELIVERED'].includes(order.status)) return;
    } catch {
      if (requestId!==this.requestId) return;
      this.error='Could not update this order. Retrying…';
    }
    this.refreshOrder(orderId);
  }

  async pay(){
    if (!this.order || this.paying || this.order.paymentStatus==='PAID') return;
    this.paying=true;
    this.paymentError="";
    const orderId=this.order.id;
    clearTimeout(this.timer);
    const requestId=++this.requestId;
    try {
      const paid=await this.api.pay(orderId, this.paymentMethod);
      if (this.requestId===requestId) this.order=paid;
    } catch {
      this.paymentError='Payment not confirmed. Check the order status.';
    } finally {
      this.paying=false;
      if (requestId===this.requestId) this.refreshOrder(orderId);
    }
  }

  ngOnDestroy(){
    this.requestId++;
    clearTimeout(this.timer);
    this.routeChange?.unsubscribe();
  }
}
