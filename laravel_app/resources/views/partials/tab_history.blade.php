<!-- TAB 2: Riwayat Ambil -->
<section id="view-history" class="tab-content">
  <div class="toolbar-panel" style="flex-wrap: wrap; gap: 0.75rem; justify-content: space-between; align-items: center;">
    <div class="search-box" style="flex: 1; min-width: 260px;">
      <i class="fa-solid fa-search"></i>
      <input type="text" id="historySearchInput" placeholder="Cari Kode Transaksi, Stock Code, Material, atau Pemohon...">
      <i class="fa-solid fa-xmark clear-search" id="clearHistoryBtn" style="display: none; cursor: pointer; color: #94a3b8; padding: 0 5px;"></i>
    </div>
    <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap;">
      <select id="filter-ir-belum-terbit" class="select-filter" onchange="window.renderHistory()">
        <option value="ALL">Semua Unit</option>
        <option value="GP">Unit 1 & 2</option>
        <option value="PT">Unit 9</option>
      </select>
      <button class="btn btn-outline" onclick="window.exportHistoryExcel()" title="Ekspor Data Riwayat ke Excel Lokal">
        <i class="fa-solid fa-file-excel" style="color: #10b981;"></i> Ekspor Excel
      </button>
      <button class="btn btn-red" onclick="window.hapusSemuaTransaksi()" title="Reset Semua Riwayat Transaksi">
        <i class="fa-solid fa-trash"></i> Reset Riwayat
      </button>
    </div>
  </div>

  <div class="table-responsive shadow-sm" style="border-radius: 8px; border: 1px solid #cbd5e1; margin-top: 1rem; background: white;">
    <table class="table table-hover table-bordered m-0 custom-table" style="font-size: 0.85rem;" id="tabel-utama-ir">
      <thead class="text-center" style="background: #f1f5f9; color: #1e293b;">
        <tr>
          <th>WAKTU</th>
          <th>KODE TX</th>
          <th>STOCK CODE</th>
          <th>NAMA MATERIAL</th>
          <th>JUMLAH</th>
          <th>PEMOHON / TEKNISI</th>
          <th>HELPER</th>
          <th>BIDANG KERJA</th>
          <th>STATUS IR</th>
          <th>AKSI</th>
        </tr>
      </thead>
      <tbody id="tbody-belum-terbit">
        <!-- Rendered dynamically by history.js -->
      </tbody>
    </table>
  </div>
  <table style="display:none;"><tbody id="historyTableBody"></tbody></table>
</section>

