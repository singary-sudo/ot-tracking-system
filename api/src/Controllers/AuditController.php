<?php
declare(strict_types=1);

namespace OT\Controllers;

use OT\Core\Auth;
use OT\Core\Db;
use OT\Core\Http;
use OT\Core\Input;

final class AuditController
{
    public function index(): void
    {
        Auth::requireManager();
        [$where, $params] = $this->filters();

        [$page, $pageSize] = Input::page($_GET);
        $offset = ($page - 1) * $pageSize;
        $whereSql = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);

        $total = (int)Db::scalar('SELECT COUNT(*) FROM audit_log' . $whereSql, $params);
        $rows = Db::all(
            'SELECT id, log_date, username, action, detail, ip
               FROM audit_log' . $whereSql . '
              ORDER BY log_date DESC, id DESC
              LIMIT ' . $pageSize . ' OFFSET ' . $offset,
            $params
        );

        $users = Db::all('SELECT DISTINCT username FROM audit_log WHERE username <> "" ORDER BY username');
        $actions = Db::all('SELECT DISTINCT action FROM audit_log WHERE action <> "" ORDER BY action');

        Http::json([
            'ok'       => true,
            'items'    => array_map(static function (array $row): array {
                return [
                    'id'       => (int)$row['id'],
                    'logDate'  => (string)$row['log_date'],
                    'username' => (string)$row['username'],
                    'action'   => (string)$row['action'],
                    'detail'   => (string)$row['detail'],
                    'ip'       => (string)($row['ip'] ?? ''),
                ];
            }, $rows),
            'page'     => $page,
            'pageSize' => $pageSize,
            'total'    => $total,
            'filters'  => [
                'users'   => array_map(static function (array $row): string {
                    return (string)$row['username'];
                }, $users),
                'actions' => array_map(static function (array $row): string {
                    return (string)$row['action'];
                }, $actions),
            ],
        ]);
    }

    public function export(): void
    {
        Auth::requireManager();
        [$where, $params] = $this->filters();
        $whereSql = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);

        $rows = Db::all(
            'SELECT id, log_date, username, action, detail, ip
               FROM audit_log' . $whereSql . '
              ORDER BY log_date DESC, id DESC
              LIMIT 20000',
            $params
        );

        $filename = 'AuditLog_' . date('Ymd_His') . '.csv';
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Cache-Control: no-store');

        $out = fopen('php://output', 'wb');
        if ($out === false) {
            return;
        }
        fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel shows Chinese correctly
        fputcsv($out, ['ID', '日期時間', '用戶', '動作', '詳情', 'IP']);
        foreach ($rows as $row) {
            fputcsv($out, [
                $row['id'],
                $row['log_date'],
                $row['username'],
                $row['action'],
                $row['detail'],
                $row['ip'],
            ]);
        }
        fclose($out);
        exit;
    }

    /**
     * @return array{0:array<int,string>,1:array<int,mixed>}
     */
    private function filters(): array
    {
        $where = [];
        $params = [];

        $from = Input::date($_GET, 'from', '1970-01-01');
        $to = Input::date($_GET, 'to', '2999-12-31');
        $where[] = 'log_date >= ?';
        $params[] = $from . ' 00:00:00';
        $where[] = 'log_date <= ?';
        $params[] = $to . ' 23:59:59';

        $username = Input::str($_GET, 'username', '', 50);
        if ($username !== '') {
            $where[] = 'username = ?';
            $params[] = $username;
        }
        $action = Input::str($_GET, 'action', '', 40);
        if ($action !== '') {
            $where[] = 'action = ?';
            $params[] = $action;
        }

        return [$where, $params];
    }
}
