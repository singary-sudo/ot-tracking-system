import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuditPage as AuditResponse, AuditRow } from '../core/models';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header title="稽核紀錄" subtitle="唯讀操作紀錄，可篩選及匯出 CSV"></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        <section class="card filters">
          <div class="filter-grid">
            <div class="field">
              <label>由日期 From</label>
              <ion-input type="date" [(ngModel)]="from" fill="outline"></ion-input>
            </div>
            <div class="field">
              <label>至日期 To</label>
              <ion-input type="date" [(ngModel)]="to" fill="outline"></ion-input>
            </div>
            <div class="field">
              <label>用戶 User</label>
              <ion-select [(ngModel)]="username" interface="popover">
                <ion-select-option value="">全部用戶</ion-select-option>
                @for (user of users(); track user) {
                  <ion-select-option [value]="user">{{ user }}</ion-select-option>
                }
              </ion-select>
            </div>
            <div class="field">
              <label>動作 Action</label>
              <ion-select [(ngModel)]="action" interface="popover">
                <ion-select-option value="">全部動作</ion-select-option>
                @for (item of actions(); track item) {
                  <ion-select-option [value]="item">{{ item }}</ion-select-option>
                }
              </ion-select>
            </div>
          </div>
          <div class="filter-actions">
            <ion-button class="btn" fill="solid" (click)="load(true)">
              <ion-icon slot="start" name="refresh-outline"></ion-icon>
              重新整理
            </ion-button>
            <ion-button class="btn" fill="outline" [disabled]="exporting()" (click)="exportCsv()">
              <ion-spinner *ngIf="exporting()" name="crescent" slot="start"></ion-spinner>
              <ion-icon *ngIf="!exporting()" slot="start" name="download-outline"></ion-icon>
              匯出 CSV
            </ion-button>
            <div class="spacer"></div>
            <span class="count">共 {{ total() }} 筆紀錄</span>
          </div>
        </section>

        <section class="card">
          @if (loading()) {
            <div class="loading-row">
              <ion-spinner name="crescent"></ion-spinner>
              載入稽核紀錄…
            </div>
          } @else if (items().length === 0) {
            <div class="empty">
              <ion-icon name="shield-checkmark-outline"></ion-icon>
              <h4>此期間沒有紀錄</h4>
              <p>試試擴大日期範圍或清除篩選。</p>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>日期時間</th>
                    <th>用戶</th>
                    <th>動作</th>
                    <th>詳情</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of items(); track row.id) {
                    <tr>
                      <td class="when">{{ row.logDate }}</td>
                      <td class="who">{{ row.username }}</td>
                      <td><span class="pill" [class]="actionClass(row.action)">{{ row.action }}</span></td>
                      <td class="detail">{{ row.detail || '—' }}</td>
                      <td class="ip">{{ row.ip || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            @if (items().length < total()) {
              <div class="load-more">
                <ion-button class="btn" fill="outline" [disabled]="loadingMore()" (click)="loadMore()">
                  <ion-spinner *ngIf="loadingMore()" name="crescent" slot="start"></ion-spinner>
                  載入更多（{{ items().length }} / {{ total() }}）
                </ion-button>
              </div>
            }
          }
        </section>

        <div class="note">
          <ion-icon name="lock-closed-outline"></ion-icon>
          稽核紀錄只讀，不能修改或刪除。登入成功／失敗、交易新增／刪除、期初結餘、使用者及設定變更均會記錄。
        </div>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .filters {
        padding: 18px 20px 14px;
        margin-bottom: 14px;
      }

      .filter-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px 14px;
      }

      .field label {
        display: block;
        font-size: 11px;
        font-weight: 650;
        color: #6b7d96;
        margin-bottom: 5px;
      }

      ion-input,
      ion-select {
        --min-height: 42px;
        font-size: 13px;
      }

      .filter-actions {
        display: flex;
        align-items: center;
        gap: 9px;
        margin-top: 14px;
        flex-wrap: wrap;
      }

      .filter-actions .btn {
        --border-radius: 9px;
        height: 36px;
        font-size: 12px;
        margin: 0;
      }

      .count {
        font-size: 11px;
        color: #8794a8;
      }

      .when {
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: #4f6078;
        font-size: 12px;
      }

      .who {
        font-weight: 650;
        color: #26364e;
      }

      .detail {
        max-width: 420px;
        color: #5c6b82;
        font-size: 12px;
        line-height: 1.5;
      }

      .ip {
        font-size: 11px;
        color: #9aa7ba;
        white-space: nowrap;
      }

      .pill.login {
        background: #e6f6ef;
        color: #12805a;
      }

      .pill.fail {
        background: #fdecea;
        color: #c2413b;
      }

      .pill.admin {
        background: #fdf3dd;
        color: #a16207;
      }

      .pill.data {
        background: #e8f1fb;
        color: #2e75b6;
      }

      .pill.default {
        background: #eef2f7;
        color: #5c6b82;
      }

      .load-more {
        display: flex;
        justify-content: center;
        padding: 16px;
        border-top: 1px solid #edf1f6;
      }

      .note {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-top: 13px;
        font-size: 11px;
        color: #9aa7ba;
        line-height: 1.6;
      }

      .note ion-icon {
        font-size: 15px;
        flex: none;
        margin-top: 1px;
      }

      @media (max-width: 900px) {
        .filter-grid {
          grid-template-columns: 1fr 1fr;
        }
      }

      @media (max-width: 560px) {
        .filter-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AuditPage {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);

  from = this.daysAgo(30);
  to = new Date().toISOString().slice(0, 10);
  username = '';
  action = '';

  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly exporting = signal(false);
  readonly items = signal<AuditRow[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly users = signal<string[]>([]);
  readonly actions = signal<string[]>([]);

  constructor() {
    void this.load(true);
  }

  private daysAgo(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().slice(0, 10);
  }

  actionClass(action: string): string {
    if (action === 'LOGIN_OK') {
      return 'login';
    }
    if (action.includes('FAIL')) {
      return 'fail';
    }
    if (action.startsWith('ADMIN') || action.startsWith('CONFIG')) {
      return 'admin';
    }
    if (action.startsWith('OT_') || action.startsWith('OPENING')) {
      return 'data';
    }
    return 'default';
  }

  private params(page: number): Record<string, string | number> {
    return {
      from: this.from,
      to: this.to,
      username: this.username,
      action: this.action,
      page,
      pageSize: 100,
    };
  }

  async load(reset: boolean): Promise<void> {
    if (reset) {
      this.page.set(1);
      this.loading.set(true);
    } else {
      this.loadingMore.set(true);
    }
    try {
      const result = await this.api.get<AuditResponse>('/audit', this.params(this.page()));
      this.items.set(reset ? result.items : [...this.items(), ...result.items]);
      this.total.set(result.total);
      this.users.set(result.filters.users);
      this.actions.set(result.filters.actions);
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }

  async loadMore(): Promise<void> {
    this.page.update((value) => value + 1);
    await this.load(false);
  }

  async exportCsv(): Promise<void> {
    if (this.exporting()) {
      return;
    }
    this.exporting.set(true);
    try {
      const blob = await this.api.getBlob('/audit/export', {
        from: this.from,
        to: this.to,
        username: this.username,
        action: this.action,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `AuditLog_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      await this.ui.toast('CSV 已匯出。');
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    } finally {
      this.exporting.set(false);
    }
  }
}
