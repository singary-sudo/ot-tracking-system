import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonSpinner,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import {
  BalanceRow,
  BalanceTotals,
  Transaction,
  TransactionPage,
} from '../core/models';
import { balanceTone, dateText, greeting, hours, monthLabel, roleLabel } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';

interface YearRow {
  userId: number;
  openingHours: number;
  earnedHours: number;
  usedHours: number;
  closingHours: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, IonContent, IonIcon, IonButton, IonSpinner, PageHeaderComponent],
  template: `
    <app-page-header title="總覽" subtitle="結餘、最近紀錄與快速操作"></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        @if (loading()) {
          <div class="loading-row">
            <ion-spinner name="crescent"></ion-spinner>
            正在載入你的結餘…
          </div>
        } @else {
          @if (error()) {
            <div class="card card-pad banner-error">
              <ion-icon name="alert-circle-outline"></ion-icon>
              <div>
                <b>未能載入資料</b>
                <p>{{ error() }}</p>
              </div>
              <ion-button fill="clear" size="small" (click)="load()">重試</ion-button>
            </div>
          }

          <section class="hero">
            <div class="hero-main">
              <div class="hero-eyebrow">
                <span class="dot"></span>
                目前可用結餘 · Available balance
              </div>
              <div class="hero-value">
                {{ hours(balance()) }}<span class="unit">小時</span>
              </div>
              <div class="hero-meta">
                <span>{{ greeting() }}，{{ auth.user()?.fullName }}</span>
                <span class="sep">·</span>
                <span>{{ roleLabel(auth.user()?.role) }}</span>
                <span class="sep">·</span>
                <span>截至 {{ today }}</span>
              </div>
              <div class="hero-actions">
                <a class="hero-btn primary" routerLink="/app/entry">
                  <ion-icon name="add-outline"></ion-icon>
                  新增紀錄
                </a>
                <a class="hero-btn" [routerLink]="['/print/monthly']" [queryParams]="monthlyParams()">
                  <ion-icon name="print-outline"></ion-icon>
                  本月報表
                </a>
              </div>
            </div>
            <div class="hero-side">
              <div class="mini">
                <span class="k">本年賺取</span>
                <span class="v green">+{{ hours(ytd().earnedHours) }}</span>
              </div>
              <div class="mini">
                <span class="k">本年使用</span>
                <span class="v red">−{{ hours(ytd().usedHours) }}</span>
              </div>
              <div class="mini">
                <span class="k">期初結餘</span>
                <span class="v">{{ hours(ytd().openingHours) }}</span>
              </div>
              <div class="mini">
                <span class="k">年度淨變化</span>
                <span class="v" [class]="toneClass(ytd().earnedHours - ytd().usedHours)">
                  {{ signed(ytd().earnedHours - ytd().usedHours) }}
                </span>
              </div>
            </div>
          </section>

          <section class="quick-grid">
            <a class="quick" routerLink="/app/entry" [queryParams]="{ type: 'EARN' }">
              <span class="qi green"><ion-icon name="time-outline"></ion-icon></span>
              <span class="qt">記錄超時工作</span>
              <span class="qs">OT 賺取（＋）</span>
            </a>
            <a class="quick" routerLink="/app/entry" [queryParams]="{ type: 'USE' }">
              <span class="qi red"><ion-icon name="swap-horizontal-outline"></ion-icon></span>
              <span class="qt">記錄補假</span>
              <span class="qs">Time-off 使用（－）</span>
            </a>
            <a class="quick" routerLink="/app/reports">
              <span class="qi blue"><ion-icon name="stats-chart-outline"></ion-icon></span>
              <span class="qt">列印報表</span>
              <span class="qs">月／年／結餘總表</span>
            </a>
            <a class="quick" routerLink="/app/records">
              <span class="qi navy"><ion-icon name="search-outline"></ion-icon></span>
              <span class="qt">查詢紀錄</span>
              <span class="qs">篩選及列印申請表</span>
            </a>
          </section>

          <div class="content-grid">
            <section class="card">
              <div class="card-head">
                <div>
                  <h3>最近紀錄</h3>
                  <div class="sub">Latest transactions</div>
                </div>
                <a class="link" routerLink="/app/records">查看全部 →</a>
              </div>
              @if (recent().length === 0) {
                <div class="empty">
                  <ion-icon name="document-text-outline"></ion-icon>
                  <h4>還沒有紀錄</h4>
                  <p>新增第一筆超時工作或補假紀錄。</p>
                </div>
              } @else {
                <div class="recent-list">
                  @for (item of recent(); track item.id) {
                    <div class="recent-item">
                      <div class="date-box">
                        <span class="d">{{ item.date.slice(8, 10) }}</span>
                        <span class="m">{{ monthLabel(+item.date.slice(5, 7)) }}</span>
                      </div>
                      <div class="ri-main">
                        <div class="ri-title">
                          {{ item.type === 'EARN' ? '超時工作' : item.type === 'USE' ? '補假使用' : '期初結餘' }}
                          <span class="pill" [class]="item.type === 'USE' ? 'use' : item.type === 'EARN' ? 'earn' : 'open'">
                            {{ item.type === 'EARN' ? '+' : item.type === 'USE' ? '−' : '' }}{{ hours(item.hours) }} h
                          </span>
                        </div>
                        <div class="ri-sub">
                          {{ item.remarks || '—' }}
                          <span class="faint" *ngIf="item.sourceDoc"> · {{ item.sourceDoc }}</span>
                        </div>
                      </div>
                      <div class="ri-side">
                        <span class="who-name" *ngIf="auth.canViewAll()">{{ item.fullName }}</span>
                        <span class="faint small">{{ dateText(item.date) }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </section>

            <section class="card">
              <div class="card-head">
                <div>
                  <h3>{{ auth.canViewAll() ? '團隊結餘' : '我的結餘摘要' }}</h3>
                  <div class="sub">{{ auth.canViewAll() ? 'All staff balances' : 'Balance summary' }}</div>
                </div>
                @if (auth.canViewAll()) {
                  <a class="link" [routerLink]="['/print/balance']">結餘總表 →</a>
                }
              </div>
              <div class="team-list">
                @for (row of teamRows(); track row.userId) {
                  <div class="team-row">
                    <div class="team-avatar">{{ row.fullName.slice(-2) }}</div>
                    <div class="team-main">
                      <div class="team-name">
                        {{ row.fullName }}
                        <span class="tiny faint">{{ row.post }}</span>
                        @if (!row.isActive) {
                          <span class="pill neutral">停用</span>
                        }
                      </div>
                      <div class="team-bar">
                        <span [style.width.%]="barWidth(row.balanceHours)"></span>
                      </div>
                    </div>
                    <div class="team-balance" [class]="toneClass(row.balanceHours)">
                      {{ hours(row.balanceHours) }}
                    </div>
                  </div>
                }
                @if (auth.canViewAll()) {
                  <div class="team-total">
                    <span>合計 Total</span>
                    <b>{{ hours(teamTotal()) }} 小時</b>
                  </div>
                }
              </div>
            </section>
          </div>

          <div class="foot-note">
            <ion-icon name="lock-closed-outline"></ion-icon>
            所有新增、修改及刪除均會寫入稽核日誌；報表列印後以紙本簽署。
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .banner-error {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 16px;
        border-color: #f3d2cf;
        background: #fff8f7;
      }

      .banner-error ion-icon {
        color: #c2413b;
        font-size: 20px;
        flex: none;
      }

      .banner-error b {
        font-size: 13px;
        color: #a93a34;
      }

      .banner-error p {
        font-size: 12.5px;
        color: #8d5a56;
        margin-top: 2px;
      }

      .hero {
        position: relative;
        display: grid;
        grid-template-columns: 1.55fr 1fr;
        gap: 0;
        border-radius: 22px;
        overflow: hidden;
        background:
          radial-gradient(800px 300px at 92% -10%, rgba(74, 148, 214, 0.45), transparent 60%),
          linear-gradient(135deg, #142f4b 0%, #1d3d62 55%, #26527f 100%);
        color: #fff;
        box-shadow: 0 18px 40px rgba(20, 47, 75, 0.24);
      }

      .hero-main {
        padding: 28px 30px 26px;
      }

      .hero-eyebrow {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11.5px;
        font-weight: 600;
        letter-spacing: 0.04em;
        color: rgba(255, 255, 255, 0.66);
      }

      .hero-eyebrow .dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #5fd3a3;
        box-shadow: 0 0 0 4px rgba(95, 211, 163, 0.15);
      }

      .hero-value {
        margin-top: 12px;
        font-size: clamp(44px, 5vw, 62px);
        line-height: 1;
        font-weight: 760;
        letter-spacing: -0.04em;
        font-variant-numeric: tabular-nums;
        display: flex;
        align-items: baseline;
        gap: 8px;
      }

      .hero-value .unit {
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0;
        color: rgba(255, 255, 255, 0.55);
      }

      .hero-meta {
        margin-top: 12px;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.62);
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
      }

      .hero-meta .sep {
        opacity: 0.4;
      }

      .hero-actions {
        display: flex;
        gap: 10px;
        margin-top: 22px;
        flex-wrap: wrap;
      }

      .hero-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 40px;
        padding: 0 15px;
        border-radius: 11px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font-size: 12.5px;
        font-weight: 650;
        text-decoration: none;
        transition: background 0.15s;
      }

      .hero-btn:hover {
        background: rgba(255, 255, 255, 0.15);
      }

      .hero-btn.primary {
        background: #fff;
        color: #1f3864;
        border-color: #fff;
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.15);
      }

      .hero-btn.primary:hover {
        background: #f0f5fb;
      }

      .hero-btn ion-icon {
        font-size: 17px;
      }

      .hero-side {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1px;
        background: rgba(255, 255, 255, 0.1);
        border-left: 1px solid rgba(255, 255, 255, 0.08);
      }

      .mini {
        padding: 20px 18px;
        background: rgba(10, 28, 47, 0.28);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .mini .k {
        font-size: 10.5px;
        color: rgba(255, 255, 255, 0.55);
        font-weight: 600;
        letter-spacing: 0.03em;
      }

      .mini .v {
        font-size: 21px;
        font-weight: 720;
        letter-spacing: -0.02em;
        font-variant-numeric: tabular-nums;
      }

      .mini .v.green {
        color: #7fe0b4;
      }

      .mini .v.red {
        color: #ffb1aa;
      }

      .quick-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        margin-top: 18px;
      }

      .quick {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 15px 16px;
        border-radius: 15px;
        background: #fff;
        border: 1px solid #e3eaf3;
        text-decoration: none;
        transition:
          transform 0.15s,
          box-shadow 0.15s,
          border-color 0.15s;
      }

      .quick:hover {
        transform: translateY(-2px);
        border-color: #c7d8ea;
        box-shadow: 0 10px 22px rgba(22, 50, 79, 0.08);
      }

      .qi {
        width: 32px;
        height: 32px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        font-size: 17px;
        margin-bottom: 8px;
      }

      .qi.green {
        background: #e6f6ef;
        color: #12805a;
      }

      .qi.red {
        background: #fdecea;
        color: #c2413b;
      }

      .qi.blue {
        background: #e8f1fb;
        color: #2e75b6;
      }

      .qi.navy {
        background: #eaf0f8;
        color: #1f3864;
      }

      .qt {
        font-size: 13px;
        font-weight: 680;
        color: #172033;
      }

      .qs {
        font-size: 10.5px;
        color: #8794a8;
      }

      .content-grid {
        display: grid;
        grid-template-columns: 1.35fr 1fr;
        gap: 18px;
        margin-top: 18px;
      }

      .link {
        font-size: 12px;
        font-weight: 650;
        color: #2e75b6;
        text-decoration: none;
        white-space: nowrap;
      }

      .recent-list {
        padding: 6px 8px 10px;
      }

      .recent-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 12px;
      }

      .recent-item:hover {
        background: #f8fafd;
      }

      .date-box {
        width: 42px;
        height: 44px;
        border-radius: 10px;
        background: #f2f6fb;
        border: 1px solid #e4ebf4;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        flex: none;
      }

      .date-box .d {
        font-size: 15px;
        font-weight: 720;
        color: #1f3864;
        line-height: 1;
      }

      .date-box .m {
        font-size: 9px;
        color: #8794a8;
        margin-top: 2px;
      }

      .ri-main {
        flex: 1;
        min-width: 0;
      }

      .ri-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 650;
        color: #26364e;
      }

      .ri-sub {
        font-size: 11.5px;
        color: #8794a8;
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ri-side {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 1px;
        flex: none;
      }

      .who-name {
        font-size: 11.5px;
        font-weight: 650;
        color: #4f6078;
      }

      .team-list {
        padding: 10px 18px 16px;
      }

      .team-row {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 10px 0;
      }

      .team-avatar {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: #eef3f9;
        color: #1f3864;
        display: grid;
        place-items: center;
        font-size: 11px;
        font-weight: 700;
        flex: none;
      }

      .team-main {
        flex: 1;
        min-width: 0;
      }

      .team-name {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        font-weight: 640;
        color: #26364e;
      }

      .team-bar {
        height: 5px;
        border-radius: 99px;
        background: #eef2f7;
        margin-top: 6px;
        overflow: hidden;
      }

      .team-bar span {
        display: block;
        height: 100%;
        border-radius: 99px;
        background: linear-gradient(90deg, #9cc4e8, #2e75b6);
      }

      .team-balance {
        font-size: 14px;
        font-weight: 720;
        font-variant-numeric: tabular-nums;
        color: #1f3864;
        flex: none;
      }

      .team-balance.neg {
        color: #c2413b;
      }

      .team-total {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 8px;
        padding-top: 12px;
        border-top: 1px dashed #e2eaf3;
        font-size: 12px;
        color: #5c6b82;
      }

      .team-total b {
        font-size: 14px;
        color: #1f3864;
        font-variant-numeric: tabular-nums;
      }

      .foot-note {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-top: 18px;
        font-size: 11px;
        color: #9aa7ba;
      }

      @media (max-width: 980px) {
        .hero {
          grid-template-columns: 1fr;
        }
        .hero-side {
          border-left: 0;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .content-grid {
          grid-template-columns: 1fr;
        }
        .quick-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 560px) {
        .hero-main {
          padding: 22px 20px;
        }
        .hero-value {
          font-size: 44px;
        }
        .mini {
          padding: 15px 14px;
        }
        .mini .v {
          font-size: 18px;
        }
        .ri-side {
          display: none;
        }
      }
    `,
  ],
})
export class DashboardPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly balance = signal(0);
  readonly recent = signal<Transaction[]>([]);
  readonly balances = signal<BalanceRow[]>([]);
  readonly teamTotal = signal(0);
  readonly ytd = signal<YearRow>({
    userId: 0,
    openingHours: 0,
    earnedHours: 0,
    usedHours: 0,
    closingHours: 0,
  });

  readonly today = new Date().toISOString().slice(0, 10);
  readonly hours = hours;
  readonly dateText = dateText;
  readonly monthLabel = monthLabel;
  readonly roleLabel = roleLabel;
  readonly toneClass = (value: number): string => (value < 0 ? 'neg' : 'pos');
  readonly signed = (value: number): string => (value < 0 ? '−' : '+') + hours(Math.abs(value));
  readonly greeting = greeting;

  readonly monthlyParams = computed(() => ({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    userId: this.auth.user()?.id ?? 0,
  }));

  readonly teamRows = computed(() =>
    this.balances()
      .filter((row) => row.isActive)
      .slice(0, 5)
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const year = new Date().getFullYear();
      const month = new Date().getMonth() + 1;
      const [balances, recent, summary] = await Promise.all([
        this.api.get<{ rows: BalanceRow[]; total: number }>('/balances'),
        this.api.get<TransactionPage>('/transactions', { pageSize: 6 }),
        this.api.get<{ rows: YearRow[] }>('/summary/yearly', { year }),
      ]);

      this.balances.set(balances.rows);
      this.teamTotal.set(balances.total);
      this.recent.set(recent.items);

      const me = balances.rows.find((row) => row.userId === (this.auth.user()?.id ?? 0));
      this.balance.set(me?.balanceHours ?? 0);

      const mine = summary.rows.find((row) => row.userId === (this.auth.user()?.id ?? 0));
      if (mine) {
        this.ytd.set(mine);
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  barWidth(value: number): number {
    const max = Math.max(...this.balances().map((row) => Math.abs(row.balanceHours)), 1);
    return Math.max(6, Math.round((Math.abs(value) / max) * 100));
  }
}
