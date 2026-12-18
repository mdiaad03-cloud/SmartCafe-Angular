import { Category } from './category.model';

export interface MenuItem {
  id: number;
  name: string;
  price: number;
  available: boolean;
  category: Category;
  image?: string;
  badge?: string;
}
