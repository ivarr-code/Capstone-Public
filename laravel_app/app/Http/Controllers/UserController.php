<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\WarehouseUser;

class UserController extends Controller
{
    /**
     * Get all warehouse users:
     * Endpoint: GET /api/users
     */
    public function index()
    {
        $users = WarehouseUser::all();
        return response()->json([
            'success' => true,
            'count' => $users->count(),
            'users' => $users
        ]);
    }

    /**
     * Update/Save warehouse users:
     * Endpoint: POST /api/users
     */
    public function store(Request $request)
    {
        $usersList = $request->input('users', []);
        if (!is_array($usersList)) {
            return response()->json(['success' => false, 'message' => 'Format user list tidak valid'], 400);
        }

        // Sync with SQLite
        WarehouseUser::truncate();
        foreach ($usersList as $u) {
            WarehouseUser::create([
                'nama' => $u['nama'] ?? 'User',
                'nip' => $u['nip'] ?? null,
                'role' => $u['role'] ?? 'teknisi',
                'bidang' => $u['bidang'] ?? 'Operasional Gudang',
                'unit' => $u['unit'] ?? 'Unit 1&2',
                'wa' => $u['wa'] ?? '-'
            ]);
        }

        // Sync with database/shared_db.json
        $baseDir = dirname(base_path());
        $sharedDbPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'shared_db.json';
        if (file_exists($sharedDbPath)) {
            $sharedData = json_decode(file_get_contents($sharedDbPath), true) ?: ['transaction_logs' => [], 'users' => []];
            $sharedData['users'] = $usersList;
            file_put_contents($sharedDbPath, json_encode($sharedData, JSON_PRETTY_PRINT));
        }

        return response()->json([
            'success' => true,
            'message' => 'Data user berhasil disimpan di database Laravel (' . count($usersList) . ' users)',
            'count' => count($usersList)
        ]);
    }
}

