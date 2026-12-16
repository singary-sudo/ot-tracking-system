# OT Tracking System — 本機安裝指南

**前端**：Angular 22 + Ionic 9 PWA  
**後端**：PHP 8 REST API  
**資料庫**：MySQL 8 / MariaDB 10.4+  
**對象**：第一次在自己電腦跑全端專案的同學  
**版本**：2026-12-16

> 這份指南以 **Windows + XAMPP** 為主，因為最快可以同時取得 PHP 和 MySQL。  
> 如果你已經有 PHP 和 MySQL，可以直接跳到「Step 3」。

---

## 0. 最快路徑（TL;DR）

1. 安裝 **Node.js 24 LTS**（必須 22.22+ 或 24.15+）
2. 安裝 **XAMPP**（PHP 8.2+、MySQL / MariaDB）
3. 下載這個 repo
4. 建立資料庫 `ot_tracking`，匯入 `db/schema.sql` 和 `db/seed.sql`
5. 複製 `api/config.sample.php` 為 `api/config.php`，填入 DB 設定
6. 開 Terminal A：`cd api` → `php -S 127.0.0.1:8080 router.php`
7. 開 Terminal B：`cd web` → `npm install` → `npm start`
8. 開 browser：<http://localhost:4200>

```text
Browser (localhost:4200)
      │  Angular dev server proxy /api
      ▼
PHP API (127.0.0.1:8080)
      │  PDO
      ▼
MySQL (127.0.0.1:3306) — ot_tracking
```

---

## 1. 你需要安裝什麼

| 軟件 | 版本 | 用途 | 下載 |
|---|---|---|---|
| Node.js | **22.22+ 或 24.15+**（建議 24 LTS） | 行 Angular frontend | <https://nodejs.org> |
| XAMPP | 最新版（PHP 8.2+ / MariaDB） | 提供 PHP CLI + MySQL | <https://www.apachefriends.org> |
| Git | 最新版（可選） | Clone repo；唔用 Git 可以下載 ZIP | <https://git-scm.com> |
| VS Code | 最新版（可選） | 改 code | <https://code.visualstudio.com> |

> **重要**：Angular 22 需要 Node **22.22+** 或 **24.15+**；舊版 Node 18 / 20 會安裝或 build 失敗。

---

## 2. Windows 安裝步驟（XAMPP）

### Step 1 — 安裝 Node.js

1. 去 <https://nodejs.org>，下載 **LTS** 版並安裝。
2. 安裝完成後，開一個新的 PowerShell，輸入：

```powershell
node -v
npm -v
```

應該見到類似：

```text
v24.x.x
10.x.x
```

### Step 2 — 安裝及啟動 XAMPP

1. 安裝 XAMPP（預設路徑 `C:\xampp`）。
2. 開啟 **XAMPP Control Panel**。
3. 按 **MySQL** 的 **Start**。
4. 如果要使用 phpMyAdmin，亦按 **Apache** 的 **Start**。
5. 測 PHP：

```powershell
php -v
```

如果出現「`php` 不是內部或外部命令」，用 full path 測：

```powershell
C:\xampp\php\php.exe -v
```

> PHP 需要 `pdo_mysql`、`mbstring`、`openssl`；XAMPP 一般已經啟用。

### Step 3 — 下載 Project

**方法 A：Git clone（推薦）**

```powershell
cd $HOME\Documents
git clone https://github.com/singary-sudo/ot-tracking-system.git
cd ot-tracking-system
```

**方法 B：沒有 Git**

去 GitHub → **Code** → **Download ZIP**，解壓到 `Documents\ot-tracking-system`。

確認你在正確資料夾，應該見到：

```text
api/
db/
install/
web/
README.md
```

### Step 4 — 建立資料庫及匯入資料

#### 方法 A：phpMyAdmin（最容易）

1. 開 <http://localhost/phpmyadmin>。
2. 左邊按 **New**。
3. Database name：`ot_tracking`
4. Collation：`utf8mb4_unicode_ci`
5. 按 **Create**。
6. 選 `ot_tracking` → **Import** → 選 `db\schema.sql` → **Import**。
7. 再 Import 一次，選 `db\seed.sql` → **Import**。
8. 左邊應該見到 5 個 table：`users`、`transactions`、`config`、`audit_log`、`login_attempts`。

#### 方法 B：Command line（cmd）

在 Windows **cmd**（唔係 PowerShell）入 project：

```cmd
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE ot_tracking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
C:\xampp\mysql\bin\mysql.exe -u root ot_tracking < db\schema.sql
C:\xampp\mysql\bin\mysql.exe -u root ot_tracking < db\seed.sql
```

如果 MySQL root 有密碼，請在 `-u root` 後加 `-p`。

> 用 PowerShell 時，`<` 這個 redirect 可能不支援；用 phpMyAdmin 最穩。

### Step 5 — 設定 API

```powershell
cd api
copy config.sample.php config.php
notepad config.php
```

把以下幾項改成你部電腦的設定：

```php
'db' => [
    'host'    => '127.0.0.1',
    'port'    => 3306,
    'name'    => 'ot_tracking',
    'user'    => 'root',
    'pass'    => '',
    'charset' => 'utf8mb4',
],
'jwt_secret'  => '請改一段32位以上隨機字串',
'jwt_ttl'     => 43200,
'timezone'    => 'Asia/Hong_Kong',
'allowed_origins' => [],
'app_version' => '2.0.0',
'debug'       => true,
```

- XAMPP 預設 MySQL user 是 `root`，密碼通常是空白。
- `debug` 只在本地設 `true`；正式環境要改 `false`。
- **`config.php` 不會上傳到 Git**，不要把它 commit。

### Step 6 — 開後端 API

在同一個 `api` 資料夾的 Terminal：

```powershell
php -S 127.0.0.1:8080 router.php
```

如果 `php` 認不到：

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8080 router.php
```

保持這個 Terminal 開著。開 browser 測：

```text
http://127.0.0.1:8080/health
```

應該見到類似：

```json
{"ok":true,"service":"ot-tracking-api","php":"8.x","database":"connected"}
```

如果 `database` 不是 `connected`，回去檢查 Step 4 / Step 5。

### Step 7 — 開前端

**另外開一個新 Terminal**：

```powershell
cd $HOME\Documents\ot-tracking-system
cd web
npm install
npm start
```

第一次 `npm install` 可能需要 1–2 分鐘。完成後開：

```text
http://localhost:4200
```

> 必須用 `npm start` 開，唔可以雙擊 `index.html`。  
> `npm start` 會用 `proxy.conf.json` 將 `/api` 轉去 `127.0.0.1:8080`。

### Step 8 — 登入及測試

| 使用者 | 密碼 | 角色 |
|---|---|---|
| `mgr` | `Admin@123` | Manager |
| `senior` | `Senior@123` | Senior Officer |
| `officer` | `Officer@123` | Officer |
| `clerk` | `Clerk@123` | Clerk |

期初結餘管理密碼：`admin123`

測試流程：

1. 用 `mgr` 登入。
2. 應該見到目前結餘 **29.50 小時**。
3. 新增一筆 OT（例如日期今日、時數 `0.50` 小時）。
4. 結餘應該由 `29.50` 變成 `30.00`。
5. 用 `mgr` 刪除這筆測試紀錄，或重新匯入 `db/seed.sql`。
6. 開啟「報表」→ 月報表，確認可以列印 / 儲存 PDF。

### Step 9 — 關閉

在兩個 Terminal 分別按 `Ctrl + C`。

資料會保留在 MySQL；下次再開 API 和 frontend 就可以繼續用。

---

## 3. macOS / Linux（簡短版）

> 如果你用 MAMP / Homebrew / apt，請按實際嘅 PHP、MySQL port 改 `api/config.php`。

```bash
# Node 22.22+ 或 24.15+，可用 nvm
node -v
npm -v

# macOS（Homebrew）安裝 PHP + MySQL
brew install php mysql
brew services start mysql

# 建 DB 及匯入
mysql -u root -e "CREATE DATABASE ot_tracking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root ot_tracking < db/schema.sql
mysql -u root ot_tracking < db/seed.sql

cd api
cp config.sample.php config.php
# 修改 config.php 的 DB 設定
php -S 127.0.0.1:8080 router.php
```

另一個 Terminal：

```bash
cd web
npm install
npm start
```

開 <http://localhost:4200>。

---

## 4. 專案資料夾是做什麼的

```text
ot-tracking-system/
├── api/               PHP 8 REST API
│   ├── config.sample.php   設定範本（複製為 config.php）
│   └── src/
│       ├── Controllers/    登入、交易、報表、用戶
│       └── Core/           資料庫、JWT、權限、報表
├── db/
│   ├── schema.sql     5 個 table
│   └── seed.sql       4 個帳號 + 34 筆示範交易
├── web/               Angular 22 + Ionic 9 PWA
│   ├── proxy.conf.json      /api → 127.0.0.1:8080
│   └── src/app/pages/      登入、總覽、新增、查詢、報表
├── install/           上線用安裝精靈（本機開發不需要）
└── build.ps1          建置 production 及部署 zip
```

---

## 5. 常見問題

| 問題 | 原因 | 解決方法 |
|---|---|---|
| `'node' 不是內部或外部命令` | Node 未安裝 / 未開新 Terminal | 安裝 Node 24 LTS，重新開 Terminal |
| `npm install` 說 engine / peer error | Node 版本太舊 | `node -v` 要 22.22+ 或 24.15+ |
| `'php' 不是內部或外部命令` | XAMPP PHP 未加入 PATH | 用 `C:\xampp\php\php.exe` full path |
| `could not find driver` | PHP 未啟用 `pdo_mysql` | 在 `C:\xampp\php\php.ini` 找 `pdo_mysql`，移除前面 `;`，重開 |
| MySQL 啟動失敗 | Port 3306 被其他 MySQL 佔用 | 停止其他 MySQL；或改 XAMPP port 並同步改 `config.php` |
| `Access denied for user 'root'` | `config.php` 密碼錯 | 確認 XAMPP MySQL root 密碼；有密碼就填 `pass` |
| `Unknown database 'ot_tracking'` | 未建立 DB | 重做 Step 4 |
| `/api/health` 顯示 database 不是 connected | DB 未匯入 / config 錯 | 檢查 Step 4 和 Step 5 |
| 前端開到但 login 失敗 | API 未開 / port 錯 | 確認 API Terminal 仍在跑；測 `http://127.0.0.1:8080/health` |
| API 話 port 8080 被佔用 | 另一個 PHP / app 用咗 | 改用 `php -S 127.0.0.1:8081 router.php`，並把 `web\proxy.conf.json` 的 target 改為 `http://127.0.0.1:8081` |
| `npm start` 說 port 4200 被佔用 | 另一個 Angular / app 用咗 | 關掉其他 app；或 `npm start -- --port 4300` |
| 頁面空白 / 404 | 用錯方式開 | 一定要 `npm start` 開 <http://localhost:4200> |
| CORS error | 沒有用 proxy / 直接開 8080 | 用 `npm start`；正常不需要改 CORS |
| 見到舊版畫面 | PWA Service Worker cache | DevTools → Application → Service Workers → Unregister，再 refresh |
| 改了 code 但畫面無變 | Dev server 未更新 | 看 Terminal 有無 compile error；重新整理 |
| 想重設示範資料 | 測試改咗資料 | 在 phpMyAdmin 刪除 `ot_tracking`，重新匯入 `schema.sql` + `seed.sql` |

---

## 6. 全端檢查清單

完成以下全部，才算前後端 + MySQL 都通了：

- [ ] `node -v` 是 22.22+ 或 24.15+
- [ ] `php -v` 是 8.0+
- [ ] MySQL 3306 正在運行
- [ ] `ot_tracking` 有 5 個 table
- [ ] `api/config.php` 存在
- [ ] `http://127.0.0.1:8080/health` 顯示 `database: connected`
- [ ] `http://localhost:4200` 開到登入畫面
- [ ] `mgr / Admin@123` 登入成功
- [ ] 總覽見到 29.50 小時
- [ ] 新增一筆 OT 後，總覽數字會變
- [ ] 月報表可以列印 / 存 PDF

![成功畫面：登入後總覽](docs/install-dashboard.jpg)

---

## 7. 安全提醒（本地開發）

- `api/config.php` 有 DB 密碼和 JWT secret，**不要 commit**，不要上載到 public GitHub。
- XAMPP 的 `root` 無密碼只適合自己電腦；不要直接公開到互聯網。
- 如果要公開部署，改用正式密碼、HTTPS、備份，並參考 `DEPLOY.md`。
- 正式環境記得設定 `debug => false`。

---

## 8. 下一步

- 想上線：見 [`DEPLOY.md`](DEPLOY.md)
- 想看功能/API：見 [`README.md`](README.md)
- 想睇 live 版本：<https://gary-ot.great-site.net>
- GitHub：<https://github.com/singary-sudo/ot-tracking-system>
