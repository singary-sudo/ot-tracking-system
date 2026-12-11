// AUTO-GENERATED fictional sample data for the public repository.
// All names, phone numbers, remarks and references are invented.

export interface DemoUserSeed {
  id: number; username: string; fullName: string; password: string;
  role: string; post: string; section: string; officePhone: string;
  isActive: boolean; lastLogin: string | null; createdAt: string | null;
}

export interface DemoTxSeed {
  id: number; userId: number; date: string; type: 'EARN' | 'USE' | 'OPENING_BAL';
  hours: number; remarks: string; sourceDoc: string; createdBy: string; createdAt: string | null;
}

export interface DemoAuditSeed {
  id: number; date: string; username: string; action: string; detail: string; ip: string;
}

export const DEMO_USERS: DemoUserSeed[] = [
  {
    id: 1, username: "mgr", fullName: "陳經理", password: "Admin@123",
    role: "Mgr", post: "POST001", section: "行政組", officePhone: "2400 0001",
    isActive: true, lastLogin: null, createdAt: "2026-12-09 23:34:41",
  },
  {
    id: 2, username: "senior", fullName: "李主任", password: "Senior@123",
    role: "Senior Officer", post: "POST002", section: "行政組", officePhone: "2400 0002",
    isActive: true, lastLogin: null, createdAt: "2026-12-09 23:34:41",
  },
  {
    id: 3, username: "officer", fullName: "黃主任", password: "Officer@123",
    role: "Officer", post: "POST003", section: "服務組", officePhone: "2400 0003",
    isActive: true, lastLogin: null, createdAt: "2026-12-09 23:34:41",
  },
  {
    id: 4, username: "clerk", fullName: "張文員", password: "Clerk@123",
    role: "Clerk", post: "POST004", section: "服務組", officePhone: "2400 0004",
    isActive: true, lastLogin: null, createdAt: "2026-12-09 23:34:41",
  },
];

export const DEMO_TRANSACTIONS: DemoTxSeed[] = [
  { id: 1, userId: 1, date: "1900-01-01", type: "OPENING_BAL", hours: 12.5, remarks: "期初結餘：由舊記錄帶入（示範）", sourceDoc: "", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 2, userId: 3, date: "1900-01-01", type: "OPENING_BAL", hours: 24, remarks: "期初結餘：由舊記錄帶入（示範）", sourceDoc: "", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 3, userId: 4, date: "1900-01-01", type: "OPENING_BAL", hours: 8, remarks: "期初結餘：由舊記錄帶入（示範）", sourceDoc: "", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 4, userId: 3, date: "2025-03-08", type: "EARN", hours: 4, remarks: "年度審核準備（示範）", sourceDoc: "DEMO-0004", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 5, userId: 3, date: "2025-06-14", type: "EARN", hours: 6.5, remarks: "培訓支援（示範）", sourceDoc: "DEMO-0005", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 6, userId: 3, date: "2025-08-02", type: "USE", hours: 7.5, remarks: "盤點支援（示範）", sourceDoc: "DEMO-0006", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 7, userId: 4, date: "2025-05-10", type: "EARN", hours: 3, remarks: "大型活動支援（示範）", sourceDoc: "DEMO-0007", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 8, userId: 4, date: "2025-11-20", type: "USE", hours: 3, remarks: "週末活動支援（示範）", sourceDoc: "DEMO-0008", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 9, userId: 1, date: "2025-09-05", type: "EARN", hours: 8, remarks: "系統上線支援（示範）", sourceDoc: "DEMO-0009", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 10, userId: 2, date: "2025-12-12", type: "EARN", hours: 5, remarks: "文件整理（示範）", sourceDoc: "DEMO-0010", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 11, userId: 3, date: "2026-01-10", type: "EARN", hours: 4, remarks: "年度審核準備（示範）", sourceDoc: "DEMO-0011", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 12, userId: 3, date: "2026-01-24", type: "EARN", hours: 3.5, remarks: "培訓支援（示範）", sourceDoc: "DEMO-0012", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 13, userId: 3, date: "2026-02-07", type: "USE", hours: 6, remarks: "盤點支援（示範）", sourceDoc: "DEMO-0013", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 14, userId: 3, date: "2026-03-15", type: "EARN", hours: 7.5, remarks: "大型活動支援（示範）", sourceDoc: "DEMO-0014", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 15, userId: 3, date: "2026-04-04", type: "EARN", hours: 4, remarks: "週末活動支援（示範）", sourceDoc: "DEMO-0015", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 16, userId: 3, date: "2026-05-09", type: "USE", hours: 8, remarks: "系統上線支援（示範）", sourceDoc: "DEMO-0016", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 17, userId: 3, date: "2026-06-20", type: "EARN", hours: 6, remarks: "文件整理（示範）", sourceDoc: "DEMO-0017", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 18, userId: 3, date: "2026-07-11", type: "EARN", hours: 5.5, remarks: "年度審核準備（示範）", sourceDoc: "DEMO-0018", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 19, userId: 3, date: "2026-08-16", type: "USE", hours: 4, remarks: "培訓支援（示範）", sourceDoc: "DEMO-0019", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 20, userId: 3, date: "2026-09-06", type: "EARN", hours: 8, remarks: "盤點支援（示範）", sourceDoc: "DEMO-0020", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 21, userId: 3, date: "2026-10-18", type: "EARN", hours: 3, remarks: "大型活動支援（示範）", sourceDoc: "DEMO-0021", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 22, userId: 3, date: "2026-11-15", type: "USE", hours: 7.5, remarks: "週末活動支援（示範）", sourceDoc: "DEMO-0022", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 23, userId: 4, date: "2026-01-18", type: "EARN", hours: 4, remarks: "系統上線支援（示範）", sourceDoc: "DEMO-0023", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 24, userId: 4, date: "2026-03-22", type: "USE", hours: 4, remarks: "文件整理（示範）", sourceDoc: "DEMO-0024", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 25, userId: 4, date: "2026-06-07", type: "EARN", hours: 6, remarks: "年度審核準備（示範）", sourceDoc: "DEMO-0025", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 26, userId: 4, date: "2026-09-13", type: "EARN", hours: 5, remarks: "培訓支援（示範）", sourceDoc: "DEMO-0026", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 27, userId: 4, date: "2026-10-25", type: "USE", hours: 6, remarks: "盤點支援（示範）", sourceDoc: "DEMO-0027", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 28, userId: 2, date: "2026-02-14", type: "EARN", hours: 5.5, remarks: "大型活動支援（示範）", sourceDoc: "DEMO-0028", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 29, userId: 2, date: "2026-04-19", type: "EARN", hours: 4.5, remarks: "週末活動支援（示範）", sourceDoc: "DEMO-0029", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 30, userId: 2, date: "2026-07-25", type: "USE", hours: 4, remarks: "系統上線支援（示範）", sourceDoc: "DEMO-0030", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 31, userId: 2, date: "2026-11-08", type: "EARN", hours: 7, remarks: "文件整理（示範）", sourceDoc: "DEMO-0031", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 32, userId: 1, date: "2026-03-01", type: "EARN", hours: 6, remarks: "年度審核準備（示範）", sourceDoc: "DEMO-0032", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 33, userId: 1, date: "2026-05-23", type: "USE", hours: 6, remarks: "培訓支援（示範）", sourceDoc: "DEMO-0033", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
  { id: 34, userId: 1, date: "2026-10-04", type: "EARN", hours: 9, remarks: "盤點支援（示範）", sourceDoc: "DEMO-0034", createdBy: "demo", createdAt: "2026-12-09 23:34:41" },
];

export const DEMO_AUDIT: DemoAuditSeed[] = [];

export const DEMO_CONFIG: Record<string, string> = {
  OrgName: '示例部門名稱（請在系統設定修改）',
  OrgSection: '行政組',
  ReportTitle: '超時工作補假紀錄及結餘表',
  MinPasswordLength: '8',
  NormalFrom: '09:00',
  NormalTo: '17:00',
  AppVersion: '2.0.0',
};
