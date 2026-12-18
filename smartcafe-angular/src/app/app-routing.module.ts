import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MenuComponent } from './components/menu/menu.component';
import { OrderComponent } from './components/order/order.component';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { QrComponent } from './components/qr/qr.component';

const routes: Routes = [
  { path: '', component: MenuComponent },
  { path: 'table/:qrToken', component: MenuComponent },
  { path: 'order/:orderId', component: OrderComponent },
  { path: 'admin/login', component: LoginComponent },
  { path: 'admin', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard/qr', component: QrComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
