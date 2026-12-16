import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { ToilReport } from '../core/models';
import { hours } from '../core/format';

@Component({
  selector: 'app-toil-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-root">
      <div class="print-toolbar no-print">
        <button type="button" (click)="back()">← 返回</button>
        <div>
          <div class="pt-title">補假申請表 (TOIL)</div>
          <div class="pt-sub">Application for Time-off-in-lieu · A4 直向</div>
        </div>
        <div class="grow"></div>
        <button type="button" class="primary" (click)="print()">列印 / 儲存 PDF</button>
      </div>

      @if (report()?.typeWarning) {
        <div class="print-toolbar no-print" style="border-color:#f2dfb4;background:#fdf3dd">
          <span style="font-size:12px;color:#8a5a0a">{{ report()?.typeWarning }}</span>
        </div>
      }

      @if (loading()) {
        <div class="a4"><div class="loading-row">正在準備申請表…</div></div>
      } @else if (error()) {
        <div class="a4">
          <div class="empty">
            <h4>未能產生申請表</h4>
            <p>{{ error() }}</p>
          </div>
        </div>
      } @else if (report(); as r) {
        <article class="a4 form-sheet">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div style="font-size:8pt;color:#555">Rev.Dec 2026</div>
            <div class="order-box">
              <div class="k">Order No.</div>
              <div class="v">{{ r.orderNo }}</div>
            </div>
          </div>

          <div class="fs-title" style="margin-top:16px;font-size:11pt">
            EDB – Professional Development and Training Division
          </div>
          <div class="fs-title" style="margin-top:4px">Application for Time-off-in-lieu (TOIL)</div>

          <div class="fs-row" style="margin-top:14px">
            <span class="lbl">To:</span>
            <span style="flex:1;border-bottom:0.6pt solid #333"></span>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 22px;margin-top:10px">
            <div class="fs-row">
              <span class="lbl">Name :</span>
              <span class="val" style="flex:1">{{ r.employee.name }}</span>
            </div>
            <div class="fs-row">
              <span class="lbl">Post Title</span>
              <span class="val" style="flex:1">{{ r.employee.post }}</span>
            </div>
            <div class="fs-row">
              <span class="lbl">Section :</span>
              <span class="val" style="flex:1">{{ r.employee.section }}</span>
            </div>
          </div>

          <div class="box" style="margin-top:12px">
            <div style="font-size:8pt;font-weight:600">
              Normal working hours of the date on which time-off would be taken
            </div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:5px;font-size:9pt">
              <span class="val" style="min-width:70px;text-align:center">{{ r.normalFrom }}</span>
              <span>to</span>
              <span class="val" style="min-width:70px;text-align:center">{{ r.normalTo }}</span>
            </div>
          </div>

          <table style="margin-top:12px">
            <thead>
              <tr>
                <th style="width:32%;vertical-align:middle">Time-off Balance Available</th>
                <th>Time-off to be taken</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="text-align:center;vertical-align:middle;font-size:14pt;font-weight:700">
                  {{ hours(r.balanceBefore) }}
                </td>
                <td style="padding:0">
                  <table style="border:0">
                    <thead>
                      <tr>
                        <th style="border-top:0;border-left:0">Date</th>
                        <th>From</th>
                        <th>To</th>
                        <th style="border-right:0">Total No. of hr</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style="border-left:0">{{ r.dateText }}</td>
                        <td style="text-align:center">{{ r.from }}</td>
                        <td style="text-align:center">{{ r.to }}</td>
                        <td style="text-align:center;border-right:0">{{ hours(r.hours) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>

          <div class="box" style="margin-top:8px;display:flex;align-items:center;gap:10px">
            <span style="font-size:8.5pt;font-weight:600">Time-off Balance carried forward</span>
            <span class="val" style="min-width:90px;text-align:center;font-size:11pt;font-weight:700">
              {{ hours(r.balanceAfter) }}
            </span>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:26px">
            <div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt">
                <span>Signature :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:22px"></span>
              </div>
              <div style="font-size:8pt;margin-top:3px">Applicant</div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt;margin-top:18px">
                <span>Date :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333">{{ r.printDateText }}</span>
              </div>
            </div>
            <div>
              <div style="font-size:9pt;font-weight:700;margin-bottom:2px">Approved by</div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt">
                <span>Signature :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:22px"></span>
              </div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt;margin-top:8px">
                <span>Name :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:18px"></span>
              </div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt;margin-top:8px">
                <span>Rank/Post :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:18px"></span>
              </div>
              <div style="display:flex;gap:6px;align-items:baseline;font-size:9pt;margin-top:8px">
                <span>Date :</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:18px"></span>
              </div>
            </div>
          </div>

          <div style="margin-top:22px;font-size:8pt;font-style:italic">
            Note: All approved application for time-off-in-lieu should be forwarded to HKTC. (Attn: CO(HKTC))
          </div>

          <footer class="a4-foot" style="margin-top:auto">
            <div class="a4-foot-row">
              <span>{{ r.printedOn }}</span>
              <span>{{ r.orgName }} · {{ r.orgSection }}</span>
            </div>
          </footer>
        </article>
      }
    </div>
  `,
})
export class ToilPrintPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<ToilReport | null>(null);
  readonly hours = hours;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const id = Number(this.route.snapshot.queryParamMap.get('id') ?? 0);
    this.loading.set(true);
    try {
      const response = await this.api.get<{ report: ToilReport }>(`/reports/toil/${id}`);
      this.report.set(response.report);
      document.title = `補假申請表_${response.report.orderNo}`;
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
    void this.router.navigateByUrl('/app/records');
  }
}
