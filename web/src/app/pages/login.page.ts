import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonSpinner,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { environment } from '../../environments/environment';

interface DemoAccount {
  username: string;
  password: string;
  name: string;
  role: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonInput, IonButton, IonIcon, IonSpinner],
  template: `
    <ion-content [fullscreen]="true" class="login-content">
      @if (demo) {
        <div class="demo-badge">示範版 · 資料只存於此瀏覽器</div>
      }
      <div class="login-shell">
        <section class="brand-panel">
          <div class="glow glow-a"></div>
          <div class="glow glow-b"></div>

          <div class="brand-top">
            <div class="logo">
              <span class="clock">◷</span>
              <span class="check">✓</span>
            </div>
            <div>
              <div class="brand-name">OT 補假管理</div>
              <div class="brand-sub">Overtime Tracking System</div>
            </div>
          </div>

          <div class="hero">
            <span class="eyebrow">Internal staff portal · 內部系統</span>
            <h1>把超時工作與補假，<br />記錄得清清楚楚。</h1>
            <p>
              由 OT 賺取、補假扣減到期初結餘，一個畫面掌握。月報表、年報表、結餘總表及申請表，
              全部可以即時列印或儲存 PDF。
            </p>
          </div>

          <div class="feature-list">
            <div class="feature">
              <span class="dot"></span>
              <div>
                <b>即時結餘</b>
                <span>期初 ＋ 賺取 － 使用，自動計算</span>
              </div>
            </div>
            <div class="feature">
              <span class="dot"></span>
              <div>
                <b>4 級角色權限</b>
                <span>經理、高級主任、主任、文員</span>
              </div>
            </div>
            <div class="feature">
              <span class="dot"></span>
              <div>
                <b>可簽署報表</b>
                <span>A4 版面，列印後人手簽署</span>
              </div>
            </div>
          </div>

          <div class="preview-card">
            <div class="preview-head">
              <span>本月結餘</span>
              <span class="pill-mini">2026 · 十一月</span>
            </div>
            <div class="preview-value">43.00 <small>小時</small></div>
            <div class="preview-bars">
              <div class="bar"><span style="width: 62%"></span></div>
              <div class="bar soft"><span style="width: 38%"></span></div>
            </div>
            <div class="preview-foot">
              <span>期初 50.50</span>
              <span class="pos">＋ 賺取</span>
              <span class="neg">－ 使用 7.50</span>
            </div>
          </div>

          <div class="brand-foot">PWA · 可安裝到手機主畫面 · 支援離線開啟</div>
        </section>

        <section class="form-panel">
          <div class="form-wrap">
            <div class="form-head">
              <div class="kicker">歡迎回來</div>
              <h2>登入系統</h2>
              <p>請使用你的使用者名稱及密碼。</p>
            </div>

            <form (ngSubmit)="submit()" #form="ngForm" autocomplete="on">
              <div class="field">
                <label for="username">使用者名稱 Username</label>
                <ion-input
                  id="username"
                  name="username"
                  [(ngModel)]="username"
                  placeholder="例如：mgr"
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck="false"
                  fill="outline"
                  required
                ></ion-input>
              </div>

              <div class="field">
                <label for="password">密碼 Password</label>
                <div class="password-wrap">
                  <ion-input
                    id="password"
                    name="password"
                    [type]="showPassword() ? 'text' : 'password'"
                    [(ngModel)]="password"
                    placeholder="請輸入密碼"
                    autocomplete="current-password"
                    fill="outline"
                    required
                  ></ion-input>
                  <button
                    type="button"
                    class="reveal"
                    (click)="showPassword.set(!showPassword())"
                    [attr.aria-label]="showPassword() ? '隱藏密碼' : '顯示密碼'"
                  >
                    {{ showPassword() ? '隱藏' : '顯示' }}
                  </button>
                </div>
              </div>

              <div class="error" *ngIf="error()">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <span>{{ error() }}</span>
              </div>

              <ion-button
                type="submit"
                expand="block"
                class="submit"
                [disabled]="loading() || !username || !password"
              >
                <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
                <span *ngIf="!loading()">登入 Login</span>
                <span *ngIf="loading()">登入中…</span>
              </ion-button>
            </form>

            <div class="demo">
              <div class="demo-head">
                <span>示範帳號</span>
                <span class="faint">點一下自動填入</span>
              </div>
              <div class="demo-grid">
                <button
                  type="button"
                  class="demo-item"
                  *ngFor="let account of demoAccounts"
                  (click)="fill(account)"
                >
                  <span class="demo-name">{{ account.name }}</span>
                  <span class="demo-role">{{ account.role }}</span>
                  <code>{{ account.username }}</code>
                </button>
              </div>
            </div>

            <div class="login-foot">
              <span>忘記密碼？請聯絡經理重設。</span>
              <span class="version">v{{ version }}</span>
            </div>
          </div>
        </section>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .login-content {
        --background: #eef3f9;
      }

      .demo-badge {
        position: fixed;
        top: 14px;
        right: 16px;
        z-index: 20;
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.28);
        color: #fff;
        font-size: 10.5px;
        font-weight: 650;
        letter-spacing: 0.02em;
        backdrop-filter: blur(6px);
      }

      .login-shell {
        min-height: 100%;
        display: grid;
        grid-template-columns: 1.05fr 0.95fr;
      }

      .brand-panel {
        position: relative;
        overflow: hidden;
        padding: 44px 54px;
        color: #fff;
        background:
          radial-gradient(1200px 600px at 85% 10%, rgba(46, 117, 182, 0.55), transparent 60%),
          linear-gradient(150deg, #122a44 0%, #1b3a5f 48%, #24507c 100%);
        display: flex;
        flex-direction: column;
      }

      .glow {
        position: absolute;
        border-radius: 50%;
        filter: blur(10px);
        pointer-events: none;
      }

      .glow-a {
        width: 380px;
        height: 380px;
        right: -120px;
        top: -120px;
        background: rgba(78, 154, 226, 0.22);
      }

      .glow-b {
        width: 260px;
        height: 260px;
        left: -80px;
        bottom: 80px;
        background: rgba(18, 160, 106, 0.14);
      }

      .brand-top {
        position: relative;
        display: flex;
        align-items: center;
        gap: 13px;
      }

      .logo {
        position: relative;
        width: 46px;
        height: 46px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.22);
        display: grid;
        place-items: center;
        font-size: 23px;
        backdrop-filter: blur(4px);
      }

      .logo .check {
        position: absolute;
        right: 4px;
        bottom: 4px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #12a06a;
        border: 2px solid #16324f;
        font-size: 9px;
        display: grid;
        place-items: center;
      }

      .brand-name {
        font-size: 16px;
        font-weight: 750;
        letter-spacing: 0.01em;
      }

      .brand-sub {
        font-size: 10.5px;
        color: rgba(255, 255, 255, 0.62);
        margin-top: 2px;
        letter-spacing: 0.04em;
      }

      .hero {
        position: relative;
        margin-top: 58px;
        max-width: 540px;
      }

      .eyebrow {
        font-size: 11px;
        font-weight: 650;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #8fc3ee;
      }

      .hero h1 {
        margin-top: 14px;
        font-size: clamp(30px, 3.1vw, 42px);
        line-height: 1.24;
        font-weight: 750;
        letter-spacing: -0.02em;
      }

      .hero p {
        margin-top: 16px;
        font-size: 14px;
        line-height: 1.8;
        color: rgba(255, 255, 255, 0.72);
        max-width: 460px;
      }

      .feature-list {
        position: relative;
        margin-top: 34px;
        display: grid;
        gap: 13px;
      }

      .feature {
        display: flex;
        align-items: flex-start;
        gap: 11px;
      }

      .feature .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #6fb2e8;
        margin-top: 6px;
        flex: none;
        box-shadow: 0 0 0 4px rgba(111, 178, 232, 0.14);
      }

      .feature b {
        display: block;
        font-size: 13px;
        font-weight: 650;
      }

      .feature span {
        font-size: 11.5px;
        color: rgba(255, 255, 255, 0.58);
      }

      .feature div span {
        display: block;
        margin-top: 2px;
      }

      .preview-card {
        position: relative;
        margin-top: auto;
        width: min(360px, 100%);
        padding: 18px 18px 16px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.16);
        backdrop-filter: blur(14px);
      }

      .preview-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11.5px;
        color: rgba(255, 255, 255, 0.62);
      }

      .pill-mini {
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        font-size: 10px;
        color: rgba(255, 255, 255, 0.75);
      }

      .preview-value {
        margin-top: 10px;
        font-size: 38px;
        font-weight: 750;
        letter-spacing: -0.03em;
        font-variant-numeric: tabular-nums;
      }

      .preview-value small {
        font-size: 12px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.5);
        margin-left: 4px;
      }

      .preview-bars {
        display: grid;
        gap: 6px;
        margin: 12px 0 12px;
      }

      .bar {
        height: 6px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.1);
        overflow: hidden;
      }

      .bar span {
        display: block;
        height: 100%;
        border-radius: 99px;
        background: linear-gradient(90deg, #57a9e6, #7cc4f4);
      }

      .bar.soft span {
        background: rgba(255, 255, 255, 0.32);
      }

      .preview-foot {
        display: flex;
        gap: 12px;
        font-size: 10.5px;
        color: rgba(255, 255, 255, 0.55);
        flex-wrap: wrap;
      }

      .preview-foot .pos {
        color: #7fe0b4;
      }

      .preview-foot .neg {
        color: #ffb3ad;
      }

      .brand-foot {
        position: relative;
        margin-top: 26px;
        font-size: 10px;
        color: rgba(255, 255, 255, 0.38);
        letter-spacing: 0.05em;
      }

      .form-panel {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 40px 28px;
        background: #f7f9fc;
      }

      .form-wrap {
        width: min(420px, 100%);
      }

      .kicker {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #2e75b6;
      }

      .form-head h2 {
        margin-top: 8px;
        font-size: 30px;
        font-weight: 750;
        color: #16324f;
        letter-spacing: -0.02em;
      }

      .form-head p {
        margin-top: 7px;
        font-size: 13px;
        color: #7a8aa0;
        margin-bottom: 26px;
      }

      .field {
        margin-bottom: 16px;
      }

      .field > label {
        display: block;
        font-size: 12px;
        font-weight: 650;
        color: #4f6078;
        margin-bottom: 6px;
      }

      ion-input {
        --background: #fff;
        --border-color: #d7e1ee;
        --border-radius: 12px;
        --padding-start: 14px;
        --padding-end: 14px;
        --min-height: 48px;
        font-size: 14.5px;
      }

      .password-wrap {
        position: relative;
      }

      .password-wrap ion-input {
        --padding-end: 62px;
      }

      .reveal {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        height: 34px;
        padding: 0 10px;
        border: 0;
        border-radius: 8px;
        background: #f1f5fa;
        color: #5c6b82;
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
        font-family: inherit;
      }

      .reveal:hover {
        background: #e8eff7;
        color: #1f3864;
      }

      .error {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 11px 13px;
        border-radius: 10px;
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
        font-size: 12.5px;
        line-height: 1.5;
        margin-bottom: 14px;
      }

      .error ion-icon {
        font-size: 17px;
        flex: none;
        margin-top: 1px;
      }

      .submit {
        --background: #1f3864;
        --background-hover: #254273;
        --border-radius: 12px;
        --box-shadow: 0 10px 24px rgba(31, 56, 100, 0.22);
        height: 48px;
        font-size: 14.5px;
        font-weight: 650;
        text-transform: none;
        letter-spacing: 0;
        margin-top: 4px;
      }

      .submit ion-spinner {
        width: 18px;
        height: 18px;
        margin-right: 8px;
        --color: #fff;
      }

      .demo {
        margin-top: 26px;
        padding-top: 20px;
        border-top: 1px dashed #dbe4ef;
      }

      .demo-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11.5px;
        font-weight: 650;
        color: #5c6b82;
        margin-bottom: 10px;
      }

      .demo-head .faint {
        font-weight: 500;
        color: #a2aebe;
        font-size: 10.5px;
      }

      .demo-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .demo-item {
        text-align: left;
        padding: 9px 11px;
        border-radius: 11px;
        border: 1px solid #e2eaf3;
        background: #fff;
        cursor: pointer;
        font-family: inherit;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }

      .demo-item:hover {
        border-color: #b9cfe6;
        box-shadow: 0 4px 12px rgba(31, 56, 100, 0.07);
      }

      .demo-name {
        display: block;
        font-size: 12px;
        font-weight: 650;
        color: #26364e;
      }

      .demo-role {
        display: block;
        font-size: 10px;
        color: #8794a8;
        margin-top: 1px;
      }

      .demo-item code {
        display: inline-block;
        margin-top: 5px;
        font-size: 10px;
        color: #2e75b6;
        background: #eef5fc;
        border-radius: 5px;
        padding: 1px 5px;
      }

      .login-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 22px;
        font-size: 10.5px;
        color: #9aa7ba;
      }

      .version {
        letter-spacing: 0.05em;
      }

      @media (max-width: 900px) {
        .login-shell {
          grid-template-columns: 1fr;
        }

        .brand-panel {
          padding: 28px 24px 26px;
          min-height: auto;
        }

        .hero {
          margin-top: 30px;
        }

        .hero h1 {
          font-size: 28px;
        }

        .hero p,
        .feature-list,
        .preview-card,
        .brand-foot {
          display: none;
        }

        .form-panel {
          padding: 26px 20px 40px;
          align-items: flex-start;
        }
      }
    `,
  ],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);

  username = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly demo = environment.demo;
  version = '2.0.0';

  readonly demoAccounts: DemoAccount[] = [
    { username: 'mgr', password: 'Admin@123', name: '陳經理', role: '經理 Mgr' },
    { username: 'senior', password: 'Senior@123', name: '李主任', role: '高級主任' },
    { username: 'officer', password: 'Officer@123', name: '黃主任', role: '主任 Officer' },
    { username: 'clerk', password: 'Clerk@123', name: '張文員', role: '文員 Clerk' },
  ];

  constructor() {
    this.api
      .get<{ version: string }>('/health')
      .then((health) => {
        if (health.version) {
          this.version = health.version;
        }
      })
      .catch(() => undefined);
  }

  fill(account: DemoAccount): void {
    this.username = account.username;
    this.password = account.password;
    this.error.set(null);
  }

  async submit(): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    try {
      await this.auth.login(this.username.trim(), this.password);
      await this.router.navigateByUrl('/app/home', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
