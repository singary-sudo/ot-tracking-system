import { Routes } from '@angular/router';
import { authGuard, managerGuard } from './core/guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'app/home',
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadComponent: () => import('./pages/dashboard.page').then((m) => m.DashboardPage),
        data: { title: '總覽', subtitle: '結餘、最近紀錄與快速操作' },
      },
      {
        path: 'records',
        loadComponent: () => import('./pages/records.page').then((m) => m.RecordsPage),
        data: { title: '查詢紀錄', subtitle: '篩選 OT／補假紀錄及列印報表' },
      },
      {
        path: 'entry',
        loadComponent: () => import('./pages/entry.page').then((m) => m.EntryPage),
        data: { title: '新增紀錄', subtitle: '記錄超時工作（＋）或補假使用（－）' },
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/reports.page').then((m) => m.ReportsPage),
        data: { title: '報表', subtitle: '月報表、年報表、結餘總表及申請表' },
      },
      {
        path: 'opening-balance',
        loadComponent: () =>
          import('./pages/opening-balance.page').then((m) => m.OpeningBalancePage),
        data: { title: '期初結餘', subtitle: '需管理密碼；所有變更均寫入稽核日誌' },
      },
      {
        path: 'users',
        canActivate: [managerGuard],
        loadComponent: () => import('./pages/users.page').then((m) => m.UsersPage),
        data: { title: '使用者管理', subtitle: '新增、編輯、停用帳戶及重設密碼' },
      },
      {
        path: 'audit',
        canActivate: [managerGuard],
        loadComponent: () => import('./pages/audit.page').then((m) => m.AuditPage),
        data: { title: '稽核紀錄', subtitle: '唯讀操作紀錄，可篩選及匯出 CSV' },
      },
      {
        path: 'settings',
        canActivate: [managerGuard],
        loadComponent: () => import('./pages/settings.page').then((m) => m.SettingsPage),
        data: { title: '系統設定', subtitle: '部門資料、報表標題及管理密碼' },
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./pages/change-password.page').then((m) => m.ChangePasswordPage),
        data: { title: '更改密碼', subtitle: '更新你的登入密碼' },
      },
    ],
  },
  {
    path: 'print/monthly',
    canActivate: [authGuard],
    loadComponent: () => import('./print/monthly.print').then((m) => m.MonthlyPrintPage),
  },
  {
    path: 'print/yearly',
    canActivate: [authGuard],
    loadComponent: () => import('./print/yearly.print').then((m) => m.YearlyPrintPage),
  },
  {
    path: 'print/balance',
    canActivate: [authGuard],
    loadComponent: () => import('./print/balance.print').then((m) => m.BalancePrintPage),
  },
  {
    path: 'print/ot-application',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./print/ot-application.print').then((m) => m.OtApplicationPrintPage),
  },
  {
    path: 'print/toil',
    canActivate: [authGuard],
    loadComponent: () => import('./print/toil.print').then((m) => m.ToilPrintPage),
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found.page').then((m) => m.NotFoundPage),
  },
];
