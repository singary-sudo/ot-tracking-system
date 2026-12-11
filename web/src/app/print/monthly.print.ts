import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { MonthlyReport } from '../core/models';
import { hours } from '../core/format';

@Component({
  selector: 'app-monthly-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-root">
      <div class="print-toolbar no-print">
        <button type="button" (click)="back()">← 返回</button>
        <div>
          <div class="pt-title">每月超時工作補假紀錄及結餘表</div>
          <div class="pt-sub">A4 直向 · 列印後由職員、覆核及經理簽署</div>
        </div>
        <div class="grow"></div>
        <button type="button" class="primary" (click)="print()">列印 / 儲存 PDF</button>
      </div>

      @if (loading()) {
        <div class="a4">
          <div class="loading-row">正在準備報表…</div>
        </div>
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
            <div class="a4-period">{{ r.periodLabel }}</div>
            <div class="a4-employee">{{ r.employeeLine }}</div>
          </header>

          <div class="a4-cards">
            <div class="a4-card">
              <div class="k">期初結餘 Opening</div>
              <div class="v">{{ hours(r.cards.opening) }}</div>
            </div>
            <div class="a4-card">
              <div class="k">超時工作 (+) Earned</div>
              <div class="v">{{ hours(r.cards.earned) }}</div>
            </div>
            <div class="a4-card">
              <div class="k">補假 (−) Used</div>
              <div class="v">{{ hours(r.cards.used) }}</div>
            </div>
            <div class="a4-card">
              <div class="k">結餘 Balance</div>
              <div class="v">{{ hours(r.cards.closing) }}</div>
            </div>
          </div>

          <table class="a4-table">
            <thead>
              <tr>
                <th style="width: 13%">日期 Date</th>
                <th style="width: 23%">類別 Type</th>
                <th style="width: 10%">時數 Hours</th>
                <th style="width: 10%">增減 +/-</th>
                <th style="width: 32%">備註 Remarks</th>
                <th style="width: 12%">文件 Ref.</th>
              </tr>
            </thead>
            <tbody>
              @for (line of r.lines; track $index) {
                <tr>
                  <td>{{ line.date || '' }}</td>
                  <td>{{ line.typeText }}</td>
                  <td class="num">{{ line.id ? hours(line.hours) : '' }}</td>
                  <td class="num">{{ line.id ? (line.signed < 0 ? '−' : '+') + hours(Math.abs(line.signed)) : '' }}</td>
                  <td>{{ line.remarks }}</td>
                  <td>{{ line.sourceDoc }}</td>
                </tr>
              }
            </tbody>
          </table>

          <div class="a4-summary">{{ r.summary }}</div>

          <div class="a4-signs">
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
export class MonthlyPrintPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<MonthlyReport | null>(null);

  readonly hours = hours;
  readonly Math = Math;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    const year = Number(params.get('year') ?? new Date().getFullYear());
    const month = Number(params.get('month') ?? new Date().getMonth() + 1);
    const userId = Number(params.get('userId') ?? 0);

    this.loading.set(true);
    try {
      const response = await this.api.get<{ report: MonthlyReport }>('/reports/monthly', {
        year,
        month,
        userId,
      });
      this.report.set(response.report);
      document.title = `月報表_${year}_${String(month).padStart(2, '0')}`;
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
