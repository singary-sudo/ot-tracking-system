import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { BalanceReport } from '../core/models';
import { hours } from '../core/format';

@Component({
  selector: 'app-balance-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-root">
      <div class="print-toolbar no-print">
        <button type="button" (click)="back()">← 返回</button>
        <div>
          <div class="pt-title">各職員超時補假結餘總表</div>
          <div class="pt-sub">全體職員 · A4 直向</div>
        </div>
        <div class="grow"></div>
        <button type="button" class="primary" (click)="print()">列印 / 儲存 PDF</button>
      </div>

      @if (loading()) {
        <div class="a4"><div class="loading-row">正在準備報表…</div></div>
      } @else if (error()) {
        <div class="a4">
          <div class="empty">
            <h4>未能產生報表</h4>
            <p>{{ error() }}</p>
          </div>
        </div>
      } @else if (report(); as r) {
        <article class="a4">
          <header class="a4-head">
            <div class="a4-org">{{ r.orgName }}</div>
            @if (r.orgSection) {
              <div class="a4-orgsub">{{ r.orgSection }}</div>
            }
            <h1 class="a4-title">{{ r.title }}</h1>
            <div class="a4-period">結餘截至 {{ today }}</div>
          </header>

          <table class="a4-table">
            <thead>
              <tr>
                <th style="width: 5%">#</th>
                <th style="width: 17%">姓名 Name</th>
                <th style="width: 11%">職位 Post</th>
                <th style="width: 13%">部門 Section</th>
                <th style="width: 11%">期初 Opening</th>
                <th style="width: 11%">賺取 Earned</th>
                <th style="width: 11%">使用 Used</th>
                <th style="width: 13%">現時結餘 Balance</th>
              </tr>
            </thead>
            <tbody>
              @for (row of r.rows; track row.userId; let i = $index) {
                <tr>
                  <td class="num">{{ i + 1 }}</td>
                  <td>
                    {{ row.fullName }}
                    @if (!row.isActive) {
                      <span style="font-size: 7pt; color: #777">（停用）</span>
                    }
                  </td>
                  <td>{{ row.post }}</td>
                  <td>{{ row.section }}</td>
                  <td class="num">{{ hours(row.openingHours) }}</td>
                  <td class="num">{{ hours(row.earnedHours) }}</td>
                  <td class="num">{{ hours(row.usedHours) }}</td>
                  <td class="num">{{ hours(row.balanceHours) }}</td>
                </tr>
              }
              <tr class="total-row">
                <td colspan="4">合計 Total</td>
                <td class="num"></td>
                <td class="num"></td>
                <td class="num"></td>
                <td class="num">{{ hours(r.total) }}</td>
              </tr>
            </tbody>
          </table>

          <div class="a4-summary">
            全體職員現時結餘合計：<b>{{ hours(r.total) }}</b> 小時。
            期初結餘以 1900-01-01 記錄，計算所有已輸入的交易。
          </div>

          <div class="a4-signs" style="grid-template-columns: 1fr 1fr">
            <div></div>
            @for (signature of r.signatures; track $index) {
              <div class="a4-sign">
                <div class="line"></div>
                <div class="cap">{{ signature }}</div>
                <div class="date">日期 Date：________________</div>
              </div>
            }
          </div>

          <footer class="a4-foot">
            <div class="a4-foot-row">
              <span>{{ r.printedOn }}</span>
              <span>{{ r.orgSection }}</span>
            </div>
          </footer>
        </article>
      }
    </div>
  `,
})
export class BalancePrintPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<BalanceReport | null>(null);
  readonly today = new Date().toISOString().slice(0, 10);
  readonly hours = hours;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.api.get<{ report: BalanceReport }>('/reports/balance');
      this.report.set(response.report);
      document.title = '結餘總表';
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  print(): void {
    window.print();
  }

  back(): void {
    void this.router.navigateByUrl('/app/reports');
  }
}
