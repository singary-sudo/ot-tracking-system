-- OT Tracking System - fictional sample data for the public repository
-- All names, phone numbers, remarks and references are invented.
-- Generated from the same shape as the private Access migration.
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO users (id, username, full_name, password_hash, password_salt, password_algo, role, post, section, office_phone, is_active, must_change_pwd, remarks, last_login, created_at) VALUES
(1, 'mgr', '陳經理', '28df236948da7b62be0ac07bcdc829e850b5820778e62ae549b73a2f0bd60dc9', '150fde055769234260902fd037670067', 'legacy_sha256', 'Mgr', 'POST001', '行政組', '2400 0001', 1, 0, NULL, NULL, '2026-12-09 23:34:41'),
(2, 'senior', '李主任', '2bd05ddd5570b3633338fd7242ff85dca295d9a70c5defaf35bbfa4fd3557a4c', 'cf6fd1cd99a018e4fb655577de056a63', 'legacy_sha256', 'Senior Officer', 'POST002', '行政組', '2400 0002', 1, 0, NULL, NULL, '2026-12-09 23:34:41'),
(3, 'officer', '黃主任', '47017d7d866f6f2537bcf72d3ef0210693d7e9c2ea901f52f0148829a83fc1c0', '7a2cf18dd417db3a207f0199743da456', 'legacy_sha256', 'Officer', 'POST003', '服務組', '2400 0003', 1, 0, NULL, NULL, '2026-12-09 23:34:41'),
(4, 'clerk', '張文員', '1790adb062e0dd2db7b3e3a746bb38686ee8642652332e6626d9aa421865d3ed', 'bace530e41bddae4f1fa548991c8c6b1', 'legacy_sha256', 'Clerk', 'POST004', '服務組', '2400 0004', 1, 0, NULL, NULL, '2026-12-09 23:34:41');

INSERT INTO transactions (id, user_id, trans_date, trans_type, hours, remarks, source_doc, created_by, created_at) VALUES
(1, 1, '1900-01-01', 'OPENING_BAL', 12.5, '期初結餘：由舊記錄帶入（示範）', '', 'demo', '2026-12-09 23:34:41'),
(2, 3, '1900-01-01', 'OPENING_BAL', 24, '期初結餘：由舊記錄帶入（示範）', '', 'demo', '2026-12-09 23:34:41'),
(3, 4, '1900-01-01', 'OPENING_BAL', 8, '期初結餘：由舊記錄帶入（示範）', '', 'demo', '2026-12-09 23:34:41'),
(4, 3, '2025-03-08', 'EARN', 4, '年度審核準備（示範）', 'DEMO-0004', 'demo', '2026-12-09 23:34:41'),
(5, 3, '2025-06-14', 'EARN', 6.5, '培訓支援（示範）', 'DEMO-0005', 'demo', '2026-12-09 23:34:41'),
(6, 3, '2025-08-02', 'USE', 7.5, '盤點支援（示範）', 'DEMO-0006', 'demo', '2026-12-09 23:34:41'),
(7, 4, '2025-05-10', 'EARN', 3, '大型活動支援（示範）', 'DEMO-0007', 'demo', '2026-12-09 23:34:41'),
(8, 4, '2025-11-20', 'USE', 3, '週末活動支援（示範）', 'DEMO-0008', 'demo', '2026-12-09 23:34:41'),
(9, 1, '2025-09-05', 'EARN', 8, '系統上線支援（示範）', 'DEMO-0009', 'demo', '2026-12-09 23:34:41'),
(10, 2, '2025-12-12', 'EARN', 5, '文件整理（示範）', 'DEMO-0010', 'demo', '2026-12-09 23:34:41'),
(11, 3, '2026-01-10', 'EARN', 4, '年度審核準備（示範）', 'DEMO-0011', 'demo', '2026-12-09 23:34:41'),
(12, 3, '2026-01-24', 'EARN', 3.5, '培訓支援（示範）', 'DEMO-0012', 'demo', '2026-12-09 23:34:41'),
(13, 3, '2026-02-07', 'USE', 6, '盤點支援（示範）', 'DEMO-0013', 'demo', '2026-12-09 23:34:41'),
(14, 3, '2026-03-15', 'EARN', 7.5, '大型活動支援（示範）', 'DEMO-0014', 'demo', '2026-12-09 23:34:41'),
(15, 3, '2026-04-04', 'EARN', 4, '週末活動支援（示範）', 'DEMO-0015', 'demo', '2026-12-09 23:34:41'),
(16, 3, '2026-05-09', 'USE', 8, '系統上線支援（示範）', 'DEMO-0016', 'demo', '2026-12-09 23:34:41'),
(17, 3, '2026-06-20', 'EARN', 6, '文件整理（示範）', 'DEMO-0017', 'demo', '2026-12-09 23:34:41'),
(18, 3, '2026-07-11', 'EARN', 5.5, '年度審核準備（示範）', 'DEMO-0018', 'demo', '2026-12-09 23:34:41'),
(19, 3, '2026-08-16', 'USE', 4, '培訓支援（示範）', 'DEMO-0019', 'demo', '2026-12-09 23:34:41'),
(20, 3, '2026-09-06', 'EARN', 8, '盤點支援（示範）', 'DEMO-0020', 'demo', '2026-12-09 23:34:41'),
(21, 3, '2026-10-18', 'EARN', 3, '大型活動支援（示範）', 'DEMO-0021', 'demo', '2026-12-09 23:34:41'),
(22, 3, '2026-11-15', 'USE', 7.5, '週末活動支援（示範）', 'DEMO-0022', 'demo', '2026-12-09 23:34:41'),
(23, 4, '2026-01-18', 'EARN', 4, '系統上線支援（示範）', 'DEMO-0023', 'demo', '2026-12-09 23:34:41'),
(24, 4, '2026-03-22', 'USE', 4, '文件整理（示範）', 'DEMO-0024', 'demo', '2026-12-09 23:34:41'),
(25, 4, '2026-06-07', 'EARN', 6, '年度審核準備（示範）', 'DEMO-0025', 'demo', '2026-12-09 23:34:41'),
(26, 4, '2026-09-13', 'EARN', 5, '培訓支援（示範）', 'DEMO-0026', 'demo', '2026-12-09 23:34:41'),
(27, 4, '2026-10-25', 'USE', 6, '盤點支援（示範）', 'DEMO-0027', 'demo', '2026-12-09 23:34:41'),
(28, 2, '2026-02-14', 'EARN', 5.5, '大型活動支援（示範）', 'DEMO-0028', 'demo', '2026-12-09 23:34:41'),
(29, 2, '2026-04-19', 'EARN', 4.5, '週末活動支援（示範）', 'DEMO-0029', 'demo', '2026-12-09 23:34:41'),
(30, 2, '2026-07-25', 'USE', 4, '系統上線支援（示範）', 'DEMO-0030', 'demo', '2026-12-09 23:34:41'),
(31, 2, '2026-11-08', 'EARN', 7, '文件整理（示範）', 'DEMO-0031', 'demo', '2026-12-09 23:34:41'),
(32, 1, '2026-03-01', 'EARN', 6, '年度審核準備（示範）', 'DEMO-0032', 'demo', '2026-12-09 23:34:41'),
(33, 1, '2026-05-23', 'USE', 6, '培訓支援（示範）', 'DEMO-0033', 'demo', '2026-12-09 23:34:41'),
(34, 1, '2026-10-04', 'EARN', 9, '盤點支援（示範）', 'DEMO-0034', 'demo', '2026-12-09 23:34:41');

INSERT INTO config (config_key, config_value, description) VALUES
('OrgName', '示例部門名稱（請在系統設定修改）', 'Name shown on the report header'),
('OrgSection', '行政組', 'Section shown on the report header'),
('ReportTitle', '超時工作補假紀錄及結餘表', 'Report headline'),
('MinPasswordLength', '8', 'Minimum password length'),
('SessionDateFormat', 'yyyy-mm-dd', 'Preferred date format'),
('AppVersion', '2.0.0', 'Application version'),
('NormalFrom', '09:00', 'Normal duty start time used by TOIL'),
('NormalTo', '17:00', 'Normal duty end time used by TOIL');

ALTER TABLE users AUTO_INCREMENT = 100;
ALTER TABLE transactions AUTO_INCREMENT = 100;
ALTER TABLE audit_log AUTO_INCREMENT = 1000;
SET FOREIGN_KEY_CHECKS = 1;
