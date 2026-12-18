import { MenuItem } from './menu-item.model';

export interface CartItem {
  id: number;
  quantity: number;
  addedBy: string;
  note?: string;
  menuItem: MenuItem;
}
