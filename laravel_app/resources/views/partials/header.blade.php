<!-- Top App Header -->
<header class="app-header">
  <div class="header-container">
    <div class="brand-section">
      <div style="display: flex; flex-direction: column; align-items: flex-start;">
        <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" title="Refresh Dashboard" onclick="window.location.reload();">
          <img src="{{ asset('assets/img/logo-capstone.svg') }}" alt="Logo Capstone Warehouse" style="height: 44px; width: 44px; object-fit: contain;">
          <div>
            <div style="font-weight: 900; font-size: 15px; color: var(--pln-blue, #0284c7); letter-spacing: 0.5px; font-family: 'Montserrat', sans-serif;">
              SMART WAREHOUSE
            </div>
            <div class="creator-credit" style="font-size: 9px; font-weight: 600; color: #64748b;">
              Capstone Project &bull; <span style="color: #10b981;">Laravel 11 MVC (Port 8000) &bull; USB Serial COM7</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="brand-title-center">
      <h1>CAPSTONE SMART WAREHOUSE DASHBOARD</h1>
      <p class="brand-subtitle">Sistem Informasi Manajemen Inventori & Logistik Gudang (Laravel 11 PHP MVC)</p>
      <p class="header-address">Laboratorium Sistem Informasi & Logistik Teknik &bull; Arsitektur Laravel 11 PHP MVC</p>
    </div>

    <div class="header-actions" style="display: flex; flex-direction: row; align-items: center; gap: 16px;">
      <!-- Theme Mode Interactive Pill Switch -->
      <button id="theme-toggle-btn" class="theme-toggle-btn" onclick="window.toggleAppTheme()" title="Beralih Mode Gelap / Terang" aria-label="Toggle Theme">
        <span class="theme-toggle-track">
          <i class="fa-solid fa-sun icon-sun"></i>
          <i class="fa-solid fa-moon icon-moon"></i>
          <span class="theme-toggle-thumb"></span>
        </span>
      </button>

      <!-- Container Lonceng Notifikasi Global -->
      <div id="notif-wrapper" style="position: relative; cursor: pointer; display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 50%; background: #ffffff; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.06); transition: all 0.2s;" title="Notifikasi Aktivitas">
        <i class="fa-solid fa-bell" style="font-size: 18px; color: #1e293b;"></i>
        <!-- Badge Nominal Unread -->
        <span id="notif-badge" class="tab-badge badge-red" style="display: none; top: -5px; right: -5px;">0</span>

        <!-- Dropdown Riwayat Notifikasi -->
        <div id="notif-dropdown" style="display: none; position: absolute; right: 0; top: 48px; width: 330px; background: white; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 1px solid #e2e8f0; z-index: 1000; overflow: hidden; text-align: left;">
          <div style="padding: 12px 16px; font-weight: bold; border-bottom: 1px solid #e2e8f0; background: #f8fafc; display: flex; justify-content: space-between; align-items: center; color: #1e293b;">
            <span>Riwayat Aktivitas</span>
            <span style="font-size: 11px; color: #64748b; font-weight: 500;">Terbaru</span>
          </div>
          <div id="notif-list" style="max-height: 350px; overflow-y: auto; padding: 0;"></div>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; align-items: flex-end;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <button id="btn-buka-modal-upload" class="btn btn-yellow" style="cursor: pointer; border: none; font-weight: 700;">
            <i class="fa-solid fa-file-excel"></i> Upload Database Baru
          </button>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; text-align: right; font-size: 11px; line-height: 1.4; margin-top: 6px;">
          <div id="statusLastUpdate" style="display: flex; align-items: center; gap: 6px; font-weight: 600; color: #10B981;">
            <span id="updateDot" style="width: 8px; height: 8px; background-color: #10B981; border-radius: 50%; display: inline-block;"></span>
            <span id="updateFullText">Terakhir Update: <span id="timeLastUpdate">Memuat data...</span></span>
          </div>
          <div id="statusSyncSpreadsheet" style="display: flex; align-items: center; gap: 6px; margin-top: 2px; font-weight: 500; color: #64748b;">
            <span id="syncDot" style="width: 8px; height: 8px; background-color: #0284c7; border-radius: 50%; display: inline-block;"></span>
            <span id="syncFullText"><span id="syncText">Laravel MVC Engine (SQLite DB Active)</span></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</header>

