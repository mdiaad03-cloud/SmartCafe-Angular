import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CartRow, Category, Drink, MenuItem } from '../../drink';
import { ApiService } from '../../services/api.service';
import { CartService } from '../../services/cart.service';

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
  error:string="";
  lastOrder=localStorage.getItem('smartcafe_order');
  private timer:number=0;
  private routeChange?:Subscription;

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
    clearInterval(this.timer);
    this.routeChange?.unsubscribe();
    this.cart.showCart=false;
  }

  async loadMenu(){
    const token=this.route.snapshot.paramMap.get('qrToken');
    this.loading=true;
    this.error="";
    this.selectedDrink=undefined;

    if (token && token!==this.cart.session?.qrToken){
      this.cart.setSession(null);
    }

    try {
      const [items, categories]=await Promise.all([
        this.api.getDrinks(),
        this.api.getCategories()
      ]);
      this.setMenu(items, categories);
      if (token) await this.joinTable(token);
      await this.loadCart();
    } catch {
      this.error="Could not load the menu. Check your connection and try again.";
    } finally {
      this.loading=false;
      if (!this.categories.includes(this.cart.category)) this.cart.category="All";
    }
  }

  setMenu(items:MenuItem[], categories:Category[]){
    this.drinks=[];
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

  async joinTable(token:string){
    const table=await this.api.getTable(token);
    const session=await this.api.startSession(table.id);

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
    return "Table";
  }

  async loadCart(){
    const session=this.cart.session;
    if (!session) return;

    let active=null;
    try {
      active=await this.api.getSession(session.tableId);
    } catch (err:any){
      if (err.status!==404) throw err;
    }

    if (!active || active.id!==session.sessionId || active.status!=='ACTIVE'){
      this.cart.setSession(null);
      this.cart.showCart=false;
      this.selectedDrink=undefined;
      this.error='This table session has ended. Choose your table again.';
      return;
    }

    this.cart.rows=await this.api.getCart(session.sessionId);
  }

  async refreshCart(){
    if (this.loading || this.busy || !this.cart.session || document.hidden) return;
    try {
      await this.loadCart();
    } catch {
      // التحديث التلقائي صامت، والمحاولة الجاية بعد 3 ثواني.
    }
  }

  addToCart(drink:Drink){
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
    if (this.busy) return;
    this.busy=true;
    this.error="";
    try {
      await action();
      await this.loadCart();
    } catch {
      this.error='Could not update the cart. Please try again.';
    } finally {
      this.busy=false;
    }
  }

  async sendOrder(){
    const session=this.cart.session;
    if (!session || this.busy || !this.cart.count) return;
    this.busy=true;
    this.error="";
    try {
      const order=await this.api.sendOrder(session.tableId);
      this.cart.rows=[];
      localStorage.setItem('smartcafe_order', String(order.id));
      await this.router.navigate(['/order', order.id]);
    } catch {
      this.error='Could not send the order. Please try again.';
    } finally {
      this.busy=false;
    }
  }

  leaveTable(){
    this.cart.setSession(null);
    this.cart.showCart=false;
    this.error="";
    if (this.router.url==='/') this.loadMenu();
    else this.router.navigateByUrl('/');
  }
}
