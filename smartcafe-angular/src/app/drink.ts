export interface Drink {
  id:number;
  name:string;
  category:string;
  price:number;
  available:boolean;
  image?:string;
  badge?:string;
}

export interface Category {
  id:number;
  name:string;
}

// السيرفر بيرجع التصنيف كـ object، وفي المنيو بنعرض اسمه بس.
export interface MenuItem {
  id:number;
  name:string;
  category:Category;
  price:number;
  available:boolean;
  image?:string;
  badge?:string;
}

export interface Table {
  id:number;
  number:number;
  seats:number;
  status:string;
  qrToken:string;
}

export interface Session {
  tableId:number;
  tableNumber:number;
  sessionId:number;
  qrToken:string;
}

export interface CartRow {
  id:number;
  menuItem:MenuItem;
  quantity:number;
  addedBy:string;
  note?:string;
}

export interface Order {
  id:number;
  createdAt:string;
  status:string;
  total:number;
  paymentStatus:string;
  paymentMethod:string;
  tableSession:{cafeTable:Table};
}

export interface OrderItem {
  menuItem:MenuItem;
  quantity:number;
  unitPrice:number;
}
