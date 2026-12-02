/**
 * Dynamic Excel Reader & Processing Engine Module
 * Capstone Smart Warehouse Dashboard
 * Supports uploading Master Inventory Excel (Data Master.xlsx / .xls) directly in browser
 * 100% Offline Local Processing via XLSX library & CapstoneWarehouseDB
 */

const sanitizeNumber = (val) => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val && val !== 0) return 0;
  const s = String(val).trim().replace(/[^\d,.-]/g, '');
  if (!s) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    return parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0;
  }
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    return parseFloat(s.replace(/,/g, '')) || 0;
  }
  if (/^\d+,\d+$/.test(s)) {
    return parseFloat(s.replace(',', '.')) || 0;
  }
  return parseFloat(s) || 0;
};

const normalizeStockCode = (val) => {
  if (val === undefined || val === null) return '';
  const s = String(val).trim();
  if (!s) return '';
  if (s.toUpperCase().startsWith('P') || !/^\d+$/.test(s)) {
    return s;
  }
  return s.replace(/^0+/, '') || '0';
};

const readFileAsArrayBuffer = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = (e) => resolve(new Uint8Array(e.target.result));
  reader.onerror = (e) => reject(e);
  reader.readAsArrayBuffer(file);
});

/**
 * Async chunk processor to keep browser responsive during large dataset parsing
 */
const processInChunks = async (array, chunkSize, processFn, onProgress) => {
  const total = array.length;
  for (let i = 0; i < total; i += chunkSize) {
    const chunk = array.slice(i, i + chunkSize);
    processFn(chunk, i, total);
    if (onProgress) {
      onProgress(Math.min(i + chunkSize, total), total);
    }
    // Yield execution to the browser event loop
    await new Promise(resolve => setTimeout(resolve, 0));
  }
};

window.openUploadModal = function() {
  const modal = document.getElementById('modal-upload-dual');
  if (modal) {
    modal.style.display = 'flex';
  }
  const fileInput = document.getElementById('file-master-excel') || document.getElementById('file-pljm01');
  if (fileInput) fileInput.value = '';
  const msgEl = document.getElementById('upload-status-msg');
  if (msgEl) msgEl.textContent = '';
};

window.closeUploadModal = function() {
  const modal = document.getElementById('modal-upload-dual');
  if (modal) {
    modal.style.display = 'none';
  }
  const msgEl = document.getElementById('upload-status-msg');
  if (msgEl) msgEl.textContent = '';
};

window.processExcelUpload = async function() {
  const masterInput = document.getElementById('file-master-excel');
  const fallbackInput = document.getElementById('file-pljm01');
  const msgEl = document.getElementById('upload-status-msg');
  const btnProcess = document.getElementById('btn-proses-dual');

  const file = (masterInput && masterInput.files && masterInput.files[0]) || 
               (fallbackInput && fallbackInput.files && fallbackInput.files[0]) || 
               null;

  if (!file) {
    alert("Silakan pilih file Excel Data Master inventori (.xlsx / .xls) terlebih dahulu!");
    return;
  }

  if (btnProcess) {
    btnProcess.disabled = true;
    btnProcess.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Membaca File Excel...';
  }
  if (msgEl) {
    msgEl.style.color = '#0284c7';
    msgEl.textContent = `Membaca berkas ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)...`;
  }

  try {
    const buffer = await readFileAsArrayBuffer(file);

    if (btnProcess) {
      btnProcess.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengurai Lembar Kerja...';
    }
    if (msgEl) {
      msgEl.textContent = 'Mengurai struktur sheet Excel dengan SheetJS...';
    }

    // Small delay to yield UI before heavy XLSX parse
    await new Promise(resolve => setTimeout(resolve, 50));

    const wb = XLSX.read(buffer, { type: 'array' });
    const targetSheetName = wb.SheetNames.includes('Data Master') ? 'Data Master' : wb.SheetNames[0];
    const ws = wb.Sheets[targetSheetName];

    if (!ws) {
      throw new Error(`Sheet '${targetSheetName}' tidak ditemukan dalam file Excel!`);
    }

    const rawRows = XLSX.utils.sheet_to_json(ws);
    if (!rawRows || rawRows.length === 0) {
      throw new Error("Tidak ada baris data valid yang terbaca dari lembar kerja Excel!");
    }

    if (msgEl) {
      msgEl.textContent = `Memproses ${rawRows.length.toLocaleString()} baris data inventori...`;
    }

    const rawItems = [];
    const chunkSize = 2500;

    await processInChunks(rawRows, chunkSize, (chunk, startIndex) => {
      chunk.forEach((r, idx) => {
        const rawSc = r['Stock Code'] !== undefined ? r['Stock Code'] : (r['stock_code'] !== undefined ? r['stock_code'] : (r['STOCK CODE'] || r['Kode Barang'] || r['SKU']));
        const sc = normalizeStockCode(rawSc);
        if (!sc) return;

        const nm = String(r['Nama Material'] || r['nama_material'] || r['name'] || r['Nama Barang'] || r['Deskripsi'] || 'Material Item').trim();
        const brand = String(r['Mnemonic'] || r['Brand'] || r['brand'] || r['Merk'] || '-').trim();
        const desc = String(r['Deskripsi'] || r['description'] || r['Deskripsi Tambahan'] || r['desc'] || '-').trim();
        const partNo = String(r['Part No'] || r['part_no'] || r['Part Number'] || '-').trim();
        const kondisi = String(r['Kondisi'] || r['kondisi'] || r['Status Mat'] || 'Baik').trim();
        
        const sohRaw = r['Stok SOH'] !== undefined ? r['Stok SOH'] : (r['soh'] !== undefined ? r['soh'] : (r['Quantity'] || r['SOH'] || r['Qty'] || 0));
        const soh = Math.max(0, Math.round(sanitizeNumber(sohRaw)));
        
        const unit = String(r['Satuan'] || r['unit'] || r['Unit Of Issue'] || r['Unit of Issue'] || 'PCS').trim().toUpperCase() || 'PCS';
        const binloc = String(r['Lokasi Rak'] || r['Binloc'] || r['binloc'] || r['Bin Code'] || 'NO_BIN').trim();
        const gudang = String(r['Gudang'] || r['Warehouse'] || r['unit_kerja'] || r['Unit Kerja'] || 'GP03').trim();
        const bidangVal = String(r['Bidang'] || r['bidang'] || r['Kategori'] || r['category'] || (gudang === 'PT01' || sc.toUpperCase().startsWith('P') ? 'Umum - Unit 9' : 'Umum - Unit 1 & 2')).trim();

        rawItems.push({
          id: startIndex + idx + 1,
          stock_code: sc,
          'Stock Code': sc,
          name: nm,
          'Nama Material': nm,
          brand: brand,
          'Mnemonic': brand,
          part_no: partNo,
          'Part No': partNo,
          description: desc,
          'Deskripsi': desc,
          'Deskripsi Tambahan': desc,
          kondisi: kondisi,
          'Kondisi': kondisi,
          soh: soh,
          'Stok SOH': soh,
          unit: unit,
          'Satuan': unit,
          binloc: binloc,
          'Lokasi Rak': binloc,
          warehouse_unit: gudang,
          unit_kerja: gudang,
          'Gudang': gudang,
          bidang: bidangVal,
          'Bidang': bidangVal,
          category: bidangVal,
          'Kategori': bidangVal
        });
      });
    }, (processed, total) => {
      const pct = Math.round((processed / total) * 100);
      if (msgEl) {
        msgEl.textContent = `Memvalidasi & memetakan data: ${processed.toLocaleString()} / ${total.toLocaleString()} (${pct}%)...`;
      }
    });

    if (rawItems.length === 0) {
      throw new Error("Tidak ada item dengan Stock Code valid yang berhasil dipetakan!");
    }

    // Deduplicate by stock_code (merging duplicate stock codes if present)
    const itemMap = new Map();
    rawItems.forEach(item => {
      if (itemMap.has(item.stock_code)) {
        const existing = itemMap.get(item.stock_code);
        existing.soh += item.soh;
        existing['Stok SOH'] = existing.soh;
        if (existing.binloc === 'NO_BIN' && item.binloc !== 'NO_BIN') {
          existing.binloc = item.binloc;
          existing['Lokasi Rak'] = item.binloc;
        }
        if ((!existing.bidang || existing.bidang.startsWith('Umum')) && item.bidang && !item.bidang.startsWith('Umum')) {
          existing.bidang = item.bidang;
          existing['Bidang'] = item.bidang;
          existing.category = item.bidang;
          existing['Kategori'] = item.bidang;
        }
      } else {
        itemMap.set(item.stock_code, item);
      }
    });

    const finalItems = Array.from(itemMap.values());

    // Re-index IDs sequentially
    finalItems.forEach((it, idx) => {
      it.id = idx + 1;
    });

    // Reconcile and deduct stock with local active transactions
    const rawLogs = window.transactionLogs || [];
    const activeLogs = Array.isArray(rawLogs) ? rawLogs : Object.values(rawLogs);
    if (activeLogs.length > 0) {
      const deductionMap = new Map();
      activeLogs.forEach(tx => {
        const txSc = normalizeStockCode(tx.stock_code || tx.stockCode);
        const txQty = sanitizeNumber(tx.qty || tx.jumlah);
        if (txSc && txQty > 0 && tx.status !== 'Dibatalkan') {
          deductionMap.set(txSc, (deductionMap.get(txSc) || 0) + txQty);
        }
      });

      if (deductionMap.size > 0) {
        finalItems.forEach(it => {
          const qtyTaken = deductionMap.get(it.stock_code);
          if (qtyTaken) {
            it.soh = Math.max(0, it.soh - qtyTaken);
            it['Stok SOH'] = it.soh;
          }
        });
      }
    }

    if (msgEl) {
      msgEl.textContent = `Menyimpan ${finalItems.length.toLocaleString()} SKU ke CapstoneWarehouseDB...`;
    }

    // 1. Save to CapstoneWarehouseDB (IndexedDB)
    if (typeof window.saveMasterDataToDB === 'function') {
      await window.saveMasterDataToDB(finalItems);
    }

    // 2. Synchronize to local server.py
    if (window.API && typeof window.API.uploadDatabaseServer === 'function') {
      try {
        await window.API.uploadDatabaseServer(finalItems);
      } catch (e) {
        console.warn("Backend server sync notice:", e);
      }
    }

    // 3. Update memory state
    window.warehouseData = finalItems;
    window.itemsData = finalItems;

    // 4. Re-render UI components across tabs
    if (typeof window.updateKPIs === 'function') window.updateKPIs();
    if (typeof window.renderCatalog === 'function') window.renderCatalog();
    if (typeof window.renderVisualisasiCharts === 'function') window.renderVisualisasiCharts();

    // 5. Update timestamp display
    const timeEl = document.getElementById('timeLastUpdate');
    if (timeEl) {
      const now = new Date();
      timeEl.textContent = `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID')}`;
    }

    if (typeof window.addNotification === 'function') {
      window.addNotification(`Database master berhasil diperbarui: ${finalItems.length.toLocaleString()} SKU aktif dimuat.`);
    }

    if (msgEl) {
      msgEl.style.color = '#10b981';
      msgEl.textContent = `✅ Berhasil memproses ${finalItems.length.toLocaleString()} SKU ke database lokal!`;
    }

    setTimeout(() => {
      window.closeUploadModal();
      alert(`🎉 Database Master Berhasil Diperbarui!\n\nSebanyak ${finalItems.length.toLocaleString()} item material telah sukses dimuat ke dalam CapstoneWarehouseDB.`);
    }, 700);

  } catch (err) {
    console.error("Excel Upload Error:", err);
    if (msgEl) {
      msgEl.style.color = '#ef4444';
      msgEl.textContent = `Gagal: ${err.message}`;
    }
    alert("Terjadi kesalahan saat memproses Excel: " + err.message);
  } finally {
    if (btnProcess) {
      btnProcess.disabled = false;
      btnProcess.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Proses &amp; Muat Data Master';
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const btnOpenModal = document.getElementById('btn-buka-modal-upload');
  const btnCloseModal = document.getElementById('btn-tutup-modal-upload');
  const btnCancelModal = document.getElementById('btn-batal-modal-upload');
  const btnProcess = document.getElementById('btn-proses-dual');
  const masterInput = document.getElementById('file-master-excel');

  if (btnOpenModal) btnOpenModal.addEventListener('click', window.openUploadModal);
  if (btnCloseModal) btnCloseModal.addEventListener('click', window.closeUploadModal);
  if (btnCancelModal) btnCancelModal.addEventListener('click', window.closeUploadModal);
  if (btnProcess) btnProcess.addEventListener('click', window.processExcelUpload);

  if (masterInput) {
    masterInput.addEventListener('change', () => {
      const msgEl = document.getElementById('upload-status-msg');
      if (masterInput.files && masterInput.files[0]) {
        const f = masterInput.files[0];
        if (msgEl) {
          msgEl.style.color = '#0284c7';
          msgEl.textContent = `File terpilih: ${f.name} (${(f.size / 1024 / 1024).toFixed(2)} MB)`;
        }
      }
    });
  }
});
