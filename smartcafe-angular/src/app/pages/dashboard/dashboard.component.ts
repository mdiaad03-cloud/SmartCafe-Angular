import { Component, OnDestroy, OnInit } from '@angular/core';
import { Order, OrderItem, Table } from '../../drink';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit, OnDestroy {
  orders:Order[]=[];
  tables:Table[]=[];
  orderItems:Record<number, OrderItem[]>={};
  filters=['ALL', 'PENDING', 'PREPARING', 'READY', 'DELIVERED'];
  filter:string="ALL";
  error:string="";
  loading:boolean=true;
  busy:boolean=false;
  private timer:number=0;

  constructor(private api:ApiService){}

  ngOnInit(){
    this.loadDashboard();
    this.timer=window.setInterval(()=>this.loadDashboard(), 5000);
  }

  ngOnDestroy(){
    clearInterval(this.timer);
  }

  async loadDashboard(){
    try {
      const orders=await this.api.getOrders();
      const tables=await this.api.getTables();
      this.tables=tables.sort((a, b)=>a.number-b.number);

      // الطلبات الشغالة الأول، والأقدم فوق
      orders.sort((a, b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
      const active=orders.filter(order=>this.inProgress(order));
      const done=orders.filter(order=>!this.inProgress(order));
      this.orders=[...active, ...done];
      this.error="";
    } catch {
      this.error="Could not load the dashboard. Retrying…";
    }
    this.loading=false;
  }

  inProgress(order:Order){
    return order.status==="PENDING" || order.status==="PREPARING";
  }

  count(status:string){
    return this.orders.filter(order=>order.status===status).length;
  }

  get visibleOrders(){
    if (this.filter==="ALL") return this.orders;
    return this.orders.filter(order=>order.status===this.filter);
  }

  tableBusy(table:Table){
    return this.orders.some(order=>order.tableSession.cafeTable.id===table.id && this.inProgress(order));
  }

  async showItems(order:Order){
    if (this.orderItems[order.id]){
      delete this.orderItems[order.id];
      return;
    }
    try {
      this.orderItems[order.id]=await this.api.getOrderItems(order.id);
    } catch {
      this.error="Could not load order #"+order.id;
    }
  }

  async nextStep(order:Order){
    const status=order.status==="PENDING" ? "PREPARING" : "READY";
    await this.run(()=>this.api.changeStatus(order.id, status), "Could not update order #"+order.id);
  }

  async endSession(table:Table){
    if (!confirm("End the session for table "+table.number+"?")) return;
    await this.run(()=>this.api.endSession(table.id), "Could not end this session.");
  }

  // بتنفّذ أي أكشن، وبعدها تحدّث الداشبورد
  async run(action:()=>Promise<unknown>, errorMessage:string){
    if (this.busy) return;
    this.busy=true;
    this.error="";
    try {
      await action();
      await this.loadDashboard();
    } catch {
      this.error=errorMessage;
    }
    this.busy=false;
  }
}
