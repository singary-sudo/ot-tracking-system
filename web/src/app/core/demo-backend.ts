import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { DEMO_AUDIT, DEMO_CONFIG, DEMO_TRANSACTIONS, DEMO_USERS, DemoAuditSeed, DemoTxSeed, DemoUserSeed } from './demo-data';
import { getToken } from './session';

interface DemoUser extends DemoUserSeed {
  balance?: { opening: number; earned: number; used: number; balance: number };
}

type TxType = 'EARN' | 'USE' | 'OPENING_BAL';

interface DemoTx extends DemoTxSeed {
  type: TxType;
}

const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const ROLE_RANK: Record<string, number> = { Clerk: 1, Officer: 2, 'Senior Officer': 3, Mgr: 4 };

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function nowText(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function todayText(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function monthEnd(year: number, month: number): string {
  const day = new Date(year, month, 0).getDate();
  return `${year}-${pad(month)}-${pad(day)}`;
}

function roleLabel(role: string): string {
  switch (role) {
    case 'Mgr':
      return '經理 (Mgr)';
    case 'Senior Officer':
      return '高級主任 (Senior Officer)';
    case 'Officer':
      return '主任 (Officer)';
    case 'Clerk':
      return '文員 (Clerk)';
    default:
      return role;
  }
}

function roleShort(role: string): string {
  switch (role) {
    case 'Mgr':
      return '經理';
    case 'Senior Officer':
      return '高級主任';
    case 'Officer':
      return '主任';
    case 'Clerk':
      return '文員';
    default:
      return role;
  }
}

function hours(value: number): string {
  return value.toFixed(2);
}

function clock(value: string): string {
  const m = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '09:00';
  return `${pad(Math.min(23, Number(m[1])))}:${pad(Math.min(59, Number(m[2])))}`;
}

function addHours(clockText: string, amount: number): string {
  const [h, m] = clockText.split(':').map(Number);
  let total = Math.round(h * 60 + m + amount * 60) % 1440;
  if (total < 0) total += 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function csvCell(value: string | number): string {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * In-browser API used by the static Cloudflare demo build.
 *
 * The real application talks to the PHP/MySQL API. For the public portfolio
 * demo we keep the exact same endpoints and data model, but run everything in
 * memory (resetting on page reload). Passwords are the published demo ones.
 */
@Injectable({ providedIn: 'root' })
export class DemoBackend {
  private users: DemoUser[] = clone(DEMO_USERS);
  private transactions: DemoTx[] = clone(DEMO_TRANSACTIONS);
  private audit: DemoAuditSeed[] = clone(DEMO_AUDIT);
  private config: Record<string, string> = clone(DEMO_CONFIG);
  private adminPassword = 'admin123';
  private nextUserId = 100;
  private nextTxId = 100;
  private nextAuditId = 1000;

  async handle<T>(
    method: string,
    path: string,
    params?: Record<string, string | number | boolean | null | undefined>,
    body?: unknown,
    headers?: Record<string, string>
  ): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, 70));
    const value = await this.route(method.toUpperCase(), path, params ?? {}, body, headers ?? {});
    return value as T;
  }

  async download(
    path: string,
    params?: Record<string, string | number | boolean | null | undefined>,
    headers?: Record<string, string>
  ): Promise<Blob> {
    await new Promise((resolve) => setTimeout(resolve, 70));
    this.route('GET', path, params ?? {}, undefined, headers ?? {});
    const rows = this.filteredAudit(params ?? {});
    const lines = ['\ufeffID,日期時間,用戶,動作,詳情,IP'];
    for (const row of rows) {
      lines.push([row.id, row.date, row.username, row.action, row.detail, row.ip].map(csvCell).join(','));
    }
    return new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  // -----------------------------------------------------------------
  // Routing
  // -----------------------------------------------------------------
  private route(
    method: string,
    path: string,
    params: Record<string, unknown>,
    body: unknown,
    headers: Record<string, string>
  ): unknown {
    const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
    const segments = clean.split('/').filter(Boolean);
    const data = (body ?? {}) as Record<string, unknown>;

    if (method === 'GET' && clean === '/health') {
      return {
        ok: true,
        service: 'ot-tracking-demo',
        version: this.config.AppVersion ?? '2.0.0',
        php: 'demo',
        database: 'in-browser',
        serverTime: new Date().toISOString(),
        timezone: 'Asia/Hong_Kong',
      };
    }

    if (method === 'POST' && clean === '/auth/login') {
      return this.login(data);
    }

    const user = this.requireUser();

    if (method === 'GET' && clean === '/meta') {
      return this.meta(user);
    }
    if (method === 'GET' && clean === '/auth/me') {
      return { ok: true, user: this.publicUser(user), totals: this.totals(user.id) };
    }
    if (method === 'POST' && clean === '/auth/logout') {
      this.log('LOGOUT', '', user);
      return { ok: true };
    }
    if (method === 'POST' && clean === '/auth/change-password') {
      const oldPassword = String(data['oldPassword'] ?? '');
      const newPassword = String(data['newPassword'] ?? '');
      if (user.password !== oldPassword) {
        this.fail(422, 'invalid_password', '現有密碼不正確。');
      }
      const strength = this.passwordError(newPassword);
      if (strength) {
        this.fail(422, 'weak_password', strength);
      }
      user.password = newPassword;
      this.log('PWD_CHANGE', 'self', user);
      return { ok: true, message: '密碼已更新。' };
    }

    if (method === 'GET' && clean === '/balances') {
      return this.balances(user);
    }
    if (method === 'GET' && clean === '/summary/monthly') {
      return this.summary(user, params, 'monthly');
    }
    if (method === 'GET' && clean === '/summary/yearly') {
      return this.summary(user, params, 'yearly');
    }

    if (method === 'GET' && clean === '/transactions') {
      return this.transactionList(user, params);
    }
    if (method === 'POST' && clean === '/transactions') {
      return this.createTransaction(user, data);
    }
    if (method === 'DELETE' && segments[0] === 'transactions' && segments[1]) {
      return this.deleteTransaction(user, Number(segments[1]));
    }

    if (method === 'GET' && clean === '/reports/monthly') {
      return { ok: true, report: this.monthlyReport(user, params) };
    }
    if (method === 'GET' && clean === '/reports/yearly') {
      return { ok: true, report: this.yearlyReport(user, params) };
    }
    if (method === 'GET' && clean === '/reports/balance') {
      return { ok: true, report: this.balanceReport(user) };
    }
    if (method === 'GET' && segments[0] === 'reports' && segments[1] === 'ot-application' && segments[2]) {
      return { ok: true, report: this.otApplication(user, Number(segments[2])) };
    }
    if (method === 'GET' && segments[0] === 'reports' && segments[1] === 'toil' && segments[2]) {
      return { ok: true, report: this.toil(user, Number(segments[2])) };
    }

    if (method === 'POST' && clean === '/admin/verify-password') {
      if (String(data['password'] ?? '') !== this.adminPassword) {
        this.log('ADMIN_PWD_FAIL', 'opening balance attempt', user);
        this.fail(401, 'invalid_admin_password', '管理密碼不正確，操作已取消。');
      }
      this.log('ADMIN_PWD_OK', 'opening balance unlocked', user);
      return { ok: true, message: '管理密碼正確。' };
    }
    if (method === 'GET' && clean === '/opening-balances') {
      this.requireAdmin(headers, user);
      return { ok: true, items: this.openingBalances() };
    }
    if (method === 'PUT' && segments[0] === 'opening-balances' && segments[1]) {
      this.requireAdmin(headers, user);
      return this.setOpeningBalance(user, Number(segments[1]), data);
    }

    if (method === 'GET' && clean === '/users') {
      this.requireManager(user);
      return { ok: true, items: this.listUsers() };
    }
    if (method === 'POST' && clean === '/users') {
      this.requireManager(user);
      return this.createUser(user, data);
    }
    if (method === 'GET' && segments[0] === 'users' && segments[1] && segments.length === 2) {
      this.requireManager(user);
      return { ok: true, user: this.publicUser(this.findUser(Number(segments[1]))) };
    }
    if (method === 'PUT' && segments[0] === 'users' && segments[1] && segments.length === 2) {
      this.requireManager(user);
      return this.updateUser(user, Number(segments[1]), data);
    }
    if (method === 'POST' && segments[0] === 'users' && segments[2] === 'toggle') {
      this.requireManager(user);
      return this.toggleUser(user, Number(segments[1]));
    }
    if (method === 'POST' && segments[0] === 'users' && segments[2] === 'reset-password') {
      this.requireManager(user);
      return this.resetPassword(user, Number(segments[1]), data);
    }

    if (method === 'GET' && clean === '/audit') {
      this.requireManager(user);
      return this.auditPage(params);
    }
    if (method === 'GET' && clean === '/audit/export') {
      this.requireManager(user);
      return { ok: true };
    }

    if (method === 'GET' && clean === '/config') {
      this.requireManager(user);
      return { ok: true, settings: this.settings(), adminPasswordSet: true };
    }
    if (method === 'PUT' && clean === '/config') {
      this.requireManager(user);
      return this.saveConfig(user, data);
    }

    this.fail(404, 'not_found', '找不到 API 路徑：' + clean);
  }

  // -----------------------------------------------------------------
  // Auth / meta
  // -----------------------------------------------------------------
  private login(data: Record<string, unknown>): unknown {
    const username = String(data['username'] ?? '').trim();
    const password = String(data['password'] ?? '');
    const user = this.users.find((item) => item.username.toLowerCase() === username.toLowerCase());
    if (!user || user.password !== password) {
      this.log('LOGIN_FAIL', 'bad credentials', null, username);
      this.fail(401, 'invalid_credentials', '使用者名稱或密碼不正確。');
    }
    if (!user.isActive) {
      this.fail(403, 'account_inactive', '此帳戶已停用，請聯絡經理。');
    }
    user.lastLogin = nowText();
    this.log('LOGIN_OK', 'role=' + user.role, user);
    return {
      ok: true,
      token: 'demo.' + user.id,
      expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      user: this.publicUser(user),
    };
  }

  private meta(user: DemoUser): unknown {
    const canViewAll = this.canViewAll(user);
    const years = Array.from(
      new Set(
        this.transactions
          .filter((tx) => tx.date !== '1900-01-01')
          .map((tx) => Number(tx.date.slice(0, 4)))
          .filter((year) => year >= 2000)
      )
    );
    const currentYear = new Date().getFullYear();
    if (!years.includes(currentYear)) years.push(currentYear);
    years.sort((a, b) => b - a);

    const employees = this.users
      .filter((item) => item.isActive)
      .map((item) => ({
        id: item.id,
        username: item.username,
        fullName: item.fullName,
        role: item.role,
        post: item.post,
        section: item.section,
      }));

    return {
      ok: true,
      user: this.publicUser(user),
      settings: this.settings(),
      canViewAll,
      isManager: user.role === 'Mgr',
      employees: canViewAll ? employees : employees.filter((item) => item.id === user.id),
      years,
      roles: ['Mgr', 'Senior Officer', 'Officer', 'Clerk'],
      adminPasswordSet: true,
    };
  }

  private publicUser(user: DemoUser): Record<string, unknown> {
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      post: user.post,
      section: user.section,
      officePhone: user.officePhone,
      isActive: user.isActive,
      mustChangePwd: false,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      balance: this.totals(user.id),
    };
  }

  private settings(): Record<string, unknown> {
    return {
      orgName: this.config.OrgName,
      orgSection: this.config.OrgSection,
      reportTitle: this.config.ReportTitle,
      minPasswordLength: Number(this.config.MinPasswordLength ?? 8),
      normalFrom: this.config.NormalFrom ?? '09:00',
      normalTo: this.config.NormalTo ?? '17:00',
      appVersion: this.config.AppVersion ?? '2.0.0',
      sessionDateFormat: 'yyyy-mm-dd',
    };
  }

  // -----------------------------------------------------------------
  // Calculations
  // -----------------------------------------------------------------
  private signedFor(tx: DemoTx): number {
    return tx.type === 'USE' ? -tx.hours : tx.hours;
  }

  private totals(userId: number): { opening: number; earned: number; used: number; balance: number } {
    let opening = 0;
    let earned = 0;
    let used = 0;
    for (const tx of this.transactions) {
      if (tx.userId !== userId) continue;
      if (tx.type === 'OPENING_BAL') opening += tx.hours;
      if (tx.type === 'EARN') earned += tx.hours;
      if (tx.type === 'USE') used += tx.hours;
    }
    return {
      opening: round(opening),
      earned: round(earned),
      used: round(used),
      balance: round(opening + earned - used),
    };
  }

  private balanceBefore(userId: number, date: string): number {
    return round(
      this.transactions
        .filter((tx) => tx.userId === userId && tx.date < date)
        .reduce((sum, tx) => sum + this.signedFor(tx), 0)
    );
  }

  private balanceUpTo(userId: number, date: string): number {
    return round(
      this.transactions
        .filter((tx) => tx.userId === userId && tx.date <= date)
        .reduce((sum, tx) => sum + this.signedFor(tx), 0)
    );
  }

  private balanceBeforeTransaction(userId: number, date: string, id: number): number {
    return round(
      this.transactions
        .filter((tx) => tx.userId === userId && (tx.date < date || (tx.date === date && tx.id < id)))
        .reduce((sum, tx) => sum + this.signedFor(tx), 0)
    );
  }

  private sumType(userId: number, type: TxType, from: string, to: string): number {
    return round(
      this.transactions
        .filter((tx) => tx.userId === userId && tx.type === type && tx.date >= from && tx.date <= to)
        .reduce((sum, tx) => sum + tx.hours, 0)
    );
  }

  // -----------------------------------------------------------------
  // Balances and summaries
  // -----------------------------------------------------------------
  private balances(user: DemoUser): unknown {
    const rows = this.users
      .filter((item) => this.canViewAll(user) || item.id === user.id)
      .map((item) => {
        const t = this.totals(item.id);
        return {
          userId: item.id,
          username: item.username,
          fullName: item.fullName,
          role: item.role,
          post: item.post,
          section: item.section,
          officePhone: item.officePhone,
          isActive: item.isActive,
          openingHours: t.opening,
          earnedHours: t.earned,
          usedHours: t.used,
          balanceHours: t.balance,
        };
      });
    const total = round(rows.filter((row) => row.isActive).reduce((sum, row) => sum + row.balanceHours, 0));
    return { ok: true, canViewAll: this.canViewAll(user), rows, total, asOf: nowText().slice(0, 16) };
  }

  private summary(user: DemoUser, params: Record<string, unknown>, kind: 'monthly' | 'yearly'): unknown {
    const year = Number(params['year'] ?? new Date().getFullYear());
    const month = kind === 'monthly' ? Number(params['month'] ?? new Date().getMonth() + 1) : 0;
    const start = kind === 'monthly' ? `${year}-${pad(month)}-01` : `${year}-01-01`;
    const end = kind === 'monthly' ? monthEnd(year, month) : `${year}-12-31`;
    let targetId = Number(params['userId'] ?? 0);
    if (!this.canViewAll(user)) targetId = user.id;

    let rows = this.users
      .filter((item) => item.isActive)
      .map((item) => ({
        userId: item.id,
        username: item.username,
        fullName: item.fullName,
        role: item.role,
        post: item.post,
        section: item.section,
        openingHours: this.balanceBefore(item.id, start),
        earnedHours: this.sumType(item.id, 'EARN', start, end),
        usedHours: this.sumType(item.id, 'USE', start, end),
        closingHours: this.balanceUpTo(item.id, end),
      }));
    if (targetId > 0) rows = rows.filter((row) => row.userId === targetId);

    const totals = rows.reduce(
      (acc, row) => ({
        opening: acc.opening + row.openingHours,
        earned: acc.earned + row.earnedHours,
        used: acc.used + row.usedHours,
        closing: acc.closing + row.closingHours,
      }),
      { opening: 0, earned: 0, used: 0, closing: 0 }
    );
    return {
      ok: true,
      period: { year, month, start, end },
      rows,
      totals: {
        opening: round(totals.opening),
        earned: round(totals.earned),
        used: round(totals.used),
        closing: round(totals.closing),
      },
    };
  }

  // -----------------------------------------------------------------
  // Transactions
  // -----------------------------------------------------------------
  private mapTx(tx: DemoTx): Record<string, unknown> {
    const user = this.findUser(tx.userId);
    return {
      id: tx.id,
      userId: tx.userId,
      fullName: user.fullName,
      username: user.username,
      role: user.role,
      date: tx.date,
      type: tx.type,
      typeText: this.typeText(tx.type),
      hours: tx.hours,
      signed: round(this.signedFor(tx)),
      remarks: tx.remarks,
      sourceDoc: tx.sourceDoc,
      createdBy: tx.createdBy,
      createdAt: tx.createdAt ?? '',
    };
  }

  private transactionList(user: DemoUser, params: Record<string, unknown>): unknown {
    const page = Math.max(1, Number(params['page'] ?? 1));
    const pageSize = Math.min(500, Math.max(10, Number(params['pageSize'] ?? 100)));
    const year = Number(params['year'] ?? 0);
    const month = Number(params['month'] ?? 0);
    let targetId = Number(params['userId'] ?? 0);
    if (!this.canViewAll(user)) targetId = user.id;
    const type = String(params['type'] ?? '');
    const role = String(params['role'] ?? '');
    const q = String(params['q'] ?? '').toLowerCase().trim();

    let rows = this.transactions.slice();
    if (targetId > 0) rows = rows.filter((tx) => tx.userId === targetId);
    if (year > 0) rows = rows.filter((tx) => Number(tx.date.slice(0, 4)) === year);
    if (month > 0) rows = rows.filter((tx) => Number(tx.date.slice(5, 7)) === month);
    if (type) rows = rows.filter((tx) => tx.type === type);
    if (role && this.canViewAll(user)) rows = rows.filter((tx) => this.findUser(tx.userId).role === role);
    if (q) {
      rows = rows.filter((tx) => {
        const owner = this.findUser(tx.userId);
        return [tx.remarks, tx.sourceDoc, owner.fullName, owner.username].some((value) =>
          value.toLowerCase().includes(q)
        );
      });
    }

    const total = rows.length;
    const summary = {
      count: total,
      openingHours: round(rows.filter((tx) => tx.type === 'OPENING_BAL').reduce((s, tx) => s + tx.hours, 0)),
      earnedHours: round(rows.filter((tx) => tx.type === 'EARN').reduce((s, tx) => s + tx.hours, 0)),
      usedHours: round(rows.filter((tx) => tx.type === 'USE').reduce((s, tx) => s + tx.hours, 0)),
      netHours: round(rows.reduce((s, tx) => s + this.signedFor(tx), 0)),
    };

    rows.sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
    const items = rows.slice((page - 1) * pageSize, page * pageSize).map((tx) => this.mapTx(tx));
    return { ok: true, items, page, pageSize, total, summary };
  }

  private createTransaction(user: DemoUser, data: Record<string, unknown>): unknown {
    const targetId = Number(data['userId'] ?? user.id) || user.id;
    if (!this.canViewAll(user) && targetId !== user.id) {
      this.fail(403, 'forbidden', '你只可以記錄自己的超時工作／補假。');
    }
    const target = this.findUser(targetId);
    if (!target.isActive) this.fail(422, 'inactive_user', '該職員的帳戶已停用，不能新增紀錄。');
    const date = String(data['transDate'] ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) this.fail(422, 'invalid_date', '請輸入有效日期。');
    const type = String(data['transType'] ?? '');
    if (type !== 'EARN' && type !== 'USE') this.fail(422, 'invalid_input', '交易類別不正確。');
    const amount = Number(data['hours']);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 60) {
      this.fail(422, 'invalid_hours', '請輸入有效的時數（0.5–60 小時）。');
    }
    if (Math.abs(amount * 2 - Math.round(amount * 2)) > 0.00001) {
      this.fail(422, 'invalid_hours', '時數必須以 30 分鐘（0.5 小時）為單位。');
    }
    if (type === 'EARN') {
      const month = date.slice(0, 7);
      const already = round(
        this.transactions
          .filter((tx) => tx.userId === targetId && tx.type === 'EARN' && tx.date.startsWith(month))
          .reduce((sum, tx) => sum + tx.hours, 0)
      );
      if (round(already + amount) > 60) {
        this.fail(
          422,
          'monthly_ot_cap',
          `本月超時工作已達 60 小時上限，尚餘 ${hours(Math.max(0, 60 - already))} 小時，不能儲存。經理亦不能超額。`
        );
      }
    }
    const tx: DemoTx = {
      id: this.nextTxId++,
      userId: targetId,
      date,
      type: type as TxType,
      hours: round(amount),
      remarks: String(data['remarks'] ?? ''),
      sourceDoc: String(data['sourceDoc'] ?? ''),
      createdBy: user.username,
      createdAt: nowText(),
    };
    this.transactions.push(tx);
    this.log('OT_' + type, `UserID=${targetId}; hours=${hours(tx.hours)}; date=${date}`, user);
    return {
      ok: true,
      item: this.mapTx(tx),
      balance: this.totals(targetId).balance,
      suggestForm: type === 'EARN' ? 'ot-application' : 'toil',
      message: `已儲存：${type === 'EARN' ? '超時工作 (+)' : '補假使用 (-)'} ${hours(tx.hours)} 小時。`,
    };
  }

  private deleteTransaction(user: DemoUser, id: number): unknown {
    this.requireManager(user);
    const tx = this.transactions.find((item) => item.id === id);
    if (!tx) this.fail(404, 'not_found', '找不到該紀錄。');
    if (tx.type === 'OPENING_BAL') {
      this.fail(422, 'protected_record', '期初結餘請在「期初結餘」頁面修改，不能直接刪除。');
    }
    this.transactions = this.transactions.filter((item) => item.id !== id);
    this.log('OT_DELETE', `TransID=${id}; user=${tx.userId}`, user);
    return { ok: true, message: '紀錄已刪除。', balance: this.totals(tx.userId).balance };
  }

  // -----------------------------------------------------------------
  // Reports
  // -----------------------------------------------------------------
  private header(user: DemoUser): Record<string, unknown> {
    return {
      orgName: this.config.OrgName,
      orgSection: this.config.OrgSection,
      printedBy: `${user.fullName}（${user.username}）`,
      printedOn: `列印日期 Printed：${nowText().slice(0, 16)}　列印者 Printed by：${user.fullName}（${user.username}）`,
      printedAt: new Date().toISOString(),
    };
  }

  private employeeLine(user: DemoUser): string {
    return `姓名：${user.fullName}　職位編號：${user.post}　部門：${user.section}　角色：${roleLabel(user.role)}`;
  }

  private signatures(): string[] {
    return ['職員簽署  Staff Signature', '覆核  Verified by (Senior Officer)', '批准  Approved by (Manager)'];
  }

  private periodLabel(year: number, month: number): string {
    if (month >= 1 && month <= 12) {
      return `${year} 年 ${MONTHS[month - 1]}（${pad(month)} 月）`;
    }
    return `${year} 年度`;
  }

  private monthlyReport(user: DemoUser, params: Record<string, unknown>): unknown {
    const year = Number(params['year'] ?? new Date().getFullYear());
    const month = Number(params['month'] ?? new Date().getMonth() + 1);
    const targetId = this.resolveReportUser(user, params);
    const employee = this.findUser(targetId);
    const start = `${year}-${pad(month)}-01`;
    const end = monthEnd(year, month);
    const opening = this.balanceBefore(targetId, start);
    const earned = this.sumType(targetId, 'EARN', start, end);
    const used = this.sumType(targetId, 'USE', start, end);
    const closing = this.balanceUpTo(targetId, end);

    const lines: Array<{
      id: number;
      date: string;
      type: string;
      typeText: string;
      hours: number;
      signed: number;
      remarks: string;
      sourceDoc: string;
    }> = this.transactions
      .filter(
        (tx) =>
          tx.userId === targetId &&
          tx.type !== 'OPENING_BAL' &&
          tx.date >= start &&
          tx.date <= end
      )
      .sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1))
      .map((tx) => ({
        id: tx.id,
        date: tx.date.split('-').reverse().join('/'),
        type: tx.type,
        typeText: this.typeText(tx.type),
        hours: tx.hours,
        signed: round(this.signedFor(tx)),
        remarks: tx.remarks,
        sourceDoc: tx.sourceDoc,
      }));
    if (lines.length === 0) {
      lines.push({
        id: 0,
        date: '',
        type: '',
        typeText: '',
        hours: 0,
        signed: 0,
        remarks: '（本期沒有交易紀錄 No transactions in this period）',
        sourceDoc: '',
      });
    }

    return {
      ...this.header(user),
      kind: 'monthly',
      title: this.config.ReportTitle,
      periodLabel: this.periodLabel(year, month),
      year,
      month,
      start,
      end,
      employeeLine: this.employeeLine(employee),
      cards: { opening, earned, used, closing },
      lines,
      summary: `本期合計： 超時工作 ${hours(earned)} 小時　補假 ${hours(used)} 小時　　期末結餘：${hours(closing)} 小時`,
      signatures: this.signatures(),
    };
  }

  private yearlyReport(user: DemoUser, params: Record<string, unknown>): unknown {
    const year = Number(params['year'] ?? new Date().getFullYear());
    const targetId = this.resolveReportUser(user, params);
    const employee = this.findUser(targetId);
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    const opening = this.balanceBefore(targetId, start);
    let earnedTotal = 0;
    let usedTotal = 0;
    const rows = [];
    for (let month = 1; month <= 12; month++) {
      const mStart = `${year}-${pad(month)}-01`;
      const mEnd = monthEnd(year, month);
      const earned = this.sumType(targetId, 'EARN', mStart, mEnd);
      const used = this.sumType(targetId, 'USE', mStart, mEnd);
      earnedTotal += earned;
      usedTotal += used;
      rows.push({
        month,
        label: MONTHS[month - 1],
        start: mStart,
        end: mEnd,
        earnedHours: earned,
        usedHours: used,
        closingHours: this.balanceUpTo(targetId, mEnd),
      });
    }
    const closing = this.balanceUpTo(targetId, end);
    return {
      ...this.header(user),
      kind: 'yearly',
      title: '年度超時工作補假結餘表',
      periodLabel: this.periodLabel(year, 0),
      year,
      start,
      end,
      employeeLine: this.employeeLine(employee),
      cards: { opening, earned: round(earnedTotal), used: round(usedTotal), closing },
      rows,
      totals: { earned: round(earnedTotal), used: round(usedTotal), closing },
      summary: `全年合計： 超時工作 ${hours(earnedTotal)} 小時　補假 ${hours(usedTotal)} 小時　　年終結餘：${hours(closing)} 小時`,
      signatures: this.signatures(),
    };
  }

  private balanceReport(user: DemoUser): unknown {
    const rows = this.users.map((item) => {
      const t = this.totals(item.id);
      return {
        userId: item.id,
        username: item.username,
        fullName: item.fullName,
        post: item.post,
        section: item.section,
        role: item.role,
        roleText: roleLabel(item.role),
        isActive: item.isActive,
        openingHours: t.opening,
        earnedHours: t.earned,
        usedHours: t.used,
        balanceHours: t.balance,
      };
    });
    const total = round(rows.reduce((sum, row) => sum + row.balanceHours, 0));
    return {
      ...this.header(user),
      kind: 'balance',
      title: '各職員超時補假結餘總表',
      rows,
      total,
      signatures: ['批准  Approved by (Manager)'],
    };
  }

  private otApplication(user: DemoUser, transId: number): unknown {
    const tx = this.findTx(transId);
    const employee = this.findUser(tx.userId);
    const isUse = tx.type === 'USE';
    const balanceBefore = this.balanceBeforeTransaction(tx.userId, tx.date, tx.id);
    const balanceAfter = round(balanceBefore + (isUse ? -tx.hours : tx.hours));
    const monthStart = tx.date.slice(0, 7) + '-01';
    const monthOt = this.sumType(tx.userId, 'EARN', monthStart, tx.date);
    const from = clock(this.config.NormalFrom ?? '09:00');
    const to = addHours(from, tx.hours);
    const weekday = new Date(tx.date + 'T00:00:00').getDay();
    const dateParts = tx.date.split('-');
    const dateText = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;

    return {
      ...this.header(user),
      kind: 'ot-application',
      transId,
      expectedType: 'EARN',
      actualType: tx.type,
      typeWarning: isUse ? '所選紀錄是補假使用（USE），OT 申請表通常用於超時工作（EARN）。' : null,
      employee: {
        id: employee.id,
        name: employee.fullName,
        post: employee.post,
        section: employee.section,
        phone: employee.officePhone,
        namePost: `${employee.fullName}  /  ${employee.post}`,
      },
      date: tx.date,
      dateText,
      hours: tx.hours,
      nature: tx.remarks,
      orderNo: tx.sourceDoc || String(tx.id).padStart(6, '0'),
      monthOt,
      balanceBefore,
      balanceAfter,
      normalFrom: from,
      normalTo: clock(this.config.NormalTo ?? '17:00'),
      from,
      to,
      weekdaySlot: weekday >= 1 && weekday <= 5 ? `from ${from} to ${to}` : '',
      saturdaySlot: weekday === 6 ? `from ${from} to ${to}` : '',
      sundaySlot: weekday === 0 ? `from ${from} to ${to}` : '',
      todayText: todayText(),
    };
  }

  private toil(user: DemoUser, transId: number): unknown {
    const tx = this.findTx(transId);
    const employee = this.findUser(tx.userId);
    const isUse = tx.type === 'USE';
    const balanceBefore = this.balanceBeforeTransaction(tx.userId, tx.date, tx.id);
    const balanceAfter = round(balanceBefore + (isUse ? -tx.hours : tx.hours));
    const from = clock(this.config.NormalFrom ?? '09:00');
    const to = addHours(from, tx.hours);
    const dateParts = tx.date.split('-');
    return {
      ...this.header(user),
      kind: 'toil',
      transId,
      expectedType: 'USE',
      actualType: tx.type,
      typeWarning: isUse ? null : '所選紀錄是超時工作（EARN），補假申請表通常用於補假使用（USE）。',
      employee: {
        id: employee.id,
        name: employee.fullName,
        post: employee.post,
        section: employee.section,
        phone: employee.officePhone,
      },
      orderNo: tx.sourceDoc || String(tx.id).padStart(6, '0'),
      date: tx.date,
      dateText: `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`,
      hours: tx.hours,
      from,
      to,
      normalFrom: from,
      normalTo: clock(this.config.NormalTo ?? '17:00'),
      balanceBefore,
      balanceAfter,
      remarks: tx.remarks,
    };
  }

  // -----------------------------------------------------------------
  // Opening balances
  // -----------------------------------------------------------------
  private openingBalances(): unknown[] {
    return this.users
      .filter((user) => user.isActive)
      .map((user) => ({
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        post: user.post,
        section: user.section,
        openingHours: this.totals(user.id).opening,
        currentHours: this.totals(user.id).balance,
      }));
  }

  private setOpeningBalance(user: DemoUser, id: number, data: Record<string, unknown>): unknown {
    const target = this.findUser(id);
    const amount = Number(data['hours']);
    if (!Number.isFinite(amount) || Math.abs(amount) > 10000) {
      this.fail(422, 'invalid_hours', '時數超出合理範圍（最多 10,000 小時）。');
    }
    const remarks = String(data['remarks'] ?? '');
    const old = this.totals(id).opening;
    this.transactions = this.transactions.filter((tx) => !(tx.userId === id && tx.type === 'OPENING_BAL'));
    if (Math.abs(amount) > 0.0001) {
      this.transactions.push({
        id: this.nextTxId++,
        userId: id,
        date: '1900-01-01',
        type: 'OPENING_BAL',
        hours: round(amount),
        remarks: '期初結餘：' + remarks,
        sourceDoc: '',
        createdBy: user.username,
        createdAt: nowText(),
      });
    }
    this.log('OPENING_BAL_SET', `UserID=${id}; old=${hours(old)}; new=${hours(amount)}`, user);
    return {
      ok: true,
      userId: id,
      openingHours: this.totals(target.id).opening,
      currentHours: this.totals(target.id).balance,
      message: '期初結餘已更新。',
    };
  }

  // -----------------------------------------------------------------
  // Users
  // -----------------------------------------------------------------
  private listUsers(): unknown[] {
    return this.users.map((user) => ({
      ...this.publicUser(user),
      remarks: null,
      balance: this.totals(user.id),
    }));
  }

  private createUser(actor: DemoUser, data: Record<string, unknown>): unknown {
    const username = String(data['username'] ?? '').trim();
    const fullName = String(data['fullName'] ?? '').trim();
    const role = String(data['role'] ?? 'Officer');
    const password = String(data['password'] ?? '');
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
      this.fail(422, 'invalid_username', '使用者名稱長度必須為 3–50 個字元（只限英文字母、數字、點、底線、連字號）。');
    }
    if (!fullName) this.fail(422, 'invalid_name', '請輸入姓名。');
    if (!['Mgr', 'Senior Officer', 'Officer', 'Clerk'].includes(role)) {
      this.fail(422, 'invalid_role', '角色不正確。');
    }
    if (this.users.some((item) => item.username.toLowerCase() === username.toLowerCase())) {
      this.fail(409, 'duplicate_username', '此使用者名稱已被使用。');
    }
    const error = this.passwordError(password);
    if (error) this.fail(422, 'weak_password', error);
    const user: DemoUser = {
      id: this.nextUserId++,
      username,
      fullName,
      password,
      role,
      post: String(data['post'] ?? ''),
      section: String(data['section'] ?? ''),
      officePhone: String(data['officePhone'] ?? ''),
      isActive: data['isActive'] !== false,
      lastLogin: null,
      createdAt: nowText(),
    };
    this.users.push(user);
    this.log('USER_ADD', `${username} / ${role}`, actor);
    return { ok: true, user: this.publicUser(user) };
  }

  private updateUser(actor: DemoUser, id: number, data: Record<string, unknown>): unknown {
    const user = this.findUser(id);
    const username = String(data['username'] ?? user.username).trim();
    const fullName = String(data['fullName'] ?? user.fullName).trim();
    const role = String(data['role'] ?? user.role);
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) {
      this.fail(422, 'invalid_username', '使用者名稱格式不正確。');
    }
    if (!fullName) this.fail(422, 'invalid_name', '請輸入姓名。');
    if (!['Mgr', 'Senior Officer', 'Officer', 'Clerk'].includes(role)) {
      this.fail(422, 'invalid_role', '角色不正確。');
    }
    if (this.users.some((item) => item.id !== id && item.username.toLowerCase() === username.toLowerCase())) {
      this.fail(409, 'duplicate_username', '此使用者名稱已被使用。');
    }
    const active = data['isActive'] !== false;
    if (id === actor.id && !active) this.fail(422, 'self_deactivate', '不可以停用自己的帳戶。');
    if (user.role === 'Mgr' && (!active || role !== 'Mgr')) {
      const others = this.users.filter((item) => item.id !== id && item.isActive && item.role === 'Mgr');
      if (others.length === 0) this.fail(422, 'last_manager', '系統必須保留最少一位啟用中的經理。');
    }
    user.username = username;
    user.fullName = fullName;
    user.role = role;
    user.post = String(data['post'] ?? user.post);
    user.section = String(data['section'] ?? user.section);
    user.officePhone = String(data['officePhone'] ?? user.officePhone);
    user.isActive = active;
    const password = String(data['password'] ?? '');
    if (password) {
      const error = this.passwordError(password);
      if (error) this.fail(422, 'weak_password', error);
      user.password = password;
      this.log('USER_PWD_RESET', username, actor);
    }
    this.log('USER_EDIT', `${username} / ${role}`, actor);
    return { ok: true, user: this.publicUser(user) };
  }

  private toggleUser(actor: DemoUser, id: number): unknown {
    const user = this.findUser(id);
    if (id === actor.id) this.fail(422, 'self_deactivate', '不可以停用自己的帳戶。');
    if (user.isActive && user.role === 'Mgr') {
      const others = this.users.filter((item) => item.id !== id && item.isActive && item.role === 'Mgr');
      if (others.length === 0) this.fail(422, 'last_manager', '系統必須保留最少一位啟用中的經理。');
    }
    user.isActive = !user.isActive;
    this.log('USER_TOGGLE', `UserID=${id} active=${user.isActive}`, actor);
    return { ok: true, user: this.publicUser(user), message: user.isActive ? '帳戶已啟用。' : '帳戶已停用。' };
  }

  private resetPassword(actor: DemoUser, id: number, data: Record<string, unknown>): unknown {
    const user = this.findUser(id);
    const password = String(data['newPassword'] ?? '');
    const error = this.passwordError(password);
    if (error) this.fail(422, 'weak_password', error);
    user.password = password;
    this.log('USER_PWD_RESET', user.username, actor);
    return { ok: true, message: '密碼已重設，使用者下次登入後應自行更改。' };
  }

  // -----------------------------------------------------------------
  // Audit / config
  // -----------------------------------------------------------------
  private auditPage(params: Record<string, unknown>): unknown {
    const page = Math.max(1, Number(params['page'] ?? 1));
    const pageSize = Math.min(500, Math.max(10, Number(params['pageSize'] ?? 100)));
    const rows = this.filteredAudit(params);
    const users = Array.from(new Set(this.audit.map((row) => row.username))).sort();
    const actions = Array.from(new Set(this.audit.map((row) => row.action))).sort();
    return {
      ok: true,
      items: rows.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: rows.length,
      filters: { users, actions },
    };
  }

  private filteredAudit(params: Record<string, unknown>): DemoAuditSeed[] {
    const from = String(params['from'] ?? '1970-01-01');
    const to = String(params['to'] ?? '2999-12-31');
    const username = String(params['username'] ?? '');
    const action = String(params['action'] ?? '');
    return this.audit
      .filter((row) => row.date.slice(0, 10) >= from && row.date.slice(0, 10) <= to)
      .filter((row) => !username || row.username === username)
      .filter((row) => !action || row.action === action)
      .sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
  }

  private saveConfig(actor: DemoUser, data: Record<string, unknown>): unknown {
    const orgName = String(data['orgName'] ?? '').trim();
    if (!orgName) this.fail(422, 'invalid_input', '請輸入部門名稱。');
    const minLength = Number(data['minPasswordLength'] ?? 8);
    if (minLength < 6 || minLength > 32) this.fail(422, 'invalid_input', '密碼最短長度必須為 6–32。');
    this.config.OrgName = orgName;
    this.config.OrgSection = String(data['orgSection'] ?? '').trim();
    this.config.ReportTitle = String(data['reportTitle'] ?? '').trim() || '超時工作補假紀錄及結餘表';
    this.config.MinPasswordLength = String(minLength);
    const adminPassword = String(data['adminPassword'] ?? '');
    if (adminPassword) {
      if (adminPassword.length < 6) this.fail(422, 'weak_password', '管理密碼最少 6 個字元。');
      if (adminPassword !== String(data['adminPasswordConfirm'] ?? adminPassword)) {
        this.fail(422, 'password_mismatch', '兩次輸入的管理密碼不一致。');
      }
      this.adminPassword = adminPassword;
      this.log('ADMIN_PWD_SET', 'opening balance password changed', actor);
    }
    this.log('CONFIG_SAVE', 'org=' + orgName, actor);
    return {
      ok: true,
      settings: this.settings(),
      message: adminPassword ? '設定已儲存，管理密碼亦已更新。' : '設定已儲存。',
    };
  }

  // -----------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------
  private requireUser(): DemoUser {
    const token = getToken() ?? '';
    const match = token.match(/^demo\.(\d+)$/);
    if (!match) this.fail(401, 'unauthorised', '請先登入。');
    const user = this.users.find((item) => item.id === Number(match[1]) && item.isActive);
    if (!user) this.fail(401, 'unauthorised', '登入已逾時，請重新登入。');
    return user;
  }

  private requireManager(user: DemoUser): void {
    if (user.role !== 'Mgr') this.fail(403, 'forbidden', '此功能只限經理使用。');
  }

  private requireAdmin(headers: Record<string, string>, user: DemoUser): void {
    const value = headers['X-Admin-Password'] ?? headers['x-admin-password'] ?? '';
    if (value !== this.adminPassword) {
      this.log('ADMIN_PWD_FAIL', 'opening balance attempt', user);
      this.fail(401, 'invalid_admin_password', '管理密碼不正確，操作已取消。');
    }
  }

  private canViewAll(user: DemoUser): boolean {
    return (ROLE_RANK[user.role] ?? 0) >= 3;
  }

  private resolveReportUser(user: DemoUser, params: Record<string, unknown>): number {
    let targetId = Number(params['userId'] ?? 0);
    if (!this.canViewAll(user)) targetId = user.id;
    if (targetId <= 0) this.fail(422, 'employee_required', '請先選擇一位職員，再列印個人報表。');
    return targetId;
  }

  private findUser(id: number): DemoUser {
    const user = this.users.find((item) => item.id === id);
    if (!user) this.fail(404, 'not_found', '找不到該職員。');
    return user;
  }

  private findTx(id: number): DemoTx {
    const tx = this.transactions.find((item) => item.id === id);
    if (!tx) this.fail(404, 'not_found', '找不到該交易紀錄。');
    return tx;
  }

  private passwordError(value: string): string | null {
    const min = Number(this.config.MinPasswordLength ?? 8);
    if (value.length < Math.max(6, min)) return `密碼長度最少為 ${Math.max(6, min)} 個字元。`;
    if (!/[0-9]/.test(value)) return '密碼必須包含最少一個數字。';
    if (!/[A-Za-z]/.test(value)) return '密碼必須包含最少一個英文字母。';
    return null;
  }

  private typeText(type: string): string {
    if (type === 'EARN') return '超時工作 (+) Earn';
    if (type === 'USE') return '補假使用 (-) Use';
    return '期初結餘 Opening';
  }

  private log(action: string, detail: string, user: DemoUser | null, username?: string): void {
    this.audit.unshift({
      id: this.nextAuditId++,
      date: nowText(),
      username: username ?? user?.username ?? 'SYSTEM',
      action,
      detail,
      ip: '127.0.0.1',
    });
  }

  private fail(status: number, code: string, message: string): never {
    throw new HttpErrorResponse({ status, error: { ok: false, error: code, message } });
  }
}
