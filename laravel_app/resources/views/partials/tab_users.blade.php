<!-- TAB 4: Data User -->
<section id="view-data-pendukung" class="tab-content">
  <div class="card border-0 shadow-sm p-4 mt-3" style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 1.5rem; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
    <h5 style="font-weight: 800; color: #112a46; font-size: 1.15rem; margin-top: 0; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 0.6rem;">
      <i class="fa-solid fa-address-book" style="color: #0284c7;"></i> Master Data User &amp; Kontak Pemohon (Database Laravel)
    </h5>
    <p class="text-muted user-tab-subtitle" style="font-size: 13px; color: #64748b; margin-bottom: 1.25rem;">
      Kelola data pemohon barang di database SQLite. Data ini otomatis digunakan sebagai saran autocomplete pada form pengambilan barang.
    </p>
    
    <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem; align-items: center;">
      <input class="form-control" type="file" id="fileDataUser" accept=".xlsx, .xls" style="width: auto; max-width: 260px; padding: 0.5rem 0.8rem; font-size: 0.85rem; border: 1px solid #cbd5e1; border-radius: 6px;">
      <button class="btn btn-outline" id="btnUploadUser" style="padding: 0.6rem 1.1rem; font-size: 0.85rem;">
        <i class="fa-solid fa-upload"></i> Tarik dari Excel
      </button>
      <button class="btn btn-green" id="btnAddRowUser" style="margin-left: auto; padding: 0.6rem 1.1rem; font-size: 0.85rem; background: #10b981; color: white; border: none; border-radius: 6px; font-weight: 700; cursor: pointer;">
        <i class="fa-solid fa-plus"></i> Tambah Baris Kosong
      </button>
      <button class="btn btn-yellow" id="btnSaveUser" style="padding: 0.6rem 1.2rem; font-size: 0.85rem; font-weight: 800; border: none; border-radius: 6px; cursor: pointer;">
        <i class="fa-solid fa-floppy-disk"></i> Simpan ke Database
      </button>
    </div>

    <div class="table-responsive" style="border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden;">
      <table class="table table-bordered table-hover align-middle text-center custom-table" id="tableDataUser" style="width: 100%; border-collapse: collapse;">
        <thead class="text-uppercase text-center" style="background: #f8fafc; font-size: 12px; color: #475569;">
          <tr>
            <th style="border: 1px solid #dee2e6; padding: 12px; text-align: left;">Nama User</th>
            <th style="border: 1px solid #dee2e6; padding: 12px; text-align: left;">Bidang / Bagian</th>
            <th style="border: 1px solid #dee2e6; padding: 12px; width: 140px;">Unit</th>
            <th style="border: 1px solid #dee2e6; padding: 12px; width: 160px;">Nomor WA</th>
            <th style="border: 1px solid #dee2e6; padding: 12px; width: 80px;">Aksi</th>
          </tr>
        </thead>
        <tbody id="tbodyDataUser" style="font-size: 13px;">
          <!-- Data dimuat oleh data_pendukung.js -->
        </tbody>
      </table>
    </div>
  </div>
</section>

