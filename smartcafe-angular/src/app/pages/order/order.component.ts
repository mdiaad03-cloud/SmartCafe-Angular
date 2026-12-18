import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { Order, OrderItem } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({selector:'app-order',templateUrl:'./order.component.html'})
export class OrderComponent implements OnInit,OnDestroy {
  order?:Order;
  items:OrderItem[]=[];
  steps=['PENDING','PREPARING','READY','DELIVERED'];
  method='CASH';
  paying=false;
  error='';
  paymentError='';
  private timer=0;
  private routeChange?:Subscription;
  private version=0;

  constructor(private api:ApiService,private route:ActivatedRoute){}

  ngOnInit(){
    this.routeChange=this.route.paramMap.subscribe(params=>{
      this.order=undefined;
      this.items=[];
      this.paymentError='';
      this.loadOrder(Number(params.get('orderId')));
    });
  }

  get subtotal(){
    return this.items.reduce((sum,item)=>sum+item.quantity*item.unitPrice,0);
  }

  async loadOrder(id:number){
    clearTimeout(this.timer);
    const version=++this.version;
    this.error='';
    try {
      const orders=await this.api.getOrders();
      if (version!==this.version) return;
      const order=orders.find(o=>o.id===id);
      if (!order){
        this.error='Order not found.';
        return;
      }
      const items=await this.api.getOrderItems(id);
      if (version!==this.version) return;
      this.order=order;
      this.items=items;
      if (['READY','DELIVERED'].includes(order.status)) return;
    } catch {
      if (version!==this.version) return;
      this.error='Could not update this order. Retrying…';
    }
    this.timer=window.setTimeout(()=>this.loadOrder(id),4000);
  }

  async pay(){
    if (!this.order || this.paying || this.order.paymentStatus==='PAID') return;
    this.paying=true;
    this.paymentError='';
    const id=this.order.id;
    clearTimeout(this.timer);
    const version=++this.version;
    try {
      const paid=await this.api.pay(id,this.method);
      if (this.version===version) this.order=paid;
    } catch {
      this.paymentError='Payment not confirmed. Check the order status.';
    } finally {
      this.paying=false;
      if (version===this.version) this.timer=window.setTimeout(()=>this.loadOrder(id),4000);
    }
  }

  ngOnDestroy(){
    this.version++;
    clearTimeout(this.timer);
    this.routeChange?.unsubscribe();
  }
}
