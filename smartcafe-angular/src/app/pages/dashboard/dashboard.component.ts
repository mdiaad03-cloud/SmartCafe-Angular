import { Component, OnDestroy, OnInit } from '@angular/core';
import { Order, OrderItem, Table } from '../../drink';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit, OnDestroy {
  orders:Order[]=[];
  tables:Table[]=[];
  orderItems:Record<number, OrderItem[]>={};
  stats=['PENDING', 'PREPARING', 'READY'];
  filter:string="ALL";
  filters=['ALL', 'PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  error:string="";
  loading:boolean=true;
  busy:boolean=false;
  private timer:number=0;

  constructor(
    private api:ApiService,
    private cart:CartService
  ){}

  ngOnInit(){
    this.loadDashboard();
    this.timer=window.setInterval(()=>this.loadDashboard(), 5000);
  }

  ngOnDestroy(){
    clearInterval(this.timer);
  }

  async loadDashboard(){
    try {
      const [orders, tables]=await Promise.all([
        this.api.getOrders(),
        this.api.getTables()
      ]);
      this.tables=tables.sort((a, b)=>a.number-b.number);
      this.orders=orders.sort(this.sortOrders);
      this.error="";
    } catch {
      this.error='Could not load the dashboard. Retrying…';
    } finally {
      this.loading=false;
    }
  }

  sortOrders(a:Order, b:Order){
    const aDone=a.status==='READY' || a.status==='DELIVERED';
    const bDone=b.status==='READY' || b.status==='DELIVERED';

    if (aDone && !bDone) return 1;
    if (bDone && !aDone) return -1;
    return Date.parse(a.createdAt)-Date.parse(b.createdAt);
  }

  count(status:string){
    return this.orders.filter(order=>order.status===status).length;
  }

  get visibleOrders(){
    if (this.filter==='ALL') return this.orders;
    return this.orders.filter(order=>order.status===this.filter);
  }

  inProgress(order:Order){
    return order.status==='PENDING' || order.status==='PREPARING';
  }

  tableBusy(table:Table){
    for (const order of this.orders){
      if (order.tableSession.cafeTable.id!==table.id) continue;
      if (this.inProgress(order)) return true;
    }
    return false;
  }

  async showItems(orderId:number){
    if (this.orderItems[orderId]){
      delete this.orderItems[orderId];
      return;
    }
    this.error="";
    try {
      this.orderItems[orderId]=await this.api.getOrderItems(orderId);
    } catch {
      this.error='Could not load order #'+orderId;
    }
  }

  async changeStatus(order:Order){
    if (this.busy) return;
    this.busy=true;
    this.error="";
    try {
      const status=order.status==='PENDING' ? 'PREPARING' : 'READY';
      await this.api.changeStatus(order.id, status);
      await this.loadDashboard();
    } catch {
      this.error='Could not update order #'+order.id;
    } finally {
      this.busy=false;
    }
  }

  async endSession(table:Table){
    if (this.busy || this.tableBusy(table)) return;
    if (!confirm('End the session for table '+table.number+'?')) return;
    this.error="";
    this.busy=true;
    try {
      await this.api.endSession(table.id);
      if (this.cart.session?.tableId===table.id) this.cart.setSession(null);
      await this.loadDashboard();
    } catch {
      this.error='Could not end this session.';
    } finally {
      this.busy=false;
    }
  }
}
