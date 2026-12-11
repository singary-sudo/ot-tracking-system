<?php
declare(strict_types=1);

use OT\Controllers\AdminController;
use OT\Controllers\AuditController;
use OT\Controllers\AuthController;
use OT\Controllers\MetaController;
use OT\Controllers\ReportController;
use OT\Controllers\TransactionController;
use OT\Controllers\UserController;

$auth = new AuthController();
$meta = new MetaController();
$transactions = new TransactionController();
$reports = new ReportController();
$users = new UserController();
$admin = new AdminController();
$audit = new AuditController();

return [
    // Public ---------------------------------------------------------
    ['GET',  '/health', static function (): void {
        (new MetaController())->health();
    }],
    ['POST', '/auth/login', static function () use ($auth): void {
        $auth->login();
    }],

    // Session --------------------------------------------------------
    ['GET',  '/auth/me', static function () use ($meta): void {
        $meta->me();
    }],
    ['POST', '/auth/logout', static function () use ($auth): void {
        $auth->logout();
    }],
    ['POST', '/auth/change-password', static function () use ($auth): void {
        $auth->changePassword();
    }],
    ['GET',  '/meta', static function () use ($meta): void {
        $meta->bootstrap();
    }],

    // Balances and summaries -----------------------------------------
    ['GET',  '/balances', static function () use ($meta): void {
        $meta->balances();
    }],
    ['GET',  '/summary/monthly', static function () use ($meta): void {
        $meta->monthlySummary();
    }],
    ['GET',  '/summary/yearly', static function () use ($meta): void {
        $meta->yearlySummary();
    }],

    // Transactions ---------------------------------------------------
    ['GET',  '/transactions', static function () use ($transactions): void {
        $transactions->index();
    }],
    ['POST', '/transactions', static function () use ($transactions): void {
        $transactions->create();
    }],
    ['DELETE', '/transactions/{id}', static function (array $params) use ($transactions): void {
        $transactions->delete($params);
    }],

    // Printable documents -------------------------------------------
    ['GET',  '/reports/monthly', static function () use ($reports): void {
        $reports->monthly();
    }],
    ['GET',  '/reports/yearly', static function () use ($reports): void {
        $reports->yearly();
    }],
    ['GET',  '/reports/balance', static function () use ($reports): void {
        $reports->balanceList();
    }],
    ['GET',  '/reports/ot-application/{id}', static function (array $params) use ($reports): void {
        $reports->otApplication($params);
    }],
    ['GET',  '/reports/toil/{id}', static function (array $params) use ($reports): void {
        $reports->toil($params);
    }],

    // Opening balance (administrative password gate) -----------------
    ['POST', '/admin/verify-password', static function () use ($admin): void {
        $admin->verifyPassword();
    }],
    ['GET',  '/opening-balances', static function () use ($admin): void {
        $admin->openingBalances();
    }],
    ['PUT',  '/opening-balances/{id}', static function (array $params) use ($admin): void {
        $admin->setOpeningBalance($params);
    }],

    // User management -------------------------------------------------
    ['GET',  '/users', static function () use ($users): void {
        $users->index();
    }],
    ['POST', '/users', static function () use ($users): void {
        $users->store();
    }],
    ['GET',  '/users/{id}', static function (array $params) use ($users): void {
        $users->show($params);
    }],
    ['PUT',  '/users/{id}', static function (array $params) use ($users): void {
        $users->update($params);
    }],
    ['POST', '/users/{id}/toggle', static function (array $params) use ($users): void {
        $users->toggle($params);
    }],
    ['POST', '/users/{id}/reset-password', static function (array $params) use ($users): void {
        $users->resetPassword($params);
    }],

    // Audit trail ------------------------------------------------------
    ['GET',  '/audit', static function () use ($audit): void {
        $audit->index();
    }],
    ['GET',  '/audit/export', static function () use ($audit): void {
        $audit->export();
    }],

    // Configuration -----------------------------------------------------
    ['GET',  '/config', static function () use ($admin): void {
        $admin->getConfig();
    }],
    ['PUT',  '/config', static function () use ($admin): void {
        $admin->saveConfig();
    }],
];
