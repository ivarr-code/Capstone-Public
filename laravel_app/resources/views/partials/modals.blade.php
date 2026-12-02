<!-- MODAL STEP 1: Form Pengambilan Barang (#urgentModal) -->
<div id="urgentModal" class="modal-overlay" style="display: none;">
  <div class="modal-box">
    <div class="modal-header">
      <h3><i class="fa-solid fa-cart-arrow-down"></i> Step 1: Form Pengambilan Barang (Tanpa IR)</h3>
      <button class="close-btn" onclick="window.closeUrgentModal()">&times;</button>
    </div>
    <form onsubmit="window.handleUrgentFormSubmit(event)">
      <div class="modal-body">

        <!-- Material Info Banner -->
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; padding: 1.1rem; border-radius: 6px; margin-bottom: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
            <span id="urgentStockCode" class="sku-badge" style="background: #0284c7; color: white;">SKU-000</span>
            <span id="urgentWarehouseUnit" style="font-size: 0.75rem; font-weight: 700; color: #0369a1;">Unit 1 &amp; 2</span>
          </div>
          <h4 id="urgentItemName" style="color: #112a46; font-size: 1.05rem; font-weight: 800; margin-bottom: 0.25rem;">NAMA MATERIAL</h4>
          <p id="urgentBrandDesc" style="font-size: 0.825rem; color: #64748b; margin: 0;">Deskripsi Material</p>
          
          <div style="display: flex; gap: 1.5rem; margin-top: 0.85rem; font-size: 0.875rem;">
            <div>Stok Tersedia: <strong id="urgentSoh" style="color: #10b981;">-</strong></div>
            <div>Lokasi Binloc: <strong id="urgentBinloc" style="color: #0284c7;">-</strong></div>
          </div>
        </div>

        <div class="form-group">
          <label>Nama Pemohon / Teknisi *</label>
          <input type="text" class="form-control" id="urgentUserName" list="listNamaUser" placeholder="Ketik atau pilih nama Anda..." autocomplete="off" required>
          <datalist id="listNamaUser"></datalist>
        </div>

        <div class="form-group">
          <label>Staff Helper Gudang Bertugas *</label>
          <select id="urgentHelperName" class="form-control" required></select>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label>Kuantitas Barang Diambil *</label>
            <input type="number" id="urgentQtyTaken" class="form-control" min="1" value="1" required>
          </div>
          <div class="form-group">
            <label>Waktu Pengambilan *</label>
            <input type="text" id="urgentDate" class="form-control" readonly required style="background: #f8fafc;">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label>Bidang / Bagian Pemohon *</label>
            <select id="urgentBidang" class="form-control" required>
              <option value="Pemeliharaan Mekanik">Pemeliharaan Mekanik</option>
              <option value="Pemeliharaan Listrik">Pemeliharaan Listrik</option>
              <option value="Instrumen &amp; Kontrol">Instrumen &amp; Kontrol</option>
              <option value="Operasi &amp; Produksi">Operasi &amp; Produksi</option>
              <option value="Logistik &amp; Gudang">Logistik &amp; Gudang</option>
              <option value="K3 &amp; Keselamatan">K3 &amp; Keselamatan</option>
            </select>
          </div>
          <div class="form-group">
            <label>Lokasi Rak / Binloc</label>
            <input type="text" id="urgentBinlocInput" class="form-control" readonly required style="background: #f8fafc;">
          </div>
        </div>

      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="window.closeUrgentModal()">Batal</button>
        <button type="submit" class="btn btn-yellow">
          Lanjutkan ke TTD Pemohon <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </form>
  </div>
</div>

<!-- MODAL STEP 2: TTD Pemohon (#sigUserModal) -->
<div id="sigUserModal" class="modal-overlay" style="display: none;">
  <div class="modal-box">
    <div class="modal-header">
      <h3><i class="fa-solid fa-signature"></i> Step 2: Tanda Tangan Digital Pemohon / Teknisi</h3>
      <button class="close-btn" onclick="window.closeUserSignatureModal()">&times;</button>
    </div>
    <div class="modal-body">
      <p style="font-size: 0.875rem; color: #64748b; margin-bottom: 1rem; font-weight: 500;">
        Silakan bubuhkan tanda tangan digital pemohon pada kotak di bawah ini:
      </p>

      <div class="signature-container" style="border: 2px dashed #0284c7; border-radius: 8px; background: #f8fafc;">
        <canvas id="userSigCanvas" class="signature-canvas" style="width: 100%; height: 180px; cursor: crosshair;"></canvas>
      </div>

      <div class="sig-tools" style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
        <button type="button" class="btn btn-outline btn-sm" onclick="window.clearUserSignature()">
          <i class="fa-solid fa-rotate-left"></i> Bersihkan TTD
        </button>
        <span style="font-size: 0.775rem; color: #0284c7; font-weight: 600;">Mouse / Touchscreen Support</span>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline" onclick="window.closeUserSignatureModal()">Batal</button>
      <button type="button" class="btn btn-cyan" onclick="window.submitUserSignature()" style="background: #0284c7; color: white; font-weight: 700;">
        Lanjutkan ke Helper <i class="fa-solid fa-arrow-right"></i>
      </button>
    </div>
  </div>
</div>

<!-- MODAL STEP 3: TTD Helper Gudang (#sigHelperModal) -->
<div id="sigHelperModal" class="modal-overlay" style="display: none;">
  <div class="modal-box">
    <div class="modal-header">
      <h3><i class="fa-solid fa-signature"></i> Step 3: Tanda Tangan Digital Helper Gudang</h3>
      <button class="close-btn" onclick="window.closeHelperSignatureModal()">&times;</button>
    </div>
    <div class="modal-body">
      <p style="font-size: 0.875rem; color: #64748b; margin-bottom: 1rem; font-weight: 500;">
        Silakan petugas helper gudang membubuhkan tanda tangan verifikasi penyerahan barang:
      </p>

      <div class="signature-container" style="border: 2px dashed #10b981; border-radius: 8px; background: #f8fafc;">
        <canvas id="helperSigCanvas" class="signature-canvas" style="width: 100%; height: 180px; cursor: crosshair;"></canvas>
      </div>

      <div class="sig-tools" style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
        <button type="button" class="btn btn-outline btn-sm" onclick="window.clearHelperSignature()">
          <i class="fa-solid fa-rotate-left"></i> Bersihkan TTD
        </button>
        <span style="font-size: 0.775rem; color: #10b981; font-weight: 600;">Verifikasi Petugas Gudang</span>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline" onclick="window.closeHelperSignatureModal()">Batal</button>
      <button id="btn-submit-signature" type="button" class="btn btn-green" onclick="window.submitHelperSignature(event)" style="background: #10b981; color: white; font-weight: 700;">
        <i class="fa-solid fa-check-double"></i> Simpan &amp; Selesaikan Transaksi
      </button>
    </div>
  </div>
</div>

<!-- MODAL STEP 4: Slip Bukti Transaksi Resmi (#slipModal) -->
<div id="slipModal" class="modal-overlay" style="display: none;">
  <div class="modal-box" style="max-width: 680px;">
    <div class="modal-header">
      <h3><i class="fa-solid fa-receipt"></i> Step 4: Slip Bukti Serah Terima Material</h3>
      <button class="close-btn" onclick="window.closeSlipModal()">&times;</button>
    </div>
    <div class="modal-body" style="background: #f8fafc; padding: 1.25rem;">
      <div id="preview-loading" style="text-align: center; padding: 2rem; display: none;">
        <div class="spinner" style="margin: 0 auto 1rem auto; width: 40px; height: 40px;"></div>
        <p style="color: #0284c7; font-weight: 700;">Sedang menyiapkan dokumen...</p>
      </div>

      <div id="slipContainer" class="slip-container"></div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" onclick="window.closeSlipModal()">Tutup &amp; Selesai</button>
      <button id="btn-print-slip" type="button" class="btn btn-yellow" onclick="window.printSlip()">
        <i class="fa-solid fa-print"></i> Cetak Slip Pengambilan
      </button>
    </div>
  </div>
</div>

<!-- MODAL UPLOAD DATABASE MASTER EXCEL (#modal-upload-dual) -->
<div id="modal-upload-dual" class="modal-overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); z-index: 9999; justify-content: center; align-items: center;">
  <div class="modal-card" style="background: #fff; width: 90%; max-width: 580px; border-radius: 12px; padding: 1.5rem; box-shadow: 0 10px 30px rgba(0,0,0,0.3); position: relative;">
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 1.25rem;">
      <h4 style="margin: 0; font-weight: 800; color: #1e293b; font-size: 1.15rem; display: flex; align-items: center; gap: 8px;">
        <i class="fa-solid fa-file-excel" style="color: #d97706;"></i> Upload Database Master Gudang (.xlsx / .xls)
      </h4>
      <button id="btn-tutup-modal-upload" style="background: none; border: none; font-size: 1.5rem; color: #64748b; cursor: pointer; line-height: 1;">&times;</button>
    </div>

    <div style="margin-bottom: 1.25rem; font-size: 0.88rem; color: #475569; line-height: 1.5;">
      Unggah file Excel <strong>Data Master</strong> hasil penggabungan inventori untuk memperbarui database gudang lokal (tersimpan aman di <em>CapstoneWarehouseDB</em>).
    </div>

    <!-- Single File Input: Data Master Excel -->
    <div style="background: #fffbeb; border: 1.5px dashed #d97706; border-radius: 10px; padding: 1.25rem; margin-bottom: 1.25rem; text-align: center;">
      <i class="fa-solid fa-file-excel" style="font-size: 2.5rem; color: #d97706; margin-bottom: 0.75rem; display: inline-block;"></i>
      <label for="file-master-excel" style="font-weight: 700; color: #92400e; display: block; margin-bottom: 0.5rem; font-size: 0.95rem;">
        Pilih File Data Master.xlsx
      </label>
      <input type="file" id="file-master-excel" accept=".xlsx, .xls" style="width: 100%; max-width: 380px; margin: 0 auto; font-size: 0.85rem; padding: 6px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; cursor: pointer;">
      <small style="color: #b45309; display: block; margin-top: 8px; font-size: 0.78rem;">
        * Format Kolom: No, Stock Code, Nama Material, Deskripsi, Mnemonic, Part No, Kondisi, Satuan, Gudang, Lokasi Rak, Stok SOH, Bidang
      </small>
    </div>

    <!-- Status Message Container -->
    <div id="upload-status-msg" style="font-size: 0.85rem; font-weight: 700; margin-bottom: 1rem; min-height: 1.2rem; text-align: center;"></div>

    <!-- Action Buttons -->
    <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
      <button id="btn-batal-modal-upload" type="button" class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">Batal</button>
      <button id="btn-proses-dual" type="button" class="btn btn-warning" style="padding: 0.5rem 1.25rem; font-size: 0.85rem; font-weight: 800; background: #d97706; color: white; border: none; border-radius: 6px; cursor: pointer;">
        <i class="fa-solid fa-cloud-arrow-up"></i> Proses &amp; Muat Data Master
      </button>
    </div>
  </div>
</div>

<!-- PICK-TO-LIGHT FLOATING BANNER CONTAINER -->
<div id="pick-to-light-banner-container" style="position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 99990; display: flex; flex-direction: column; gap: 8px; width: 92%; max-width: 650px; pointer-events: auto;"></div>

<!-- MODAL DIGITAL TWIN PICK-TO-LIGHT FLOOR MAP (#modal-digital-twin-rack) -->
<div id="modal-digital-twin-rack" class="modal-overlay" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(15, 23, 42, 0.78); backdrop-filter: blur(5px); z-index: 99995; justify-content: center; align-items: center;">
  <div class="modal-card" style="background: #0f172a; border: 1.5px solid #334155; width: 95%; max-width: 820px; border-radius: 14px; padding: 1.25rem 1.5rem; box-shadow: 0 24px 50px rgba(0,0,0,0.6); color: #f8fafc; max-height: 94vh; overflow-y: auto;">
    
    <!-- Header -->
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #334155; padding-bottom: 0.75rem; margin-bottom: 1rem;">
      <div>
        <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: #38bdf8; display: flex; align-items: center; gap: 8px;">
          <i class="fa-solid fa-route"></i> Denah Penunjuk Arah Rak (Pick-to-Light Floor Map)
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: #94a3b8;">
          Aliran Penunjuk Jalan dari Komputer ke Rak Tujuan &amp; Indikator Lampu LED + Buzzer ESP32 (Sinkron 1150ms)
        </p>
      </div>
      <button onclick="window.closeDigitalTwinModal()" style="background: none; border: none; font-size: 1.6rem; color: #94a3b8; cursor: pointer; line-height: 1;">&times;</button>
    </div>

    <!-- Detail Grid Telemetri -->
    <div id="digital-twin-meta" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; margin-bottom: 1rem;">
      <!-- Filled dynamically -->
    </div>

    <!-- 2D Interactive SVG Floor Map Frame -->
    <div style="background: #1e293b; border: 2px solid #475569; border-radius: 10px; padding: 12px 14px; margin-bottom: 1rem; box-shadow: inset 0 2px 8px rgba(0,0,0,0.4);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px dashed #475569; padding-bottom: 8px; flex-wrap: wrap; gap: 6px;">
        <div style="font-size: 0.82rem; font-weight: 800; color: #f1f5f9; display: flex; align-items: center; gap: 8px;">
          <i class="fa-solid fa-map-location-dot" style="color: #38bdf8;"></i> DENAH INTERAKTIF KORIDOR &amp; POSISI 5 RAK MAKET
        </div>
        <div id="digital-twin-rack-title" style="font-size: 0.8rem; font-weight: 700; color: #38bdf8;">
          Denah Alir Komputer &rarr; Rak Target
        </div>
      </div>

      <!-- SVG Floor Map & Quick Test Controls -->
      <div id="digital-twin-rack-grid" style="display: flex; flex-direction: column; gap: 8px;">
        <!-- Dynamically rendered by urgent_flow.js -->
      </div>
    </div>

    <!-- Hardware Telemetry & Integration Status -->
    <div style="background: #1e293b; border-left: 4px solid #10b981; border-radius: 6px; padding: 9px 14px; font-size: 0.78rem; color: #cbd5e1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 1rem;">
      <div>
        <span style="font-weight: 800; color: #10b981;"><i class="fa-solid fa-microchip"></i> Hardware Link:</span>
        ESP32 30-Pin (5 Rak Fisik: Rak 5..9 &bull; Dual LED 5mm &amp; Active Buzzer 5V 10mm &bull; Kedip &amp; Bunyi Sinkron)
      </div>
      <div style="font-size: 0.74rem; color: #94a3b8;">
        Endpoint: <code style="background: #0f172a; padding: 2px 6px; border-radius: 4px; color: #38bdf8;">/api/pick-to-light/status</code>
      </div>
    </div>

    <!-- Modal Footer -->
    <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #334155; padding-top: 0.9rem; flex-wrap: wrap; gap: 10px;">
      <div id="digital-twin-footer-status" style="font-size: 0.8rem; color: #94a3b8; display: flex; align-items: center; gap: 6px;">
        <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10b981;"></span>
        Indikator lampu rak menyala aktif
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="btn" onclick="window.openLastSlipFromFloorMap()" style="background: #0284c7; color: white; border: none; font-weight: 700; font-size: 0.82rem; padding: 7px 12px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-receipt"></i> Lihat / Cetak Slip Bukti
        </button>
        <button id="btn-dt-turn-off" type="button" class="btn" onclick="window.dismissPickToLightCurrent()" style="background: #ef4444; color: white; border: none; font-weight: 700; font-size: 0.82rem; padding: 7px 14px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-power-off"></i> Selesai Ambil / Matikan Lampu &amp; Buzzer
        </button>
        <button type="button" class="btn btn-secondary" onclick="window.closeDigitalTwinModal()" style="background: #334155; color: #f8fafc; border: none; font-size: 0.82rem; padding: 7px 12px; border-radius: 6px; cursor: pointer;">
          Tutup
        </button>
      </div>
    </div>

  </div>
</div>

