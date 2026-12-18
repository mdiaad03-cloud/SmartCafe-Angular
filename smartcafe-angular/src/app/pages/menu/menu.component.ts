import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { CartRow, Category, Drink, MenuItem } from '../../drink';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';
import { sample } from './sample';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html'
})
export class MenuComponent implements OnInit, OnDestroy {
  drinks:Drink[]=[];
  categories:string[]=[];
  customerName=localStorage.getItem('smartcafe_name') || '';
  selectedDrink?:Drink;
  loading:boolean=true;
  busy:boolean=false;
  preview:boolean=false;
  error:string="";
  offline:boolean=false;
  lastOrder=localStorage.getItem('smartcafe_order');
  private timer:number=0;
  // لو المستخدم غيّر الترابيزة، بنتجاهل الرد القديم.
  private menuRequest:number=0;
  private routeChange?:Subscription;
  private updating:boolean=false;
  private cartRequest:number=0;

  constructor(
    public cart:CartService,
    private api:ApiService,
    private route:ActivatedRoute,
    private router:Router
  ){}

  ngOnInit(){
    this.routeChange=this.route.paramMap.subscribe(()=>this.loadMenu());
    this.timer=window.setInterval(()=>this.refreshCart(), 3000);
  }

  ngOnDestroy(){
    this.menuRequest++;
    this.cartRequest++;
    clearInterval(this.timer);
    this.routeChange?.unsubscribe();
    this.cart.showCart=false;
  }

  async loadMenu(){
    const token=this.route.snapshot.paramMap.get('qrToken');
    const request=++this.menuRequest;
    this.cartRequest++;
    this.loading=true;
    this.offline=false;
    this.preview=false;
    this.error="";
    this.selectedDrink=undefined;
    this.drinks=[];

    if (token && token!==this.cart.session?.qrToken){
      this.cart.setSession(null);
    }

    try {
      const [items, categories]=await Promise.all([
        this.api.getDrinks(),
        this.api.getCategories()
      ]);

      if (request!==this.menuRequest) return;
      this.setMenu(items, categories);
      if (!this.cart.session) this.cart.clear();

      if (token){
        await this.joinTable(token, request);
        if (request!==this.menuRequest) return;
      }

      if (this.cart.session) await this.loadCart();
    } catch {
      if (request!==this.menuRequest) return;

      if (!token && !this.cart.session && !this.drinks.length){
        this.preview=true;
        this.drinks=sample;
        this.categories=["All", "Coffee", "Tea", "Refreshers"];
      } else {
        this.offline=true;
        if (!this.error) this.error="Could not connect to this table. Check the QR code or retry.";
      }
    } finally {
      if (request===this.menuRequest){
        this.loading=false;
        if (!this.categories.includes(this.cart.category)) this.cart.category="All";
      }
    }
  }

  setMenu(items:MenuItem[], categories:Category[]){
    this.categories=["All"];

    for (const category of categories){
      this.addCategory(category.name);
    }

    for (const item of items){
      const category=item.category?.name || "Other";
      this.addCategory(category);
      this.drinks.push({...item, category});
    }
  }

  addCategory(name:string){
    if (!this.categories.includes(name)){
      this.categories.push(name);
    }
  }

  async joinTable(token:string, request:number){
    const table=await this.api.getTable(token);
    if (request!==this.menuRequest) return;

    const session=await this.api.startSession(table.id);
    if (request!==this.menuRequest) return;

    this.cart.setSession({
      sessionId:session.id,
      tableId:table.id,
      tableNumber:table.number || table.id,
      qrToken:token
    });
  }

  get filteredDrinks(){
    const searchText=this.cart.searchText.trim().toLowerCase();
    const category=this.cart.category;

    return this.drinks.filter(drink=>{
      if (category!=="All" && drink.category!==category) return false;
      const text=drink.name+" "+drink.category;
      return text.toLowerCase().includes(searchText);
    });
  }

  clearSearch(){
    this.cart.searchText="";
    this.cart.category="All";
  }

  get cartTitle(){
    if (this.cart.session) return "Table "+this.cart.session.tableNumber;
    if (this.preview) return "Preview";
    return "Table";
  }

  get orderButton(){
    if (this.preview) return "Preview only";
    if (this.busy) return "Updating…";
    return "Send order to bar";
  }

  async loadCart(){
    const session=this.cart.session;
    if (!session) return;
    const id=++this.cartRequest;
    let active;
    try {
      active=await this.api.getSession(session.tableId);
    } catch (err){
      if (!(err instanceof HttpErrorResponse) || err.status!==404) throw err;
    }
    if (session!==this.cart.session || id!==this.cartRequest) return;
    if (active?.id!==session.sessionId || active.status!=='ACTIVE'){
      this.cart.setSession(null);
      this.selectedDrink=undefined;
      this.cart.showCart=false;
      this.error='This table session has ended. Choose your table again.';
      throw new Error();
    }
    const rows=await this.api.getCart(session.sessionId);
    if (session===this.cart.session && id===this.cartRequest) this.cart.rows=rows;
  }

  async refreshCart(){
    if (this.loading || this.busy || this.updating) return;
    if (document.hidden || !this.cart.session || !this.drinks.length) return;
    this.updating=true;
    const request=this.menuRequest;
    try {
      await this.loadCart();
      if (request===this.menuRequest && this.offline){
        this.offline=false;
        this.error="";
      }
    } catch {
      if (request===this.menuRequest) this.offline=true;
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
    if (!this.customerName.trim()){
      this.selectedDrink=drink;
      return;
    }
    const sessionId=this.cart.session.sessionId;
    this.changeCart(()=>this.api.addToCart(sessionId, drink.id, this.customerName.trim()));
  }

  cancelName(){
    this.selectedDrink=undefined;
    this.customerName="";
  }

  changeName(){
    this.customerName="";
    localStorage.removeItem('smartcafe_name');
  }

  saveName(){
    if (!this.customerName.trim() || !this.selectedDrink) return;
    this.customerName=this.customerName.trim();
    localStorage.setItem('smartcafe_name', this.customerName);
    this.addToCart(this.selectedDrink);
    this.selectedDrink=undefined;
  }

  removeFromCart(row:CartRow){
    this.changeCart(()=>this.api.removeItem(row.id));
  }

  async changeCart(action:()=>Promise<unknown>){
    if (this.busy || this.offline) return;
    this.cartRequest++;
    this.busy=true;
    this.error="";
    try {
      await action();
      await this.loadCart();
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
    this.error="";
    try {
      const oldItemIds=this.cart.itemIds;
      await this.loadCart();
      if (session!==this.cart.session || oldItemIds!==this.cart.itemIds){
        this.error='The table cart changed. Review it before sending.';
        return;
      }
      const order=await this.api.sendOrder(session.tableId);
      if (this.cart.session!==session) return;
      this.cart.rows=[];
      localStorage.setItem('smartcafe_order', String(order.id));
      await this.router.navigate(['/order', order.id]);
    } catch {
      this.error='Order not confirmed. Check the table cart or ask the barista before trying again.';
    } finally {
      this.busy=false;
    }
  }

  leaveTable(){
    this.cart.setSession(null);
    this.cart.showCart=false;
    this.offline=false;
    this.error="";
    if (this.router.url==='/') this.loadMenu();
    else this.router.navigateByUrl('/');
  }
}
