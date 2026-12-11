import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  IonToggle,
} from '@ionic/angular/standalone';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { RoleTier, User } from '../core/models';
import { dateTimeText, hours, roleShort } from '../core/format';
import { PageHeaderComponent } from '../shared/page-header.component';
import { UiService } from '../shared/ui.service';

interface UserForm {
  id: number;
  username: string;
  fullName: string;
  role: RoleTier;
  post: string;
  section: string;
  officePhone: string;
  isActive: boolean;
  password: string;
  password2: string;
}

@Component({
  selector: 'app-users',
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
    IonToggle,
    IonSpinner,
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    PageHeaderComponent,
  ],
  template: `
    <app-page-header title="使用者管理" subtitle="新增、編輯、停用帳戶及重設密碼"></app-page-header>

    <ion-content class="page-content">
      <div class="page">
        <section class="card">
          <div class="card-head">
            <div>
              <h3>職員帳戶</h3>
              <div class="sub">{{ items().length }} 個帳戶 · 只有經理可以管理</div>
            </div>
            <div class="head-actions">
              <ion-button class="btn" fill="outline" (click)="load()">
                <ion-icon slot="start" name="refresh-outline"></ion-icon>
                重新載入
              </ion-button>
              <ion-button class="btn" fill="solid" (click)="openNew()">
                <ion-icon slot="start" name="person-add-outline"></ion-icon>
                新增使用者
              </ion-button>
            </div>
          </div>

          @if (loading()) {
            <div class="loading-row">
              <ion-spinner name="crescent"></ion-spinner>
              載入使用者…
            </div>
          } @else {
            <div class="table-wrap">
              <table class="data-table users-table">
                <thead>
                  <tr>
                    <th>使用者</th>
                    <th>角色</th>
                    <th>職位 / 部門</th>
                    <th class="num">結餘</th>
                    <th>最後登入</th>
                    <th>狀態</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (user of items(); track user.id) {
                    <tr [class.inactive]="!user.isActive">
                      <td>
                        <div class="user-cell">
                          <div class="avatar">{{ user.fullName.slice(-2) }}</div>
                          <div>
                            <div class="uname">
                              {{ user.fullName }}
                              @if (user.id === auth.user()?.id) {
                                <span class="pill neutral">你</span>
                              }
                            </div>
                            <div class="login">{{ user.username }}</div>
                          </div>
                        </div>
                      </td>
                      <td><span class="pill" [class]="roleClass(user.role)">{{ roleShort(user.role) }}</span></td>
                      <td>
                        <div class="post">{{ user.post }}</div>
                        <div class="section">{{ user.section }}</div>
                      </td>
                      <td class="num strong">{{ hours(user.balance?.balance ?? 0) }}</td>
                      <td class="muted small">{{ dateTimeText(user.lastLogin) }}</td>
                      <td>
                        @if (user.isActive) {
                          <span class="status on"><i></i>啟用</span>
                        } @else {
                          <span class="status off"><i></i>停用</span>
                        }
                      </td>
                      <td class="row-actions">
                        <button type="button" class="icon-action" title="編輯" (click)="openEdit(user)">
                          <ion-icon name="create-outline"></ion-icon>
                        </button>
                        <button type="button" class="icon-action" title="重設密碼" (click)="resetPassword(user)">
                          <ion-icon name="key-outline"></ion-icon>
                        </button>
                        <button
                          type="button"
                          class="icon-action"
                          [class.danger]="user.isActive"
                          [title]="user.isActive ? '停用' : '啟用'"
                          [disabled]="user.id === auth.user()?.id"
                          (click)="toggle(user)"
                        >
                          <ion-icon [name]="user.isActive ? 'lock-closed-outline' : 'checkmark-circle-outline'"></ion-icon>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <div class="note">
          <ion-icon name="shield-checkmark-outline"></ion-icon>
          密碼以 bcrypt 儲存，系統內無法看到原密碼；忘記密碼時請用「重設密碼」。
          系統必須保留最少一位啟用中的經理。
        </div>
      </div>
    </ion-content>

    <ion-modal [isOpen]="modalOpen()" (didDismiss)="closeModal()" [initialBreakpoint]="0.94" [breakpoints]="[0, 0.94]">
      <ng-template>
        <ion-header class="modal-head">
          <ion-toolbar>
            <ion-title>{{ form.id === 0 ? '新增使用者' : '編輯使用者' }}</ion-title>
            <ion-buttons slot="end">
              <ion-button (click)="closeModal()">
                <ion-icon slot="icon-only" name="close-outline"></ion-icon>
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="modal-content">
          <div class="form-body">
            <div class="form-grid">
              <div class="field">
                <label>使用者名稱 Username <span class="req">*</span></label>
                <ion-input [(ngModel)]="form.username" fill="outline" autocapitalize="none"></ion-input>
                <span class="help">3–50 個英文字母、數字、點、底線或連字號。</span>
              </div>
              <div class="field">
                <label>姓名 Full Name <span class="req">*</span></label>
                <ion-input [(ngModel)]="form.fullName" fill="outline"></ion-input>
              </div>
              <div class="field">
                <label>角色 Role Tier <span class="req">*</span></label>
                <ion-select [(ngModel)]="form.role" interface="popover">
                  @for (role of roles; track role) {
                    <ion-select-option [value]="role">{{ role }}</ion-select-option>
                  }
                </ion-select>
              </div>
              <div class="field">
                <label>職位編號 Post</label>
                <ion-input [(ngModel)]="form.post" fill="outline" placeholder="例如：POST003"></ion-input>
              </div>
              <div class="field">
                <label>部門 Section</label>
                <ion-input [(ngModel)]="form.section" fill="outline"></ion-input>
              </div>
              <div class="field">
                <label>電話 Phone</label>
                <ion-input [(ngModel)]="form.officePhone" fill="outline"></ion-input>
              </div>
            </div>

            <div class="active-row">
              <div>
                <b>帳戶有效 Active</b>
                <span>停用後該使用者不能登入，但紀錄會保留。</span>
              </div>
              <ion-toggle [(ngModel)]="form.isActive" [disabled]="form.id === auth.user()?.id"></ion-toggle>
            </div>

            <hr class="sep" />

            <div class="pwd-head">
              <b>{{ form.id === 0 ? '設定密碼' : '重設密碼（留空表示不變）' }}</b>
              <span>最少 {{ auth.settings()?.minPasswordLength || 8 }} 個字元，需包含字母及數字。</span>
            </div>
            <div class="form-grid">
              <div class="field">
                <label>密碼 Password</label>
                <ion-input type="password" [(ngModel)]="form.password" fill="outline"></ion-input>
              </div>
              <div class="field">
                <label>確認密碼 Confirm</label>
                <ion-input type="password" [(ngModel)]="form.password2" fill="outline"></ion-input>
              </div>
            </div>

            @if (formError()) {
              <div class="error-box">
                <ion-icon name="alert-circle-outline"></ion-icon>
                {{ formError() }}
              </div>
            }

            <div class="modal-actions">
              <ion-button class="btn" fill="solid" [disabled]="saving()" (click)="save()">
                <ion-spinner *ngIf="saving()" name="crescent" slot="start"></ion-spinner>
                儲存
              </ion-button>
              <ion-button class="btn" fill="clear" (click)="closeModal()">取消</ion-button>
            </div>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [
    `
      .page-content {
        --background: #f3f6fa;
      }

      .head-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .head-actions .btn {
        --border-radius: 9px;
        height: 38px;
        font-size: 12px;
        margin: 0;
      }

      .users-table .inactive {
        opacity: 0.62;
      }

      .user-cell {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .avatar {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: #eef3f9;
        color: #1f3864;
        display: grid;
        place-items: center;
        font-size: 10.5px;
        font-weight: 700;
        flex: none;
      }

      .uname {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 650;
        color: #26364e;
      }

      .uname .pill {
        font-size: 9px;
        padding: 1px 6px;
      }

      .login {
        font-size: 10.5px;
        color: #8794a8;
        margin-top: 1px;
      }

      .post {
        font-size: 12px;
        color: #4f6078;
      }

      .section {
        font-size: 10.5px;
        color: #8794a8;
      }

      .pill.mgr {
        background: #eaf0f8;
        color: #1f3864;
      }

      .pill.senior {
        background: #e6f6f2;
        color: #0f766e;
      }

      .pill.officer {
        background: #e8f1fb;
        color: #2e75b6;
      }

      .pill.clerk {
        background: #eef2f7;
        color: #5c6b82;
      }

      .status {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        font-weight: 600;
      }

      .status i {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        display: inline-block;
      }

      .status.on {
        color: #12805a;
      }

      .status.on i {
        background: #12a06a;
        box-shadow: 0 0 0 3px rgba(18, 160, 106, 0.12);
      }

      .status.off {
        color: #9aa7ba;
      }

      .status.off i {
        background: #c2ccda;
      }

      .row-actions {
        text-align: right;
        white-space: nowrap;
      }

      .icon-action {
        border: 0;
        background: transparent;
        color: #6b7d96;
        font-size: 17px;
        padding: 5px 6px;
        border-radius: 7px;
        cursor: pointer;
      }

      .icon-action:hover {
        background: #eef3f9;
        color: #1f3864;
      }

      .icon-action.danger:hover {
        background: #fdecea;
        color: #c2413b;
      }

      .icon-action:disabled {
        opacity: 0.3;
        cursor: not-allowed;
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

      .modal-head ion-toolbar {
        --background: #fff;
      }

      .modal-content {
        --background: #fff;
      }

      .form-body {
        padding: 20px 22px 30px;
      }

      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px 16px;
      }

      .field label {
        display: block;
        font-size: 11.5px;
        font-weight: 650;
        color: #6b7d96;
        margin-bottom: 5px;
      }

      .field .help {
        display: block;
        font-size: 10.5px;
        color: #9aa7ba;
        margin-top: 3px;
      }

      .req {
        color: #c2413b;
      }

      .active-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        margin-top: 18px;
        padding: 12px 14px;
        border-radius: 11px;
        background: #f6f9fd;
        border: 1px solid #e4ecf5;
      }

      .active-row b {
        display: block;
        font-size: 12.5px;
        color: #26364e;
      }

      .active-row span {
        display: block;
        font-size: 10.5px;
        color: #8794a8;
        margin-top: 1px;
      }

      .pwd-head {
        margin-bottom: 12px;
      }

      .pwd-head b {
        display: block;
        font-size: 13px;
        color: #16324f;
      }

      .pwd-head span {
        display: block;
        font-size: 10.5px;
        color: #8794a8;
        margin-top: 2px;
      }

      .error-box {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 14px;
        padding: 9px 12px;
        border-radius: 9px;
        background: #fdecea;
        border: 1px solid #f6cfcb;
        color: #a93a34;
        font-size: 12px;
      }

      .modal-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }

      .modal-actions .btn {
        --border-radius: 10px;
        height: 42px;
        margin: 0;
      }

      @media (max-width: 640px) {
        .form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class UsersPage {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);

  readonly hours = hours;
  readonly roleShort = roleShort;
  readonly dateTimeText = dateTimeText;

  readonly items = signal<User[]>([]);
  readonly loading = signal(true);
  readonly modalOpen = signal(false);
  readonly formError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly roles: RoleTier[] = ['Mgr', 'Senior Officer', 'Officer', 'Clerk'];

  form: UserForm = this.emptyForm();

  constructor() {
    void this.load();
  }

  private emptyForm(): UserForm {
    return {
      id: 0,
      username: '',
      fullName: '',
      role: 'Officer',
      post: '',
      section: '',
      officePhone: '',
      isActive: true,
      password: '',
      password2: '',
    };
  }

  roleClass(role: string): string {
    switch (role) {
      case 'Mgr':
        return 'mgr';
      case 'Senior Officer':
        return 'senior';
      case 'Officer':
        return 'officer';
      default:
        return 'clerk';
    }
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.api.get<{ items: User[] }>('/users');
      this.items.set(response.items);
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    } finally {
      this.loading.set(false);
    }
  }

  openNew(): void {
    this.form = this.emptyForm();
    this.formError.set(null);
    this.modalOpen.set(true);
  }

  openEdit(user: User): void {
    this.form = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      post: user.post,
      section: user.section,
      officePhone: user.officePhone,
      isActive: user.isActive,
      password: '',
      password2: '',
    };
    this.formError.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.formError.set(null);

    if (!this.form.username.trim()) {
      this.formError.set('請輸入使用者名稱。');
      return;
    }
    if (!this.form.fullName.trim()) {
      this.formError.set('請輸入姓名。');
      return;
    }
    if (this.form.password !== this.form.password2) {
      this.formError.set('兩次輸入的密碼不一致。');
      return;
    }
    if (this.form.id === 0 && !this.form.password) {
      this.formError.set('新使用者必須設定密碼。');
      return;
    }

    this.saving.set(true);
    try {
      const payload = {
        username: this.form.username.trim(),
        fullName: this.form.fullName.trim(),
        role: this.form.role,
        post: this.form.post,
        section: this.form.section,
        officePhone: this.form.officePhone,
        isActive: this.form.isActive,
        password: this.form.password || undefined,
      };

      if (this.form.id === 0) {
        await this.api.post('/users', payload);
        await this.ui.toast('使用者已新增。');
      } else {
        await this.api.put(`/users/${this.form.id}`, payload);
        await this.ui.toast('使用者資料已儲存。');
      }

      this.closeModal();
      await this.load();
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async toggle(user: User): Promise<void> {
    const ok = await this.ui.confirm({
      header: user.isActive ? '停用帳戶' : '啟用帳戶',
      message: user.isActive
        ? `確定要停用「${user.fullName}」的帳戶嗎？停用後不能登入。`
        : `確定要重新啟用「${user.fullName}」的帳戶嗎？`,
      confirmText: user.isActive ? '停用' : '啟用',
      danger: user.isActive,
    });
    if (!ok) {
      return;
    }
    try {
      const result = await this.api.post<{ message: string }>(`/users/${user.id}/toggle`);
      await this.ui.toast(result.message);
      await this.load();
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    }
  }

  async resetPassword(user: User): Promise<void> {
    const password = await this.ui.prompt({
      header: `重設「${user.fullName}」的密碼`,
      message: `最少 ${this.auth.settings()?.minPasswordLength || 8} 個字元，需包含字母及數字。`,
      label: '新密碼',
      inputType: 'password',
      confirmText: '重設',
    });
    if (password === null) {
      return;
    }
    if (!password) {
      await this.ui.toast('請輸入新密碼。', 'warning');
      return;
    }
    try {
      const result = await this.api.post<{ message: string }>(`/users/${user.id}/reset-password`, {
        newPassword: password,
      });
      await this.ui.toast(result.message || '密碼已重設。');
    } catch (error) {
      await this.ui.toast(errorMessage(error), 'danger');
    }
  }
}
