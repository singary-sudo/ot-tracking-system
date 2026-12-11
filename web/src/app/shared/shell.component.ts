import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import {
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonRouterOutlet,
  IonSplitPane,
  MenuController,
} from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';
import { initials, roleLabel } from '../core/format';
import { environment } from '../../environments/environment';

interface MenuItem {
  label: string;
  hint: string;
  icon: string;
  route: string;
  managerOnly?: boolean;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    IonMenu,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonIcon,
    IonSplitPane,
    IonRouterOutlet,
  ],
  template: `
    <ion-split-pane contentId="main-content" when="lg">
      <ion-menu contentId="main-content" type="overlay" class="app-menu">
        <ion-content>
          <div class="brand">
            <div class="brand-mark">
              <span class="clock">◷</span>
              <span class="check">✓</span>
            </div>
            <div>
              <div class="brand-name">OT 補假管理</div>
              <div class="brand-sub">Overtime Tracking System</div>
            </div>
          </div>

          <div class="org" *ngIf="auth.settings() as settings">
            <div class="org-name">{{ settings.orgName }}</div>
            <div class="org-sub">{{ settings.orgSection || 'OT Tracking' }}</div>
          </div>

          <div class="menu-section-label">主要功能</div>
          <ion-list lines="none" class="menu-list">
            <ion-item
              *ngFor="let item of primaryItems"
              [routerLink]="item.route"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: false }"
              (click)="closeMenu()"
              detail="false"
              button
            >
              <ion-icon slot="start" [name]="item.icon"></ion-icon>
              <ion-label>
                <div class="label-main">{{ item.label }}</div>
                <div class="label-hint">{{ item.hint }}</div>
              </ion-label>
            </ion-item>
          </ion-list>

          <ng-container *ngIf="auth.isManager()">
            <div class="menu-section-label">管理</div>
            <ion-list lines="none" class="menu-list">
              <ion-item
                *ngFor="let item of adminItems"
                [routerLink]="item.route"
                routerLinkActive="active"
                (click)="closeMenu()"
                detail="false"
                button
              >
                <ion-icon slot="start" [name]="item.icon"></ion-icon>
                <ion-label>
                  <div class="label-main">{{ item.label }}</div>
                  <div class="label-hint">{{ item.hint }}</div>
                </ion-label>
              </ion-item>
            </ion-list>
          </ng-container>

          <div class="menu-footer">
            <div class="user-card" *ngIf="auth.user() as user">
              <div class="avatar">{{ initials(user.fullName) }}</div>
              <div class="who">
                <div class="name">{{ user.fullName }}</div>
                <div class="role">{{ roleLabel(user.role) }}</div>
              </div>
            </div>
            <button class="logout" type="button" (click)="logout()">
              <ion-icon name="log-out-outline"></ion-icon>
              登出 Log out
            </button>
            <div class="version">v{{ auth.settings()?.appVersion || '2.0.0' }} · {{ demo ? 'DEMO' : 'PWA' }}</div>
          </div>
        </ion-content>
      </ion-menu>

      <ion-router-outlet id="main-content"></ion-router-outlet>
    </ion-split-pane>

    <nav class="bottom-nav no-print" aria-label="主要導覽">
      <a
        *ngFor="let tab of bottomItems"
        [routerLink]="tab.route"
        routerLinkActive="active"
        class="tab"
      >
        <ion-icon [name]="tab.icon"></ion-icon>
        <span>{{ tab.label }}</span>
      </a>
      <button type="button" class="tab" (click)="openMore()">
        <ion-icon name="ellipsis-horizontal-outline"></ion-icon>
        <span>更多</span>
      </button>
    </nav>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      ion-split-pane {
        --side-width: 302px;
        --side-min-width: 302px;
        --side-max-width: 302px;
      }

      .app-menu {
        --width: 292px;
        --background: #fff;
      }

      .app-menu ion-content {
        --background: #fff;
        display: flex;
        flex-direction: column;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 22px 20px 18px;
      }

      .brand-mark {
        position: relative;
        width: 42px;
        height: 42px;
        border-radius: 13px;
        background: linear-gradient(145deg, #1f3864, #2e75b6);
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 21px;
        box-shadow: 0 6px 16px rgba(31, 56, 100, 0.28);
      }

      .brand-mark .check {
        position: absolute;
        right: 5px;
        bottom: 4px;
        width: 15px;
        height: 15px;
        border-radius: 50%;
        background: #12a06a;
        border: 2px solid #fff;
        font-size: 9px;
        display: grid;
        place-items: center;
      }

      .brand-name {
        font-weight: 750;
        font-size: 15.5px;
        color: #16324f;
        letter-spacing: -0.01em;
      }

      .brand-sub {
        font-size: 10.5px;
        color: #8794a8;
        letter-spacing: 0.02em;
        margin-top: 2px;
      }

      .org {
        margin: 0 16px 6px;
        padding: 10px 12px;
        border-radius: 11px;
        background: #f4f7fb;
        border: 1px solid #e3eaf3;
      }

      .org-name {
        font-size: 12px;
        font-weight: 650;
        color: #1f3864;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .org-sub {
        font-size: 10.5px;
        color: #8794a8;
        margin-top: 1px;
      }

      .menu-section-label {
        padding: 16px 22px 6px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #9aa7ba;
      }

      .menu-list {
        padding: 0 10px;
        background: transparent;
      }

      .menu-list ion-item {
        --background: transparent;
        --padding-start: 12px;
        --inner-padding-end: 10px;
        --min-height: 54px;
        border-radius: 11px;
        margin-bottom: 2px;
        font-size: 13.5px;
      }

      .menu-list ion-item ion-icon {
        color: #6b7d96;
        font-size: 19px;
        margin-right: 12px;
      }

      .menu-list ion-item.active {
        --background: #eef4fc;
      }

      .menu-list ion-item.active ion-icon,
      .menu-list ion-item.active .label-main {
        color: #1f3864;
      }

      .label-main {
        font-weight: 650;
        color: #26364e;
      }

      .label-hint {
        font-size: 10.5px;
        color: #93a0b2;
        margin-top: 1px;
      }

      .menu-footer {
        margin-top: auto;
        padding: 18px 18px 20px;
        border-top: 1px solid #edf1f6;
      }

      .user-card {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        border-radius: 12px;
        background: #f7f9fc;
        border: 1px solid #e6edf5;
      }

      .avatar {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: #1f3864;
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .who .name {
        font-size: 12.5px;
        font-weight: 650;
        color: #16324f;
      }

      .who .role {
        font-size: 10.5px;
        color: #8794a8;
        margin-top: 1px;
      }

      .logout {
        width: 100%;
        margin-top: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 38px;
        border-radius: 10px;
        border: 1px solid #e3eaf3;
        background: #fff;
        color: #5c6b82;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }

      .logout:hover {
        color: #c2413b;
        border-color: #f2cfcc;
        background: #fdf5f4;
      }

      .version {
        text-align: center;
        font-size: 10px;
        color: #a9b5c6;
        margin-top: 12px;
        letter-spacing: 0.04em;
      }

      .bottom-nav {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 50;
        display: none;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(14px);
        border-top: 1px solid #e3eaf3;
        padding: 6px max(8px, env(safe-area-inset-left)) calc(6px + env(safe-area-inset-bottom));
      }

      .bottom-nav .tab {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 6px 2px;
        border: 0;
        background: transparent;
        color: #8794a8;
        font-size: 10.5px;
        font-weight: 600;
        text-decoration: none;
        font-family: inherit;
        cursor: pointer;
      }

      .bottom-nav .tab ion-icon {
        font-size: 21px;
      }

      .bottom-nav .tab.active {
        color: #1f3864;
      }

      @media (max-width: 991px) {
        .bottom-nav {
          display: flex;
        }
      }
    `,
  ],
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly menu = inject(MenuController);

  readonly initials = initials;
  readonly roleLabel = roleLabel;
  readonly demo = environment.demo;

  readonly primaryItems: MenuItem[] = [
    { label: '總覽', hint: '結餘及最近紀錄', icon: 'home-outline', route: '/app/home' },
    { label: '新增紀錄', hint: 'OT（＋）／補假（－）', icon: 'add-outline', route: '/app/entry' },
    { label: '查詢紀錄', hint: '篩選、列印、刪除', icon: 'search-outline', route: '/app/records' },
    { label: '報表', hint: '月／年／結餘／申請表', icon: 'stats-chart-outline', route: '/app/reports' },
    { label: '期初結餘', hint: '需管理密碼', icon: 'wallet-outline', route: '/app/opening-balance' },
    { label: '更改密碼', hint: '更新登入密碼', icon: 'key-outline', route: '/app/change-password' },
  ];

  readonly adminItems: MenuItem[] = [
    { label: '使用者管理', hint: '帳戶及角色', icon: 'people-outline', route: '/app/users' },
    { label: '稽核紀錄', hint: '唯讀操作紀錄', icon: 'shield-checkmark-outline', route: '/app/audit' },
    { label: '系統設定', hint: '部門資料及管理密碼', icon: 'settings-outline', route: '/app/settings' },
  ];

  readonly bottomItems = [
    { label: '總覽', icon: 'home-outline', route: '/app/home' },
    { label: '查詢', icon: 'search-outline', route: '/app/records' },
    { label: '報表', icon: 'stats-chart-outline', route: '/app/reports' },
  ];

  constructor() {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.closeMenu());
  }

  closeMenu(): void {
    void this.menu.close();
  }

  openMore(): void {
    void this.menu.open();
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
