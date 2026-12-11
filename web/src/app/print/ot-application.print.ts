import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { OtApplicationReport } from '../core/models';
import { hours } from '../core/format';

@Component({
  selector: 'app-ot-application-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="print-root">
      <div class="print-toolbar no-print">
        <button type="button" (click)="back()">← 返回</button>
        <div>
          <div class="pt-title">申請 OT 表</div>
          <div class="pt-sub">Application for Overtime Work · A4 直向</div>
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
            <div style="font-size:8pt;color:#555">Revised in March 2026</div>
            <div class="order-box">
              <div class="k">Order No.</div>
              <div class="v">{{ r.orderNo }}</div>
            </div>
          </div>

          <div class="fs-title" style="margin-top:2px">APPLICATION FOR OVERTIME WORK</div>
          <div class="fs-sub">(To be compensated by Time-off)</div>
          <div class="fs-note">[Application must be forwarded to the approving authority in advance.]</div>
          <hr class="fs-rule" />

          <div class="fs-section">SECTION A (To be completed by the Applicant)</div>
          <div class="fs-row"><span class="lbl">To:</span><span style="flex:1;border-bottom:0.6pt solid #333"></span></div>
          <div class="fs-note" style="text-align:left;margin-top:0">
            (the Approving Authority who is required to complete Section C)
          </div>
          <div style="font-size:8.5pt;margin-top:4px">
            Approval is sought for officer(s) listed below to work overtime, which will be compensated by
            time-off-in-lieu in accordance with CSRs 662-669.
          </div>

          <table style="margin-top:6px">
            <thead>
              <tr>
                <th style="width:24%">Name</th>
                <th style="width:14%">Post</th>
                <th style="width:31%">OT work approved<br />(month so far, hrs)</th>
                <th style="width:31%">Uncompensated OT Bal<br />(hrs)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{{ r.employee.name }}</td>
                <td>{{ r.employee.post }}</td>
                <td style="text-align:center">{{ hours(r.monthOt) }}</td>
                <td style="text-align:center">{{ hours(r.balanceAfter) }}</td>
              </tr>
            </tbody>
          </table>

          <div class="fs-section">Particulars of Overtime Work</div>

          <div class="fs-row">
            <span class="lbl">(a) Nature of Work</span>
            <span class="val" style="flex:1">{{ r.nature || '' }}</span>
          </div>

          <div class="fs-row">
            <span class="lbl">(b) Overtime period:</span>
            <span>from</span>
            <span class="val">{{ r.dateText }}</span>
            <span>to</span>
            <span class="val">{{ r.dateText }}</span>
            <span style="font-size:8pt">(both dates inclusive)</span>
          </div>

          <div class="fs-row">
            <span class="lbl">(c) Overtime hours:</span>
            <span class="val" style="min-width:60px;text-align:center">{{ hours(r.hours) }}</span>
            <span>hours</span>
          </div>

          <table style="margin-top:2px">
            <tbody>
              <tr>
                <td style="width:30%">Normal Week Days</td>
                <td>{{ r.weekdaySlot }}</td>
              </tr>
              <tr>
                <td>Saturdays</td>
                <td>{{ r.saturdaySlot }}</td>
              </tr>
              <tr>
                <td>Sundays / General Holidays</td>
                <td>{{ r.sundaySlot }}</td>
              </tr>
            </tbody>
          </table>

          <div style="font-size:8.5pt;margin-top:6px;font-weight:600">I confirm that-</div>
          <ol class="check-list" style="list-style:none;padding-left:0">
            <li>(i) the overtime work applied for is strictly essential and cannot be avoided or reduced;</li>
            <li>(ii) the overtime work, if approved, will be strictly supervised by the officer named below;</li>
            <li>(iii) the officer(s) will not be given time-off-in-lieu during standby hours if quarter dweller;</li>
            <li>(iv) no time-off-in-lieu or overtime allowance if acting allowance is payable;</li>
            <li>(v) the officer is recommended to work overtime exceeding the 60-hour monthly / 180-hour ceiling;</li>
          </ol>

          <div class="sig-grid">
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Name &amp; Post:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333">{{ r.employee.namePost }}</span>
              </div>
              <div style="display:flex;gap:6px;align-items:baseline;margin-top:10px">
                <span>Signature of the Applicant:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:16px"></span>
              </div>
            </div>
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Date:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333">{{ r.todayText }}</span>
              </div>
              <div style="display:flex;gap:6px;align-items:baseline;margin-top:10px">
                <span>Tel No.:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333">{{ r.employee.phone }}</span>
              </div>
            </div>
          </div>

          <hr class="fs-rule" style="margin-top:8px" />

          <div class="fs-section" style="margin-top:2px">
            SECTION B (Heads of Division / designated Directorate Officers) — only if the 60h/180h ceiling is exceeded
          </div>
          <div style="font-size:8pt">
            The officer(s) is / are approved / not approved to work overtime which exceeds the ceiling(s) concerned.
          </div>
          <div class="sig-grid" style="margin-top:6px">
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Name &amp; Post / Signature:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:16px"></span>
              </div>
            </div>
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Date:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:16px"></span>
              </div>
            </div>
          </div>

          <hr class="fs-rule" style="margin-top:8px" />

          <div class="fs-section" style="margin-top:2px">
            SECTION C (To be completed by the Approving Authority)
          </div>
          <div style="font-size:8pt">
            Approval is hereby given for the officer(s) to work overtime and to claim time-off-in-lieu in due course.
          </div>
          <div class="sig-grid" style="margin-top:6px">
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Name &amp; Post / Signature:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:16px"></span>
              </div>
            </div>
            <div class="sig-item">
              <div style="display:flex;gap:6px;align-items:baseline">
                <span>Date:</span>
                <span style="flex:1;border-bottom:0.6pt solid #333;height:16px"></span>
              </div>
            </div>
          </div>

          <footer class="a4-foot" style="margin-top:8px">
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
export class OtApplicationPrintPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<OtApplicationReport | null>(null);
  readonly hours = hours;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const id = Number(this.route.snapshot.queryParamMap.get('id') ?? 0);
    this.loading.set(true);
    try {
      const response = await this.api.get<{ report: OtApplicationReport }>(
        `/reports/ot-application/${id}`
      );
      this.report.set(response.report);
      document.title = `OT申請表_${response.report.orderNo}`;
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
