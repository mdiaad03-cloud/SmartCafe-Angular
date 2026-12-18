import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { CartRow, Drink } from '../../drink';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { sample } from './sample';

@Component({selector:'app-menu',templateUrl:'./menu.component.html'})
export class MenuComponent implements OnInit,OnDestroy {
  drinks:Drink[]=[];
  categories:string[]=[];
  name=localStorage.getItem('smartcafe_name') || '';
  pending?:Drink;
  loading=true;
  busy=false;
  preview=false;
  error='';
  offline=false;
  lastOrder=localStorage.getItem('smartcafe_order');
  private timer=0;
  private version=0;
  private routeChange?:Subscription;
  private updating=false;
  private syncId=0;

  constructor(public cart:CartService,private api:ApiService,private route:ActivatedRoute,private router:Router){}

  ngOnInit(){
    this.routeChange=this.route.paramMap.subscribe(()=>this.loadMenu());
    this.timer=window.setInterval(()=>this.refresh(),3000);
  }

  ngOnDestroy(){
    this.version++;
    this.syncId++;
    clearInterval(this.timer);
    this.routeChange?.unsubscribe();
    this.cart.showCart=false;
  }

  async loadMenu(){
    const token=this.route.snapshot.paramMap.get('qrToken');
    const version=++this.version;
    this.syncId++;
    this.error='';
    this.pending=undefined;
    this.loading=true;
    this.offline=false;
    this.preview=false;
    this.drinks=[];
    if (token && token!==this.cart.session?.qrToken) this.cart.setSession(null);
    try {
      const [items,categories]=await Promise.all([this.api.getDrinks(),this.api.getCategories()]);
      if (version!==this.version) return;
      this.drinks=items.map(d=>({...d,category:d.category?.name || 'Other'}));
      this.categories=['All',...new Set([...categories.map(c=>c.name),...this.drinks.map(d=>d.category)])];
      if (!this.cart.session) this.cart.clear();
      if (token){
        const table=await this.api.getTable(token);
        if (version!==this.version) return;
        const session=await this.api.startSession(table.id);
        if (version!==this.version) return;
        this.cart.setSession({sessionId:session.id,tableId:table.id,tableNumber:table.number || table.id,qrToken:token});
      }
      if (this.cart.session) await this.sync();
    } catch {
      if (version!==this.version) return;
      if (!token && !this.cart.session && !this.drinks.length){
        this.preview=true;
        this.drinks=sample;
        this.categories=['All','Coffee','Tea','Refreshers'];
      } else {
        this.offline=true;
        if (!this.error) this.error='Could not connect to this table. Check the QR code or retry.';
      }
    } finally {
      if (version===this.version){
        this.loading=false;
        if (!this.categories.includes(this.cart.category)) this.cart.category='All';
      }
    }
  }

  get filteredDrinks(){
    const text=this.cart.searchText.trim().toLowerCase();
    return this.drinks.filter(d=>(this.cart.category==='All' || d.category===this.cart.category)
      && (d.name+' '+d.category).toLowerCase().includes(text));
  }

  get people(){
    return [...new Set(this.cart.rows.map(row=>row.addedBy || 'Guest'))];
  }

  itemsFor(person:string){
    return this.cart.rows.filter(row=>(row.addedBy || 'Guest')===person);
  }

  totalFor(person:string){
    return this.itemsFor(person).reduce((sum,row)=>sum+row.quantity*row.menuItem.price,0);
  }

  async sync(){
    const session=this.cart.session;
    if (!session) return;
    const id=++this.syncId;
    let active;
    try {
      active=await this.api.getSession(session.tableId);
    } catch (err){
      if (!(err instanceof HttpErrorResponse) || err.status!==404) throw err;
    }
    if (session!==this.cart.session || id!==this.syncId) return;
    if (active?.id!==session.sessionId || active.status!=='ACTIVE'){
      this.cart.setSession(null);
      this.pending=undefined;
      this.cart.showCart=false;
      this.error='This table session has ended. Choose your table again.';
      throw new Error();
    }
    const rows=await this.api.getCart(session.sessionId);
    if (session===this.cart.session && id===this.syncId) this.cart.rows=rows;
  }

  async refresh(){
    if (this.updating || !this.drinks.length || this.loading || this.busy || !this.cart.session || document.hidden) return;
    this.updating=true;
    const version=this.version;
    try {
      await this.sync();
      if (version===this.version && this.offline){
        this.offline=false;
        this.error='';
      }
    } catch {
      if (version===this.version) this.offline=true;
    } finally {
      this.updating=false;
    }
  }

  addToCart(drink:Drink){
    if (this.preview) return this.cart.add(drink);
    if (!this.cart.session){
      this.cart.showScanner=true;
      return;
    }
    if (!this.name.trim()){
      this.pending=drink;
      return;
    }
    const id=this.cart.session.sessionId;
    this.changeCart(()=>this.api.addToCart(id,drink.id,this.name.trim()));
  }

  changeName(){
    this.name='';
    localStorage.removeItem('smartcafe_name');
  }

  saveName(){
    if (!this.name.trim() || !this.pending) return;
    this.name=this.name.trim();
    localStorage.setItem('smartcafe_name',this.name);
    this.addToCart(this.pending);
    this.pending=undefined;
  }

  remove(row:CartRow){
    this.changeCart(()=>this.api.removeItem(row.id));
  }

  async changeCart(action:()=>Promise<unknown>){
    if (this.busy || this.offline) return;
    this.syncId++;
    this.busy=true;
    this.error='';
    try {
      await action();
      await this.sync();
    } catch {
      this.error='Could not confirm the cart change. Check the latest cart before retrying.';
    } finally {
      this.busy=false;
    }
  }

  async sendOrder(){
    const session=this.cart.session;
    if (!session || this.busy || !this.cart.count || this.offline) return;
    this.busy=true;
    this.error='';
    try {
      const before=this.cart.rows.map(row=>row.id).sort().join(',');
      await this.sync();
      if (session!==this.cart.session || before!==this.cart.rows.map(row=>row.id).sort().join(',')){
        this.error='The table cart changed. Review it before sending.';
        return;
      }
      const order=await this.api.sendOrder(session.tableId);
      if (this.cart.session!==session) return;
      this.cart.rows=[];
      localStorage.setItem('smartcafe_order',String(order.id));
      await this.router.navigate(['/order',order.id]);
    } catch {
      this.error='Order not confirmed. Check the table cart or ask the barista before trying again.';
    } finally {
      this.busy=false;
    }
  }

  leave(){
    this.cart.setSession(null);
    this.cart.showCart=false;
    this.offline=false;
    this.error='';
    if (this.router.url==='/') this.loadMenu();
    else this.router.navigateByUrl('/');
  }
}
