<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\WarehouseUser;
use App\Models\Material;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with sanitized dummy data for public demonstration.
     */
    public function run(): void
    {
        $baseDir = dirname(base_path());
        $sharedDbPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'shared_db.json';
        $sampleItemsPath = $baseDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'sample_items.json';

        // 1. Seed Dummy Warehouse Users
        if (file_exists($sharedDbPath)) {
            $sharedData = json_decode(file_get_contents($sharedDbPath), true);
            if (!empty($sharedData['users'])) {
                foreach ($sharedData['users'] as $u) {
                    WarehouseUser::firstOrCreate(
                        ['nama' => $u['nama'] ?? 'User Dummy'],
                        [
                            'nip' => $u['nip'] ?? null,
                            'role' => $u['role'] ?? 'teknisi',
                            'bidang' => $u['bidang'] ?? 'Operasional Gudang',
                            'unit' => $u['unit'] ?? 'Unit 1&2',
                            'wa' => $u['wa'] ?? '-',
                        ]
                    );
                }
            }
        }

        // 2. Seed Dummy Sample Materials (15 SKUs with SOH > 0 across Racks 05-09)
        if (file_exists($sampleItemsPath)) {
            $items = json_decode(file_get_contents($sampleItemsPath), true);
            if (is_array($items)) {
                foreach ($items as $item) {
                    Material::firstOrCreate(
                        ['stock_code' => (string)($item['stock_code'] ?? ($item['stockCode'] ?? ''))],
                        [
                            'nama_material' => $item['nama_material'] ?? ($item['name'] ?? 'Material Dummy'),
                            'soh' => (int)($item['soh'] ?? 0),
                            'satuan' => $item['satuan'] ?? ($item['unit'] ?? 'PCS'),
                            'binloc' => $item['binloc'] ?? '-',
                            'bidang' => $item['bidang'] ?? '-',
                            'kondisi' => $item['kondisi'] ?? 'B',
                        ]
                    );
                }
            }
        }
    }
}
