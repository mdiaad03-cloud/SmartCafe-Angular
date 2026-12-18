import { Injectable } from '@angular/core';
import { read, save } from './storage';
import { CartRow, Drink, Session } from '../drink';

interface CartItem {
  drink:Drink;
  quantity:number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  session=read<Session|null>('smartcafe_session', null);
  rows:CartRow[]=[];
  items:CartItem[]=[];
  readonly limit:number=10;
  showScanner:boolean=false;
  showCart:boolean=false;
  searchText:string="";
  category:string="All";

  setSession(session:Session|null){
    this.session=session;
    this.rows=[];
    this.clear();
    save('smartcafe_session', session);
  }

  get people(){
    const names:string[]=[];
    for (const row of this.rows){
      const name=row.addedBy || "Guest";
      if (!names.includes(name)) names.push(name);
    }
    return names;
  }

  itemsFor(name:string){
    return this.rows.filter(row=>(row.addedBy || "Guest")===name);
  }

  totalFor(name:string){
    let total=0;
    for (const item of this.itemsFor(name)){
      total+=item.quantity*item.menuItem.price;
    }
    return total;
  }

  // بنقارن الأصناف قبل إرسال الطلب وبعد تحديث السلة.
  get itemIds(){
    return this.rows.map(item=>item.id).sort().join(",");
  }

  get total(){
    return this.subtotal+this.service;
  }

  get subtotal(){
    let total=0;
    if (this.session){
      for (const row of this.rows) total+=row.quantity*row.menuItem.price;
    } else {
      for (const item of this.items) total+=item.quantity*item.drink.price;
    }
    return total;
  }

  get service(){
    return Math.round(this.subtotal*0.12);
  }

  get count(){
    const items=this.session ? this.rows : this.items;
    let count=0;
    for (const item of items) count+=item.quantity;
    return count;
  }

  get isFull(){
    return !this.session && this.count>=this.limit;
  }

  add(drink:Drink){
    if (!drink.available || this.isFull) return;

    const item=this.items.find(cartItem=>cartItem.drink.id===drink.id);
    if (item){
      item.quantity++;
    } else {
      this.items.push({drink, quantity:1});
    }
  }

  remove(drinkId:number){
    const item=this.items.find(cartItem=>cartItem.drink.id===drinkId);
    if (!item) return;

    if (item.quantity>1){
      item.quantity--;
    } else {
      this.items=this.items.filter(cartItem=>cartItem.drink.id!==drinkId);
    }
  }

  clear(){
    this.items=[];
  }
}
