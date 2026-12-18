import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MenuComponent } from './pages/menu/menu.component';
import { OrderComponent } from './pages/order/order.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { QrComponent } from './pages/qr/qr.component';
import { NotFoundComponent } from './pages/not-found.component';
import { AuthService } from './services/auth.service';

const routes:Routes=[
  {path:'', component:MenuComponent},
  {path:'table/:qrToken', component:MenuComponent},
  {path:'order/:orderId', component:OrderComponent},
  {path:'admin/login', component:LoginComponent},
  {path:'admin', redirectTo:'dashboard', pathMatch:'full'},
  {path:'dashboard/qr', component:QrComponent, canActivate:[AuthService]},
  {path:'dashboard', component:DashboardComponent, canActivate:[AuthService]},
  {path:'**', component:NotFoundComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {scrollPositionRestoration:'enabled'})],
  exports: [RouterModule]
})
export class AppRoutingModule {}
