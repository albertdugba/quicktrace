import { Routes } from '@angular/router';
import { Analytics } from './pages/analytics';
import { Board } from './pages/board';
import { Dashboard } from './pages/dashboard';
import { Orders } from './pages/orders';

export const routes: Routes = [
  { path: '', component: Dashboard },
  { path: 'orders', component: Orders },
  { path: 'board', component: Board },
  { path: 'analytics', component: Analytics },
];
