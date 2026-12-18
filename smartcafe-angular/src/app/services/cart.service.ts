import { Injectable } from '@angular/core';
import { CartRow, Session } from '../drink';

@Injectable({ providedIn: 'root' })
export class CartService {
  session:Session|null=JSON.parse(localStorage.getItem('smartcafe_session') || 'null');
  rows:CartRow[]=[];
  showScanner:boolean=false;
  showCart:boolean=false;
  searchText:string="";
  category:string="All";

  setSession(session:Session|null){
    this.session=session;
    this.rows=[];
    localStorage.setItem('smartcafe_session', JSON.stringify(session));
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

  get subtotal(){
    let total=0;
    for (const row of this.rows){
      total+=row.quantity*row.menuItem.price;
    }
    return total;
  }

  get service(){
    return Math.round(this.subtotal*0.12);
  }

  get total(){
    return this.subtotal+this.service;
  }

  get count(){
    let count=0;
    for (const row of this.rows){
      count+=row.quantity;
    }
    return count;
  }
}
