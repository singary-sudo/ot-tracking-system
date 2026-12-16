export type RoleTier = 'Mgr' | 'Senior Officer' | 'Officer' | 'Clerk';

export interface BalanceTotals {
  opening: number;
  earned: number;
  used: number;
  balance: number;
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: RoleTier;
  post: string;
  section: string;
  officePhone: string;
  isActive: boolean;
  mustChangePwd: boolean;
  lastLogin: string | null;
  createdAt: string | null;
  remarks?: string | null;
  balance?: BalanceTotals;
}

export interface Employee {
  id: number;
  username: string;
  fullName: string;
  role: RoleTier;
  post: string;
  section: string;
}

export interface Settings {
  orgName: string;
  orgSection: string;
  reportTitle: string;
  minPasswordLength: number;
  normalFrom: string;
  normalTo: string;
  appVersion: string;
  sessionDateFormat: string;
}

export interface Meta {
  ok: boolean;
  user: User;
  settings: Settings;
  canViewAll: boolean;
  isManager: boolean;
  employees: Employee[];
  years: number[];
  roles: RoleTier[];
  adminPasswordSet: boolean;
}

export interface BalanceRow {
  userId: number;
  username: string;
  fullName: string;
  role: RoleTier;
  post: string;
  section: string;
  officePhone: string;
  isActive: boolean;
  openingHours: number;
  earnedHours: number;
  usedHours: number;
  balanceHours: number;
}

export interface Transaction {
  id: number;
  userId: number;
  fullName: string;
  username: string;
  role: RoleTier;
  date: string;
  type: 'EARN' | 'USE' | 'OPENING_BAL';
  typeText: string;
  hours: number;
  signed: number;
  remarks: string;
  sourceDoc: string;
  createdBy: string;
  createdAt: string;
}

export interface TransactionPage {
  ok: boolean;
  items: Transaction[];
  page: number;
  pageSize: number;
  total: number;
  summary: {
    count: number;
    openingHours: number;
    earnedHours: number;
    usedHours: number;
    netHours: number;
  };
}

export interface OpeningBalanceRow {
  userId: number;
  username: string;
  fullName: string;
  role: RoleTier;
  post: string;
  section: string;
  openingHours: number;
  currentHours: number;
}

export interface AuditRow {
  id: number;
  logDate: string;
  username: string;
  action: string;
  detail: string;
  ip: string;
}

export interface AuditPage {
  ok: boolean;
  items: AuditRow[];
  page: number;
  pageSize: number;
  total: number;
  filters: { users: string[]; actions: string[] };
}

export interface ReportBase {
  orgName: string;
  orgSection: string;
  printedBy: string;
  printedOn: string;
  printedAt: string;
}

export interface MonthlyLine {
  id: number;
  date: string;
  type: string;
  typeText: string;
  hours: number;
  signed: number;
  remarks: string;
  sourceDoc: string;
}

export interface MonthlyReport extends ReportBase {
  kind: 'monthly';
  title: string;
  periodLabel: string;
  year: number;
  month: number;
  start: string;
  end: string;
  employeeLine: string;
  cards: { opening: number; earned: number; used: number; closing: number };
  lines: MonthlyLine[];
  summary: string;
  signatures: string[];
}

export interface YearlyRow {
  month: number;
  label: string;
  start: string;
  end: string;
  earnedHours: number;
  usedHours: number;
  closingHours: number;
}

export interface YearlyReport extends ReportBase {
  kind: 'yearly';
  title: string;
  periodLabel: string;
  year: number;
  employeeLine: string;
  cards: { opening: number; earned: number; used: number; closing: number };
  rows: YearlyRow[];
  totals: { earned: number; used: number; closing: number };
  summary: string;
  signatures: string[];
}

export interface BalanceReportRow {
  userId: number;
  username: string;
  fullName: string;
  post: string;
  section: string;
  role: RoleTier;
  roleText: string;
  isActive: boolean;
  openingHours: number;
  earnedHours: number;
  usedHours: number;
  balanceHours: number;
}

export interface BalanceReport extends ReportBase {
  kind: 'balance';
  title: string;
  rows: BalanceReportRow[];
  total: number;
  signatures: string[];
}

export interface OtApplicationReport extends ReportBase {
  kind: 'ot-application';
  transId: number;
  expectedType: string;
  actualType: string;
  typeWarning: string | null;
  employee: { id: number; name: string; post: string; section: string; phone: string; namePost: string };
  date: string;
  dateText: string;
  hours: number;
  nature: string;
  orderNo: string;
  monthOt: number;
  balanceBefore: number;
  balanceAfter: number;
  normalFrom: string;
  normalTo: string;
  from: string;
  to: string;
  weekdaySlot: string;
  saturdaySlot: string;
  sundaySlot: string;
  todayText: string;
}

export interface ToilReport extends ReportBase {
  kind: 'toil';
  transId: number;
  expectedType: string;
  actualType: string;
  typeWarning: string | null;
  employee: { id: number; name: string; post: string; section: string; phone: string };
  orderNo: string;
  date: string;
  dateText: string;
  printDateText: string;
  hours: number;
  from: string;
  to: string;
  normalFrom: string;
  normalTo: string;
  balanceBefore: number;
  balanceAfter: number;
  remarks: string;
}
