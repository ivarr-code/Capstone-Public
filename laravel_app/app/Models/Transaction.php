<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use HasFactory;

    protected $table = 'transactions';

    protected $fillable = [
        'tx_code',
        'stock_code',
        'nama_material',
        'qty',
        'satuan',
        'binloc',
        'bidang',
        'user_name',
        'helper_name',
        'keperluan',
        'user_signature',
        'helper_signature',
        'status'
    ];

    public function material()
    {
        return $this->belongsTo(Material::class, 'stock_code', 'stock_code');
    }
}

