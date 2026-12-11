import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';
import { MONTHS } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonIcon,
    IonButton,
    IonSelect,
    IonSelectOption,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header title="報表" subtitle="月報表、年報表、結餘總表及申請表"></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        <section class="card card-pad selector">
          <div class="selector-head">
            <div>
              <h3>選擇報表期間</h3>
              <p>月報表及年報表需要先選擇職員；Clerk／Officer 只可以列印自己的報表。</p>
            </div>
            <span class="pill open">
              <ion-icon name="calendar-outline"></ion-icon>
               {{ year }} 年 {{ month ? monthLabel(month) : '全年' }}
            </span>
          </div>
          <div class="selector-grid">
            <div class="field">
              <label>年份 Year</label>
              <ion-select [(ngModel)]="year" interface="popover">
                @for (y of years(); track y) {
                  <ion-select-option [value]="y">{{ y }} 年</ion-select-option>
                }
              </ion-select>
            </div>
            <div class="field">
              <label>月份 Month（月報表用）</label>
              <ion-select [(ngModel)]="month" interface="popover">
                @for (m of months; track m.value) {
                  <ion-select-option [value]="m.value">{{ m.label }}</ion-select-option>
                }
              </ion-select>
            </div>
            @if (auth.canViewAll()) {
              <div class="field">
                <label>職員 Employee</label>
                <ion-select [(ngModel)]="employeeId" interface="popover">
                  @for (e of auth.employees(); track e.id) {
                    <ion-select-option [value]="e.id">{{ e.fullName }}（{{ e.post }}）</ion-select-option>
                  }
                </ion-select>
              </div>
            }
          </div>
        </section>

        <div class="report-grid">
          <section class="report-card">
            <div class="rc-head">
              <span class="rc-icon blue"><ion-icon name="calendar-outline"></ion-icon></span>
              <span class="pill neutral">A4 · 直向</span>
            </div>
            <h3>每月超時工作補假紀錄及結餘表</h3>
            <p>期初結餘、本月賺取、本月使用、期末結餘及交易明細，底部附職員／覆核／批准簽署欄。</p>
            <div class="rc-actions">
              <ion-button class="btn" fill="solid" (click)="openMonthly()">
                <ion-icon slot="start" name="print-outline"></ion-icon>
                預覽／列印
              </ion-button>
              <span class="hint">列印時可選「另存為 PDF」</span>
            </div>
          </section>

          <section class="report-card">
            <div class="rc-head">
              <span class="rc-icon teal"><ion-icon name="stats-chart-outline"></ion-icon></span>
              <span class="pill neutral">A4 · 直向</span>
            </div>
            <h3>年度超時工作補假結餘表</h3>
            <p>12 個月逐月列出賺取、使用及期末結餘，並顯示年終結餘及簽署欄。</p>
            <div class="rc-actions">
              <ion-button class="btn" fill="solid" (click)="openYearly()">
                <ion-icon slot="start" name="print-outline"></ion-icon>
                預覽／列印
              </ion-button>
            </div>
          </section>

          <section class="report-card">
            <div class="rc-head">
              <span class="rc-icon navy"><ion-icon name="wallet-outline"></ion-icon></span>
              <span class="pill neutral">全體職員</span>
            </div>
            <h3>各職員超時補假結餘總表</h3>
            <p>全體職員的期初、累計賺取、累計使用及現時結餘，附合計及經理批核欄。</p>
            <div class="rc-actions">
              <ion-button class="btn" fill="solid" (click)="openBalance()">
                <ion-icon slot="start" name="print-outline"></ion-icon>
                預覽／列印
              </ion-button>
            </div>
          </section>

          <section class="report-card">
            <div class="rc-head">
              <span class="rc-icon amber"><ion-icon name="document-text-outline"></ion-icon></span>
              <span class="pill warn">需選擇紀錄</span>
            </div>
            <h3>申請表（OT／補假 TOIL）</h3>
            <p>在「查詢紀錄」選擇一筆 EARN／USE 紀錄，即可預覽對應的 OT 申請表或補假申請表。</p>
            <div class="rc-actions">
              <ion-button class="btn" fill="outline" routerLink="/app/records">
                <ion-icon slot="start" name="search-outline"></ion-icon>
                去選擇紀錄
              </ion-button>
            </div>
          </section>
        </div>

        <section class="tip-card">
          <ion-icon name="print-outline"></ion-icon>
          <div>
            <b>輸出 PDF</b>
            <p>
              在列印預覽畫面按「列印」→ 目的地選「另存為 PDF / Save as PDF」，即可存檔。
              報表已預設 A4 尺寸及 12mm 邊界。
            </p>
          </div>
        </section>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .selector {
        margin-bottom: 18px;
      }

      .selector-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
      }

      .selector-head h3 {
        font-size: 16px;
        color: #16324f;
      }

      .selector-head p {
        margin-top: 4px;
        font-size: 12.5px;
        color: #8794a8;
      }

      .selector-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-top: 16px;
      }

      .field label {
        display: block;
        font-size: 11.5px;
        font-weight: 650;
        color: #6b7d96;
        margin-bottom: 5px;
      }

      ion-select {
        --min-height: 42px;
        font-size: 13px;
      }

      .pill ion-icon {
        font-size: 12px;
      }

      .report-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .report-card {
        background: #fff;
        border: 1px solid #e3eaf3;
        border-radius: 18px;
        padding: 20px 22px;
        box-shadow: 0 4px 14px rgba(22, 50, 79, 0.04);
        display: flex;
        flex-direction: column;
      }

      .rc-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }

      .rc-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        display: grid;
        place-items: center;
        font-size: 20px;
      }

      .rc-icon.blue {
        background: #e8f1fb;
        color: #2e75b6;
      }

      .rc-icon.teal {
        background: #e6f6f2;
        color: #0f766e;
      }

      .rc-icon.navy {
        background: #eaf0f8;
        color: #1f3864;
      }

      .rc-icon.amber {
        background: #fdf3dd;
        color: #a16207;
      }

      .report-card h3 {
        font-size: 16px;
        color: #16324f;
        letter-spacing: -0.01em;
      }

      .report-card p {
        margin-top: 7px;
        font-size: 12.5px;
        line-height: 1.65;
        color: #7a8aa0;
        flex: 1;
      }

      .rc-actions {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-top: 16px;
        flex-wrap: wrap;
      }

      .rc-actions .btn {
        --border-radius: 10px;
        height: 40px;
        font-size: 12.5px;
        margin: 0;
      }

      .hint {
        font-size: 10.5px;
        color: #9aa7ba;
      }

      .tip-card {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        margin-top: 18px;
        padding: 16px 18px;
        border-radius: 14px;
        background: #eef4fb;
        border: 1px solid #d9e6f4;
        color: #33506f;
      }

      .tip-card ion-icon {
        font-size: 21px;
        color: #2e75b6;
        flex: none;
      }

      .tip-card b {
        font-size: 12.5px;
      }

      .tip-card p {
        font-size: 11.5px;
        color: #5c7591;
        margin-top: 2px;
        line-height: 1.55;
      }

      @media (max-width: 860px) {
        .report-grid {
          grid-template-columns: 1fr;
        }
        .selector-grid {
          grid-template-columns: 1fr 1fr;
        }
      }

      @media (max-width: 560px) {
        .selector-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ReportsPage {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly months = MONTHS;
  readonly monthLabel = (month: number): string =>
    MONTHS.find((item) => item.value === Number(month))?.label ?? '';

  year = new Date().getFullYear();
  month = new Date().getMonth() + 1;
  employeeId = this.auth.user()?.id ?? 0;

  readonly years = computed(() => {
    const set = new Set<number>(this.auth.years());
    set.add(new Date().getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  });

  private targetId(): number {
    if (!this.auth.canViewAll()) {
      return this.auth.user()?.id ?? 0;
    }
    return this.employeeId || this.auth.user()?.id || 0;
  }

  openMonthly(): void {
    void this.router.navigate(['/print/monthly'], {
      queryParams: { year: this.year, month: this.month, userId: this.targetId() },
    });
  }

  openYearly(): void {
    void this.router.navigate(['/print/yearly'], {
      queryParams: { year: this.year, userId: this.targetId() },
    });
  }

  openBalance(): void {
    void this.router.navigate(['/print/balance']);
  }
}
