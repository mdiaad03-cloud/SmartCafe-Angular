import { MenuItem } from './menu-item.model';

export interface OrderItem {
  quantity: number;
  unitPrice: number;
  menuItem: MenuItem;
}
