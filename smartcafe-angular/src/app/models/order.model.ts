import { CafeTable } from './cafe-table.model';

export interface Order {
  id: number;
  createdAt: string;
  status: string;
  total: number;
  tableSession: { cafeTable: CafeTable };
}
