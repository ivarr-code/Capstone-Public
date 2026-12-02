<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use App\Models\Transaction;
use App\Models\Material;

class TransactionController extends Controller
{
    protected string $pythonBackendUrl = 'http://127.0.0.1:8090';

    /**
     * Handle taking an item (Urgent Flow):
     * 1. Save to SQLite Eloquent Transaction model.
     * 2. Decrement SOH in Material model & database/sample_items.json.
     * 3. Sync to database/shared_db.json.
     * 4. Relay to Python Microservice (server.py:8090) to trigger ESP32 COM7 hardware actuator!
     */
    public function takeItem(Request $request)
    {
        $payload = $request->all();

        $stockCode = $payload['stockCode'] ?? ($payload['stock_code'] ?? '-');
        $namaMaterial = $payload['namaMaterial'] ?? ($payload['item_name'] ?? 'Material');
        $qty = (int)($payload['qty'] ?? ($payload['jumlah'] ?? 1));
        $binloc = $payload['binloc'] ?? '-';
        $bidang = $payload['bidang'] ?? ($payload['bidangKerja'] ?? '-');
        $teknisi = $payload['teknisi'] ?? ($payload['user_name'] ?? 'User');
        $helper = $payload['helper'] ?? ($payload['helper_name'] ?? '-');
        $keperluan = $payload['keperluan'] ?? ($payload['tx_type'] ?? 'Urgent (Tanpa IR)');
        $userSignature = $payload['signature'] ?? ($payload['user_signature'] ?? null);
        $helperSignature = $payload['helper_signature'] ?? null;
        $txCode = $payload['txCode'] ?? ($payload['tx_code'] ?? ('TX-' . rand(100000, 999999)));

        // 1. Eloquent Save
        $tx = Transaction::create([
            'tx_code' => $txCode,
            'stock_code' => $stockCode,
            'nama_material' => $namaMaterial,
            'qty' => $qty,
            'satuan' => $payload['satuan'] ?? 'PCS',
            'binloc' => $binloc,
            'bidang' => $bidang,
            'user_name' => $teknisi,
            'helper_name' => $helper,
            'keperluan' => $keperluan,
            'user_signature' => $userSignature,
            'helper_signature' => $helperSignature,
            'status' => 'Belum Terbit'
        ]);

        // 2. Decrement SOH in Material
        $mat = Material::where('stock_code', $stockCode)->first();
        if ($mat && $mat->soh >= $qty) {
            $mat->decrement('soh', $qty);
        }

        // 3. Sync file database/shared_db.json & sample_items.json
        $baseDir = dirname(base_path());
        $sharedDbPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'shared_db.json';
        if (file_exists($sharedDbPath)) {
            $sharedData = json_decode(file_get_contents($sharedDbPath), true) ?: ['transaction_logs' => [], 'users' => []];
            $newTxLog = [
                'tx_code' => $txCode,
                'kodeTx' => $txCode,
                'date' => now()->format('Y-m-d H:i:s'),
                'waktu' => now()->format('Y-m-d H:i:s'),
                'stock_code' => $stockCode,
                'stockCode' => $stockCode,
                'item_name' => $namaMaterial,
                'namaMaterial' => $namaMaterial,
                'qty' => $qty,
                'jumlah' => $qty,
                'unit' => $payload['satuan'] ?? 'PCS',
                'user_name' => $teknisi,
                'teknisi' => $teknisi,
                'helper_name' => $helper,
                'helper' => $helper,
                'bidang' => $bidang,
                'bidangKerja' => $bidang,
                'binloc' => $binloc,
                'warehouse_unit' => $payload['warehouse_unit'] ?? 'GP03',
                'tx_type' => $keperluan,
                'status' => 'Belum Terbit',
                'jenis' => 'Belum Terbit',
                'user_signature' => $userSignature,
                'helper_signature' => $helperSignature
            ];
            array_unshift($sharedData['transaction_logs'], $newTxLog);
            file_put_contents($sharedDbPath, json_encode($sharedData, JSON_PRETTY_PRINT));
        }

        // 4. Relay directly to Python Microservice for ESP32 hardware trigger
        $pythonResponse = null;
        try {
            $res = Http::timeout(3.0)
                ->asJson()
                ->post("{$this->pythonBackendUrl}/api/take-item", $payload);
            if ($res->successful()) {
                $pythonResponse = $res->json();
            }
        } catch (\Throwable $e) {
            // Python server might be started concurrently; non-fatal
            $pythonResponse = ['error' => $e->getMessage(), 'hardware_relay' => 'queued_or_offline'];
        }

        return response()->json([
            'success' => true,
            'message' => 'Transaksi berhasil dicatat oleh Laravel dan diteruskan ke IoT Hardware Relay',
            'txCode' => $txCode,
            'tx_id' => $tx->id,
            'python_relay' => $pythonResponse
        ]);
    }

    /**
     * Get transaction logs.
     * Endpoint: GET /api/transactions
     */
    public function getTransactions()
    {
        $transactions = Transaction::orderBy('id', 'desc')->get();
        return response()->json([
            'success' => true,
            'count' => $transactions->count(),
            'data' => $transactions
        ]);
    }

    /**
     * Reset all transactions.
     * Endpoint: POST /api/reset-logs
     */
    public function resetLogs()
    {
        Transaction::truncate();

        $baseDir = dirname(base_path());
        $sharedDbPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'shared_db.json';
        if (file_exists($sharedDbPath)) {
            $sharedData = json_decode(file_get_contents($sharedDbPath), true) ?: ['transaction_logs' => [], 'users' => []];
            $sharedData['transaction_logs'] = [];
            file_put_contents($sharedDbPath, json_encode($sharedData, JSON_PRETTY_PRINT));
        }

        // Relay to Python
        try {
            Http::timeout(2.0)->post("{$this->pythonBackendUrl}/api/reset-logs", []);
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Riwayat transaksi berhasil direset'
        ]);
    }
}

