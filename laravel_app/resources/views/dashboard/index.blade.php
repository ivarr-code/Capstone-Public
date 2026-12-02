@extends('layouts.app')

@section('title', 'Capstone Smart Warehouse Dashboard (Laravel 11 MVC)')

@section('content')

  <!-- KPI Metric Summary Cards (Laravel Blade MVC + Dynamic JavaScript Telemetry) -->
  <section class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-icon sku">
        <i class="fa-solid fa-boxes-stacked"></i>
      </div>
      <div class="kpi-content text-center">
        <h4>TOTAL MATERIAL (STOCK CODE)</h4>
        <div class="kpi-value" id="kpiTotalSku">{{ number_format($totalSku) }}</div>
      </div>
    </div>

    <div class="kpi-card">
      <div class="kpi-icon soh">
        <i class="fa-solid fa-layer-group"></i>
      </div>
      <div class="kpi-content text-center">
        <h4>TOTAL SOH (KUANTITAS)</h4>
        <div class="kpi-value" id="kpiTotalSoh">{{ number_format($totalSoh) }}</div>
        <div class="kpi-subtitle">Stok di Seluruh Rak</div>
      </div>
    </div>

    <div class="kpi-card">
      <div class="kpi-icon tx">
        <i class="fa-solid fa-receipt"></i>
      </div>
      <div class="kpi-content text-center">
        <h4>TOTAL TRANSAKSI</h4>
        <div class="kpi-value" id="kpiTotalTx">{{ number_format($totalTx) }}</div>
        <div class="kpi-subtitle" id="kpiTxDetail">Belum Terbit: 0 | Sudah Terbit: 0</div>
      </div>
    </div>

    <div class="kpi-card">
      <div class="kpi-icon unit">
        <i class="fa-solid fa-warehouse"></i>
      </div>
      <div class="kpi-content text-center">
        <h4>INTEGRASI GUDANG</h4>
        <div class="kpi-value" style="font-size: 1.05rem;" id="kpiUnitInfo">Unit 1-2 &amp; Unit 9</div>
        <div class="kpi-subtitle">Gudang Logistik Teknik (Laravel Port 8000)</div>
      </div>
    </div>
  </section>

  <!-- Navigation Tabs Bar (EXACTLY 4 TABS) -->
  <nav class="nav-tabs">
    <button class="tab-btn active" data-tab="view-catalog">
      <i class="fa-solid fa-magnifying-glass"></i> Cari &amp; Ambil Barang
    </button>
    <button id="tab-belum-terbit" class="tab-btn" data-tab="view-history">
      <i class="fa-solid fa-clock-rotate-left"></i> Riwayat Ambil
      <span id="badge-belum-terbit" class="tab-badge badge-red" style="display: none;">0</span>
    </button>
    <button class="tab-btn" data-tab="view-visualisasi">
      <i class="fa-solid fa-chart-pie"></i> Visualisasi Data
    </button>
    <button class="tab-btn" data-tab="view-data-pendukung" id="data-pendukung-tab">
      <i class="fa-solid fa-database"></i> Data User
    </button>
  </nav>

  <!-- TAB 1: Cari & Ambil Barang -->
  @include('partials.tab_catalog')

  <!-- TAB 2: Riwayat Ambil -->
  @include('partials.tab_history')

  <!-- TAB 3: Visualisasi Data -->
  @include('partials.tab_visualisasi')

  <!-- TAB 4: Data User -->
  @include('partials.tab_users')

@endsection

