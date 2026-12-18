import { Injectable } from '@angular/core';
import { read, save } from './storage';
import { CartRow, Drink, Session } from '../drink';

interface CartItem {
  drink: Drink;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  session=read<Session|null>('smartcafe_session',null);
  rows:CartRow[]=[];
  items:CartItem[]=[];
  readonly limit=10;
  showScanner=false;
  showCart=false;
  searchText='';
  category='All';

  setSession(session:Session|null){
    this.session=session;
    this.rows=[];
    this.clear();
    save('smartcafe_session',session);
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
    return !this.session && this.count >= this.limit;
  }

  add(drink:Drink){
    if (!drink.available || this.isFull) return;

    const item=this.items.find(i=>i.drink.id===drink.id);
    if (item) {
      item.quantity++;
    } else {
      this.items.push({drink,quantity:1});
    }
  }

  remove(drinkId:number){
    const item=this.items.find(i=>i.drink.id===drinkId);
    if (!item) return;

    if (item.quantity > 1) {
      item.quantity--;
    } else {
      this.items=this.items.filter(i=>i.drink.id!==drinkId);
    }
  }

  clear(){
    this.items=[];
  }
}
