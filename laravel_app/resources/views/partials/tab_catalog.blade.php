<!-- TAB 1: Cari & Ambil Barang -->
<section id="view-catalog" class="tab-content active">
  <div class="toolbar-panel" style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: space-between;">
    <div class="search-box" style="flex: 1; min-width: 280px;">
      <i class="fa-solid fa-search"></i>
      <input type="text" id="catalogSearchInput" placeholder="Cari Stock Code, Nama Barang, Merk, atau Bidang...">
      <i class="fa-solid fa-xmark clear-search" id="clearCatalogBtn" style="display: none; cursor: pointer; color: #94a3b8; padding: 0 5px;"></i>
    </div>
    <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
      <select id="rack-ending-filter" class="select-filter" title="Filter Lokasi Rak berdasarkan 2 Digit Terakhir Binloc" style="padding: 8px 14px; border: 1.5px solid #0284c7; border-radius: 6px; font-weight: 700; font-size: 13px; color: #0369a1; background: #f0f9ff; outline: none; max-width: 265px;">
        <option value="ALL">Semua Lokasi Rak</option>
        <option value="MAKET_5_9">🎯 Khusus Rak Maket (Akhiran 05 - 09)</option>
        <option value="05">📍 Rak 5 (Binloc Akhiran 05)</option>
        <option value="06">📍 Rak 6 (Binloc Akhiran 06)</option>
        <option value="07">📍 Rak 7 (Binloc Akhiran 07)</option>
        <option value="08">📍 Rak 8 (Binloc Akhiran 08)</option>
        <option value="09">📍 Rak 9 (Binloc Akhiran 09)</option>
      </select>
      <select id="catalogBidangFilter" class="select-filter" style="padding: 8px 14px; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600; font-size: 13px; color: #334155; background: white; outline: none; max-width: 220px;">
        <option value="ALL">Semua Bidang</option>
      </select>
      <select id="catalogUnitFilter" class="select-filter" style="padding: 8px 14px; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600; font-size: 13px; color: #334155; background: white; outline: none;">
        <option value="ALL">Semua Unit Gudang</option>
        <option value="GP">Gudang Unit 1 &amp; 2</option>
        <option value="PT">Gudang Unit 9</option>
      </select>
    </div>
  </div>

  <div id="catalogGridContainer" class="catalog-grid">
    <!-- Rendered dynamically by catalog.js -->
  </div>

  <!-- Pagination Bar untuk Katalog (9 Kartu per Halaman) -->
  <div id="catalogPaginationBar" class="pagination-container" style="display: none; justify-content: center; align-items: center; gap: 14px; margin-top: 1.5rem;">
    <button class="btn btn-outline btn-pagination" id="btnCatalogPrev" onclick="window.changeCatalogPage(-1)">
      <i class="fa-solid fa-chevron-left"></i> Prev
    </button>
    <span class="pagination-indicator" id="catalogPageIndicator">
      Halaman 1 dari 1
    </span>
    <button class="btn btn-outline btn-pagination" id="btnCatalogNext" onclick="window.changeCatalogPage(1)">
      Next <i class="fa-solid fa-chevron-right"></i>
    </button>
  </div>
</section>

