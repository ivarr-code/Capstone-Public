<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\PickToLightController;
use App\Http\Controllers\UserController;

/*
|--------------------------------------------------------------------------
| API Routes - Capstone Smart Warehouse
|--------------------------------------------------------------------------
| Prefix: /api/
*/

// Katalog & Shared DB
Route::get('/data', [DashboardController::class, 'getData']);
Route::get('/shared-db', [DashboardController::class, 'getSharedDb']);

// Transaksi Pengambilan Barang
Route::post('/take-item', [TransactionController::class, 'takeItem']);
Route::get('/transactions', [TransactionController::class, 'getTransactions']);
Route::post('/reset-logs', [TransactionController::class, 'resetLogs']);

// Pick-to-Light IoT Controller
Route::post('/pick-to-light/trigger', [PickToLightController::class, 'trigger']);
Route::get('/pick-to-light/status', [PickToLightController::class, 'status']);
Route::post('/pick-to-light/turn-off', [PickToLightController::class, 'turnOff']);
Route::post('/pick-to-light/test-slot', [PickToLightController::class, 'testSlot']);
Route::get('/pick-to-light/logs', [PickToLightController::class, 'getLogs']);

// Data Master Users
Route::get('/users', [UserController::class, 'index']);
Route::post('/users', [UserController::class, 'store']);

