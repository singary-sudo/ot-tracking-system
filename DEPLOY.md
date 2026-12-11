# OT Tracking PWA · 部署指南

> Angular 20 + Ionic 8 PWA（前端）＋ PHP 8 + MySQL（後端）
> 功能對等 Access 版：登入、4 級角色、OT／補假、期初結餘、月／年／結餘報表、OT 申請表、TOIL、使用者管理、稽核、系統設定。

---

## 1. 主機要求

| 項目 | 最低要求 | 備註 |
|---|---|---|
| PHP | 8.0+（建議 8.2/8.3） | 擴充：`pdo_mysql`、`mbstring`、`openssl`、`json` |
| MySQL | 5.7+ / MariaDB 10.4+ | `utf8mb4`，InnoDB |
| Web server | Apache（mod_rewrite）或 Nginx + PHP-FPM | 支援任何子資料夾，例如 `/demos/ot-tracking/` |
| HTTPS | 建議 | PWA 安裝及 Service Worker 需要 HTTPS（localhost 例外） |

不需要 Composer、Node.js 或任何 CDN；所有前端資源已打包在 `assets/`。

---

## 2. 上載檔案

把整個資料夾上載到主機，例如：

```
public_html/demos/ot-tracking/
  index.html
  assets/
  api/
  db/
  install/
  .htaccess
```

> `api/config.php` **不在**壓縮包內；由安裝精靈或手動建立。

---

## 3. 建立資料庫

在 cPanel / phpMyAdmin / MySQL CLI 建立資料庫及使用者：

```sql
CREATE DATABASE ot_tracking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ot_user'@'localhost' IDENTIFIED BY '請改成強密碼';
GRANT ALL PRIVILEGES ON ot_tracking.* TO 'ot_user'@'localhost';
FLUSH PRIVILEGES;
```

---

## 4. 安裝（二選一）

### 方法 A：網頁安裝精靈（推薦）

1. 開啟 `https://你的網址/demos/ot-tracking/install/`
2. 填 MySQL 主機、資料庫名、使用者、密碼。
3. 勾選「匯入示範資料」（Demo 展示用；正式使用可取消）。
4. 按「開始安裝」。
5. 成功後**立即刪除或重新命名 `install/` 資料夾**。

安裝精靈會建立資料表、匯入種子資料，並產生 `api/config.php`（含隨機 JWT 密鑰）。

### 方法 B：手動

```powershell
mysql -u ot_user -p ot_tracking < db\schema.sql
mysql -u ot_user -p ot_tracking < db\seed.sql
```

複製 `api/config.sample.php` 為 `api/config.php`，填入資料庫資料及一段 32 字元以上的隨機 `jwt_secret`。

### 檢查

開啟 `https://你的網址/demos/ot-tracking/api/health`，應回傳：

```json
{ "ok": true, "database": "connected", "php": "8.x" }
```

---

## 5. 首次登入

| 使用者 | 密碼 | 角色 |
|---|---|---|
| `mgr` | `Admin@123` | 經理 Mgr |
| `senior` | `Senior@123` | 高級主任 Senior Officer |
| `officer` | `Officer@123` | 主任 Officer |
| `clerk` | `Clerk@123` | 文員 Clerk |

期初結餘管理密碼：`admin123`

> 這些密碼沿用 Access 版的 SHA-256 雜湊，**首次登入後會自動升級為 bcrypt**，無需重設。
> 正式使用前，請以 `mgr` 登入 →「系統設定」填部門名稱／報表標題、更改管理密碼；
> 再到「使用者管理」更改示範帳號密碼或建立真實員工。

---

## 6. Nginx 設定（如不使用 Apache）

```nginx
server {
    listen 443 ssl;
    server_name example.com;
    root /var/www/ot-tracking;
    index index.html;

    # API front controller
    location /demos/ot-tracking/api/ {
        try_files $uri $uri/ /demos/ot-tracking/api/index.php?$query_string;
    }

    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_pass unix:/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    }

    # Static + SPA
    location /demos/ot-tracking/ {
        try_files $uri $uri/ /demos/ot-tracking/index.html;
    }

    # Never serve SQL dumps or config
    location ~ /(db/.*\.sql|api/config\.php)$ { deny all; }
}
```

> 前端使用 hash 路由（`#/app/home`），所以靜態主機、任何子資料夾都可以直接運作；
> 即使沒有 SPA rewrite，重新整理頁面也不會 404。

---

## 7. 安全設定（上線前必做）

1. 刪除 `install/`。
2. 確認 `api/config.php` 權限為 `640`，且不可被直接下載（Apache 的 `.htaccess` 已封鎖；Nginx 見上）。
3. 更改 4 個示範帳號密碼或停用它們。
4. 更改期初結餘管理密碼。
5. 使用 HTTPS。
6. 定期備份資料庫：

```bash
mysqldump -u ot_user -p ot_tracking > backup_$(date +%F).sql
```

7. 若部署在子網域，建議在 `api/config.php` 設定 `allowed_origins`（同源部署可留空）。

---

## 8. PWA 安裝

- Android Chrome：選單 →「安裝應用程式」。
- iPhone Safari：分享 →「加入主畫面」。
- 桌面 Chrome/Edge：網址列右側安裝圖示。

Service Worker 會快取應用程式外殼，離線時可開啟介面；資料寫入需要連線。

---

## 9. 由 Access 遷移的資料

- 4 個帳號、34 筆交易（21 EARN／10 USE／3 期初）、21 條稽核紀錄。
- 結餘與 Access 版完全一致：`mgr 29.50`、`senior 18.00`、`officer 43.00`、`clerk 13.00`，合計 `103.50`。
- 期初結餘以 `1900-01-01` 儲存，任何年／月區間都會計入。
- 舊密碼演算法：`SHA-256(salt|password)` 後再做 999 次 `SHA-256(hash|salt)`；PHP 登入時驗證並透明升級為 bcrypt。

---

## 10. 常見問題

| 情況 | 處理 |
|---|---|
| 開啟頁面空白 | 檢查瀏覽器 Console；確認 `index.html` 與 `assets/` 在同一層 |
| API 回 503 `not_configured` | 未建立 `api/config.php`，執行安裝精靈 |
| API 回 500 `db_unavailable` | 檢查資料庫主機／帳密；確認 `pdo_mysql` 已啟用 |
| 登入後立即跳回登入頁 | JWT 密鑰太短或伺服器時間不正確 |
| 登入回 429 | 15 分鐘內失敗太多次，等待或清除 `login_attempts` |
| 報表空白或 422 | 月／年報表需要選擇職員（Clerk／Officer 自動用自己） |
| 更改網域後 PWA 快取舊版 | 重新整理兩次，或清除網站資料 |

---

## 11. 目錄與技術

```
api/
  index.php             front controller（路由、CORS、錯誤處理）
  router.php            PHP built-in server 用
  src/Core/             Db, Auth, JWT, Calc, ReportBuilder, Settings…
  src/Controllers/      Auth, Meta, Transaction, Report, User, Admin, Audit
db/
  schema.sql            資料表、索引、view
  seed.sql              Access 遷移資料
web/                    Angular/Ionic 原始碼（不部署）
```

API 端點：`/auth/*`、`/meta`、`/balances`、`/summary/*`、`/transactions`、`/reports/*`、`/opening-balances`、`/users`、`/audit`、`/config`。

---

*版本 2.0.0 · 2026-12*
