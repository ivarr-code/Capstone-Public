<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Material;
use App\Models\Transaction;
use App\Models\WarehouseUser;

class DashboardController extends Controller
{
    /**
     * Render the main Smart Warehouse dashboard Blade view.
     */
    public function index()
    {
        $totalSku = Material::count();
        $totalSoh = Material::sum('soh');
        $totalTx = Transaction::count();
        $usersCount = WarehouseUser::count();

        return view('dashboard.index', compact('totalSku', 'totalSoh', 'totalTx', 'usersCount'));
    }

    /**
     * Stream or return the 25,820 SKU catalog with zero-latency.
     * Endpoint: GET /api/data
     */
    public function getData()
    {
        $baseDir = dirname(base_path());
        $sampleItemsPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'sample_items.json';

        if (file_exists($sampleItemsPath)) {
            return response()->file($sampleItemsPath, [
                'Content-Type' => 'application/json',
                'Cache-Control' => 'no-cache, no-store, must-revalidate',
                'Access-Control-Allow-Origin' => '*'
            ]);
        }

        // Fallback to Eloquent query
        $materials = Material::limit(1000)->get();
        return response()->json($materials);
    }

    /**
     * Return shared database (transactions and users).
     * Endpoint: GET /api/shared-db
     */
    public function getSharedDb()
    {
        $baseDir = dirname(base_path());
        $sharedDbPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'shared_db.json';

        if (file_exists($sharedDbPath)) {
            return response()->file($sharedDbPath, [
                'Content-Type' => 'application/json',
                'Cache-Control' => 'no-cache, no-store, must-revalidate',
                'Access-Control-Allow-Origin' => '*'
            ]);
        }

        return response()->json([
            'transaction_logs' => Transaction::orderBy('id', 'desc')->get(),
            'users' => WarehouseUser::all()
        ]);
    }
}

