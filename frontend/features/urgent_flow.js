/**
 * 4-Step Urgent Item Pickup Workflow Module
 * Capstone Smart Warehouse Dashboard
 * Features HTML5 Digital Canvas Signature & Printable Receipt Slip
 * 100% Localhost Atomic SOH Deduction & Persistence
 */

let userCanvas, userCtx, isDrawingUser = false;
let helperCanvas, helperCtx, isDrawingHelper = false;
let currentSlipStockCode = '';
let currentSlipUserName = '';
let currentSlipDateFormatted = '';

window.bindCanvasEvents = function (canvas, ctx) {
  let drawing = false;

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    let clientX = e.clientX;
    let clientY = e.clientY;

    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDraw = (e) => {
    drawing = true;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    e.preventDefault();
  };

  const draw = (e) => {
    if (!drawing) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    e.preventDefault();
  };

  const stopDraw = () => {
    drawing = false;
  };

  canvas.onmousedown = startDraw;
  canvas.onmousemove = draw;
  canvas.onmouseup = stopDraw;
  canvas.onmouseleave = stopDraw;

  canvas.ontouchstart = startDraw;
  canvas.ontouchmove = draw;
  canvas.ontouchend = stopDraw;
};

// ==============================================================
// STEP 1: OPEN URGENT PICKUP MODAL
// ==============================================================
window.openUrgentModal = function (itemId) {
  const dataset = (typeof window.getActiveDataset === 'function' ? window.getActiveDataset() : null) || window.warehouseData || [];
  const item = dataset.find(i => String(i.id) === String(itemId) || String(i.stock_code) === String(itemId));

  if (!item) {
    alert("Data material tidak ditemukan!");
    return;
  }

  const currentSoh = parseInt(item.soh !== undefined ? item.soh : 0, 10);
  if (currentSoh <= 0) {
    alert("Stok barang ini sedang habis (SOH = 0). Tidak dapat melakukan pengambilan.");
    return;
  }

  window.currentActiveItem = item;
  window.currentTxDraft = {
    itemId: item.id,
    stockCode: item.stock_code,
    itemName: window.resolveCardItemName ? window.resolveCardItemName(item) : item.name,
    unit: item.unit || 'PCS',
    binLoc: item.binloc || '-',
    warehouseUnit: item.unit_kerja || 'Unit 1&2',
    soh: currentSoh
  };

  // Populate UI
  const elStockCode = document.getElementById('urgentStockCode');
  const elUnit = document.getElementById('urgentWarehouseUnit');
  const elName = document.getElementById('urgentItemName');
  const elDesc = document.getElementById('urgentBrandDesc');
  const elSoh = document.getElementById('urgentSoh');
  const elBinloc = document.getElementById('urgentBinloc');
  const elBinlocInput = document.getElementById('urgentBinlocInput');
  const elQty = document.getElementById('urgentQtyTaken');
  const elDate = document.getElementById('urgentDate');
  const elHelper = document.getElementById('urgentHelperName');

  if (elStockCode) elStockCode.textContent = item.stock_code;
  if (elUnit) elUnit.textContent = item.unit_kerja || 'Unit 1&2';
  if (elName) elName.textContent = window.resolveCardItemName ? window.resolveCardItemName(item) : item.name;
  if (elDesc) elDesc.textContent = `[${item.brand || '-'}] ${item.description || '-'}`;
  if (elSoh) elSoh.textContent = `${currentSoh} ${item.unit || 'PCS'}`;
  if (elBinloc) elBinloc.textContent = item.binloc || '-';
  if (elBinlocInput) elBinlocInput.value = item.binloc || '-';

  if (elQty) {
    elQty.value = 1;
    elQty.max = currentSoh;
  }

  const nowStr = new Date().toLocaleString('id-ID');
  if (elDate) elDate.value = nowStr;

  // Populate helper options
  if (elHelper) {
    elHelper.innerHTML = `
      <option value="Petugas Gudang A (Helper Unit 1-2)">Petugas Gudang A (Helper Unit 1-2)</option>
      <option value="Petugas Gudang B (Helper Unit 9)">Petugas Gudang B (Helper Unit 9)</option>
      <option value="Petugas Gudang C (Helper Logistik)">Petugas Gudang C (Helper Logistik)</option>
    `;
  }

  // Populate User Datalist
  if (typeof window.renderDatalistUser === 'function') {
    window.renderDatalistUser();
  }

  const modal = document.getElementById('urgentModal');
  if (modal) {
    modal.classList.add('active', 'show');
    modal.style.display = 'flex';
  }
};

window.closeUrgentModal = function () {
  const modal = document.getElementById('urgentModal');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
  }
};

// ==============================================================
// STEP 1 -> STEP 2: SUBMIT FORM & PROCEED TO USER SIGNATURE
// ==============================================================
window.handleUrgentFormSubmit = function (e) {
  if (e) e.preventDefault();

  const userNameInput = document.getElementById('urgentUserName');
  const helperSelect = document.getElementById('urgentHelperName');
  const qtyInput = document.getElementById('urgentQtyTaken');
  const bidangSelect = document.getElementById('urgentBidang');
  const dateInput = document.getElementById('urgentDate');

  const userName = userNameInput ? userNameInput.value.trim() : '';
  const helperName = helperSelect ? helperSelect.value : 'Helper';
  const qty = parseInt(qtyInput ? qtyInput.value : 1, 10);
  const bidang = bidangSelect ? bidangSelect.value : 'Pemeliharaan';
  const dispatchDate = dateInput ? dateInput.value : new Date().toLocaleString('id-ID');

  if (!userName) {
    alert("Harap masukkan nama pemohon/user yang mengambil!");
    return;
  }

  const currentSoh = window.currentTxDraft.soh || 0;
  if (qty <= 0 || qty > currentSoh) {
    alert(`Kuantitas tidak valid! Stok tersedia saat ini: ${currentSoh}`);
    return;
  }

  // Save to draft
  window.currentTxDraft.userName = userName;
  window.currentTxDraft.helperName = helperName;
  window.currentTxDraft.qtyTaken = qty;
  window.currentTxDraft.userBidang = bidang;
  window.currentTxDraft.dispatchDate = dispatchDate;

  // Close Step 1 Modal
  window.closeUrgentModal();

  // Open Step 2 User Signature Modal
  window.openUserSignatureModal();
};

// ==============================================================
// STEP 2: USER SIGNATURE MODAL
// ==============================================================
window.openUserSignatureModal = function () {
  const modal = document.getElementById('sigUserModal');
  if (modal) {
    modal.classList.add('active', 'show');
    modal.style.display = 'flex';
  }

  userCanvas = document.getElementById('userSigCanvas');
  if (userCanvas) {
    userCanvas.width = 460;
    userCanvas.height = 180;
    userCtx = userCanvas.getContext('2d');
    userCtx.lineWidth = 2.5;
    userCtx.lineCap = 'round';
    userCtx.lineJoin = 'round';
    userCtx.strokeStyle = '#0284c7';
    userCtx.clearRect(0, 0, userCanvas.width, userCanvas.height);
    window.bindCanvasEvents(userCanvas, userCtx);
  }
};

window.closeUserSignatureModal = function () {
  const modal = document.getElementById('sigUserModal');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
  }
};

window.clearUserSignature = function () {
  if (userCanvas && userCtx) {
    userCtx.clearRect(0, 0, userCanvas.width, userCanvas.height);
  }
};

window.submitUserSignature = function () {
  if (userCanvas) {
    window.currentTxDraft.userSignature = userCanvas.toDataURL('image/png');
  }
  window.closeUserSignatureModal();
  window.openHelperSignatureModal();
};

// ==============================================================
// STEP 3: HELPER SIGNATURE MODAL
// ==============================================================
window.openHelperSignatureModal = function () {
  const modal = document.getElementById('sigHelperModal');
  if (modal) {
    modal.classList.add('active', 'show');
    modal.style.display = 'flex';
  }

  helperCanvas = document.getElementById('helperSigCanvas');
  if (helperCanvas) {
    helperCanvas.width = 460;
    helperCanvas.height = 180;
    helperCtx = helperCanvas.getContext('2d');
    helperCtx.lineWidth = 2.5;
    helperCtx.lineCap = 'round';
    helperCtx.lineJoin = 'round';
    helperCtx.strokeStyle = '#047857';
    helperCtx.clearRect(0, 0, helperCanvas.width, helperCanvas.height);
    window.bindCanvasEvents(helperCanvas, helperCtx);
  }
};

window.closeHelperSignatureModal = function () {
  const modal = document.getElementById('sigHelperModal');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
  }
};

window.clearHelperSignature = function () {
  if (helperCanvas && helperCtx) {
    helperCtx.clearRect(0, 0, helperCanvas.width, helperCanvas.height);
  }
};

// ==============================================================
// STEP 3 -> STEP 4: SUBMIT TRANSACTION, DEDUCT SOH & RENDER SLIP
// ==============================================================
window.submitHelperSignature = async function (e) {
  if (e) e.preventDefault();

  if (helperCanvas) {
    window.currentTxDraft.helperSignature = helperCanvas.toDataURL('image/png');
  }

  window.closeHelperSignatureModal();

  // Process Transaction
  const draft = window.currentTxDraft || {};
  const stockCode = draft.stockCode;
  const qtyTaken = draft.qtyTaken || 1;

  // 1. Deduct SOH in local dataset
  const dataset = window.warehouseData || [];
  const targetItem = dataset.find(item => item && (item.stock_code === stockCode || item.id === draft.itemId));

  if (!targetItem) {
    alert("Item tidak ditemukan di master data!");
    return;
  }

  const initialSoh = parseInt(targetItem.soh || 0, 10);
  if (initialSoh < qtyTaken) {
    alert(`Stok fisik tidak mencukupi (${initialSoh} tersisa)!`);
    return;
  }

  const finalSoh = Math.max(0, initialSoh - qtyTaken);
  targetItem.soh = finalSoh;

  // Save to IndexedDB
  await window.saveMasterDataToDB(dataset);

  // Generate Tx Code & Log
  const txCode = `TX-${Math.floor(100000 + Math.random() * 900000)}`;
  const timestamp = new Date().toLocaleString('id-ID');

  const effectiveBinloc = draft.binLoc || targetItem.binloc || targetItem['Lokasi Rak'] || targetItem.lokasi_rak || '-';

  const newLog = {
    tx_code: txCode,
    kodeTx: txCode,
    date: timestamp,
    waktu: timestamp,
    stock_code: targetItem.stock_code,
    stockCode: targetItem.stock_code,
    item_name: targetItem.name,
    namaMaterial: targetItem.name,
    qty: qtyTaken,
    jumlah: qtyTaken,
    unit: targetItem.unit || 'PCS',
    user_name: draft.userName || 'Petugas',
    teknisi: draft.userName || 'Petugas',
    helper_name: draft.helperName || 'Helper',
    helper: draft.helperName || 'Helper',
    bidang: draft.userBidang || 'Pemeliharaan',
    bidangKerja: draft.userBidang || 'Pemeliharaan',
    binloc: effectiveBinloc,
    warehouse_unit: targetItem.unit_kerja || 'Unit 1&2',
    tx_type: "Urgent (Tanpa IR)",
    status: "Belum Terbit",
    jenis: "Belum Terbit",
    user_signature: draft.userSignature || '',
    helper_signature: draft.helperSignature || ''
  };

  if (!window.transactionLogs) window.transactionLogs = [];
  window.transactionLogs.unshift(newLog);

  // Persist transaction log locally
  try {
    localStorage.setItem('capstone_tx_logs', JSON.stringify(window.transactionLogs));
  } catch (err) {}

  // Trigger Smart Pick-to-Light (Hardware & Digital Twin)
  const ptlPayload = {
    txCode: newLog.tx_code || newLog.kodeTx,
    stockCode: newLog.stock_code || newLog.stockCode,
    namaMaterial: newLog.namaMaterial || newLog.item_name,
    qty: newLog.qty || newLog.jumlah,
    binloc: effectiveBinloc
  };
  try {
    if (typeof window.triggerPickToLightFlow === 'function') {
      window.triggerPickToLightFlow(ptlPayload);
    }
  } catch (ptlErr) {
    console.warn("Pick-to-Light non-blocking trigger notice:", ptlErr);
  }

  // Sync to local server.py in background
  if (window.API && typeof window.API.takeItemUrgent === 'function') {
    window.API.takeItemUrgent({
      txCode: newLog.tx_code || newLog.kodeTx,
      stockCode: targetItem.stock_code,
      itemId: targetItem.id,
      qtyTaken: qtyTaken,
      userName: draft.userName,
      helperName: draft.helperName,
      userBidang: draft.userBidang,
      binLoc: effectiveBinloc,
      binloc: effectiveBinloc,
      userSignature: draft.userSignature,
      helperSignature: draft.helperSignature
    }).catch(err => console.warn("Background API take item notice:", err));
  }

  // Refresh UI
  if (typeof window.updateKPIs === 'function') window.updateKPIs();
  if (typeof window.renderCatalog === 'function') window.renderCatalog();
  if (typeof window.renderHistory === 'function') window.renderHistory();
  if (typeof window.renderVisualisasiCharts === 'function') window.renderVisualisasiCharts();

  // Add Notification
  if (typeof window.addNotification === 'function') {
    window.addNotification(`Pengambilan: ${qtyTaken} ${targetItem.name} oleh ${draft.userName}`);
  }

  // Simpan log terakhir untuk tombol "Lihat / Cetak Slip Bukti"
  window.lastCompletedTxLog = newLog;

  // Tampilkan langsung Denah Penunjuk Arah Rak Interaktif (Flowing Guide Path)
  // tepat saat lampu LED & Buzzer fisik di maket mulai berkedip & berbunyi
  if (typeof window.openDigitalTwinModal === 'function') {
    window.openDigitalTwinModal(ptlPayload.txCode);
  } else {
    window.renderSlipModal(newLog);
  }
};

window.openLastSlipFromFloorMap = function () {
  window.closeDigitalTwinModal();
  const txToShow = window.lastCompletedTxLog || (window.transactionLogs && window.transactionLogs[0]);
  if (txToShow && typeof window.renderSlipModal === 'function') {
    window.renderSlipModal(txToShow);
  }
};

// ==============================================================
// STEP 4: RENDER & PRINT RECEIPT SLIP
// ==============================================================
window.renderSlipModal = function (txLog) {
  const modal = document.getElementById('slipModal');
  const container = document.getElementById('slipContainer');
  const previewLoading = document.getElementById('preview-loading');
  const btnPrint = document.getElementById('btn-print-slip');

  if (!modal || !container) return;

  if (previewLoading) previewLoading.style.display = 'none';
  if (container) container.style.display = 'block';
  if (btnPrint) {
    btnPrint.style.display = 'inline-flex';
    btnPrint.disabled = false;
  }

  modal.classList.add('active', 'show');
  modal.style.display = 'flex';

  const tx = txLog || {};
  const txCode = tx.tx_code || 'TX-000000';
  const txDate = tx.date || new Date().toLocaleString('id-ID');
  const itemName = tx.item_name || 'Material Item';
  const stockCode = tx.stock_code || 'SKU-000';
  const qty = tx.qty || 1;
  const unit = tx.unit || 'PCS';
  const binloc = tx.binloc || '-';
  const warehouse = tx.warehouse_unit || 'Gudang Logistik';
  const bidang = tx.bidang || '-';
  const userName = tx.user_name || 'Pemohon';
  const helperName = tx.helper_name || 'Helper Gudang';
  const userSig = tx.user_signature || '';
  const helperSig = tx.helper_signature || '';

  const isSudahTerbit = tx.status === 'Sudah Terbit' || tx.jenis === 'Sudah Terbit' || Boolean(tx.ir_number);
  const statusColor = isSudahTerbit ? '#10b981' : '#ef4444';
  const statusText = isSudahTerbit ? 'IR SUDAH TERBIT' : 'IR BELUM TERBIT';

  container.innerHTML = `
    <div id="slipContent" style="background: #ffffff; padding: 24px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: 'Inter', sans-serif; color: #1e293b;">
      <!-- Header Kop Surat -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 16px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <img src="assets/img/logo-capstone.svg" alt="Logo" style="width: 44px; height: 44px; object-fit: contain;">
          <div>
            <h2 style="margin: 0; font-size: 16px; font-weight: 800; color: #0284c7; letter-spacing: 0.5px;">CAPSTONE SMART WAREHOUSE</h2>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b; font-weight: 600;">Sistem Manajemen Inventori & Logistik Standalone</p>
          </div>
        </div>
        <div style="text-align: right;">
          <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 800; border-radius: 4px; background: ${isSudahTerbit ? '#ecfdf5' : '#fef2f2'}; color: ${statusColor}; border: 1px solid ${statusColor};">
            ${statusText}
          </span>
          <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Kode: <strong style="color: #0f172a;">${txCode}</strong></div>
        </div>
      </div>

      <!-- Status Lampu Pick-to-Light -->
      <div style="margin-bottom: 16px; padding: 12px 16px; background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1.5px solid #10b981; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 12px; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.1);">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="width: 36px; height: 36px; border-radius: 8px; background: #10b981; color: white; display: flex; align-items: center; justify-content: center; font-size: 18px; box-shadow: 0 0 12px rgba(16, 185, 129, 0.4); flex-shrink: 0;">
            <i class="fa-solid fa-lightbulb"></i>
          </div>
          <div>
            <div style="font-size: 13px; font-weight: 800; color: #065f46; display: flex; align-items: center; gap: 6px;">
              Smart Pick-to-Light Aktif
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10b981; animation: ptl-dot-blink 1.2s infinite;"></span>
            </div>
            <div style="font-size: 11px; color: #047857; margin-top: 2px;">
              Lampu indikator rak otomatis menyala di <strong>${binloc}</strong> untuk memandu pengambilan material.
            </div>
          </div>
        </div>
        <button type="button" class="btn" onclick="window.openDigitalTwinModal('${txCode}')" style="background: #0284c7; color: white; font-weight: 700; font-size: 11px; padding: 7px 12px; border-radius: 6px; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; box-shadow: 0 2px 6px rgba(2, 132, 199, 0.3);">
          <i class="fa-solid fa-cubes"></i> Lihat Denah Rak (Digital Twin)
        </button>
      </div>

      <h3 style="text-align: center; margin: 0 0 16px 0; font-size: 14px; font-weight: 800; color: #112a46; text-transform: uppercase; letter-spacing: 0.5px;">
        SLIP BUKTI SERAH TERIMA PENGAMBILAN MATERIAL
      </h3>

      <!-- Detail Transaksi Table -->
      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px;">
        <tr>
          <td style="padding: 6px 8px; width: 30%; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Waktu Pengambilan</td>
          <td style="padding: 6px 8px; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${txDate}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Stock Code (SKU)</td>
          <td style="padding: 6px 8px; font-weight: 700; color: #0284c7; border-bottom: 1px solid #f1f5f9;">${stockCode}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Nama Material</td>
          <td style="padding: 6px 8px; font-weight: 800; color: #0f172a; border-bottom: 1px solid #f1f5f9;">${itemName}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Jumlah Diambil</td>
          <td style="padding: 6px 8px; font-weight: 800; color: #d97706; border-bottom: 1px solid #f1f5f9;">${qty} ${unit}</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Lokasi Binloc / Gudang</td>
          <td style="padding: 6px 8px; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${binloc} (${warehouse})</td>
        </tr>
        <tr>
          <td style="padding: 6px 8px; font-weight: 600; color: #64748b; border-bottom: 1px solid #f1f5f9;">Bidang / Keperluan</td>
          <td style="padding: 6px 8px; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${bidang}</td>
        </tr>
      </table>

      <!-- Tanda Tangan Section -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 14px; text-align: center;">
        <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; background: #fafafa;">
          <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px;">Penerima / Teknisi</div>
          <div style="height: 70px; display: flex; align-items: center; justify-content: center;">
            ${userSig ? `<img src="${userSig}" alt="TTD User" style="max-height: 65px; max-width: 160px; object-fit: contain;">` : '<span style="color: #94a3b8; font-size: 11px; font-style: italic;">[TTD Digital Tercatat]</span>'}
          </div>
          <div style="font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 4px; border-top: 1px dashed #cbd5e1; padding-top: 4px;">
            ${userName}
          </div>
        </div>

        <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; background: #fafafa;">
          <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px;">Petugas Helper Gudang</div>
          <div style="height: 70px; display: flex; align-items: center; justify-content: center;">
            ${helperSig ? `<img src="${helperSig}" alt="TTD Helper" style="max-height: 65px; max-width: 160px; object-fit: contain;">` : '<span style="color: #94a3b8; font-size: 11px; font-style: italic;">[TTD Digital Tercatat]</span>'}
          </div>
          <div style="font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 4px; border-top: 1px dashed #cbd5e1; padding-top: 4px;">
            ${helperName}
          </div>
        </div>
      </div>

      <div style="margin-top: 14px; font-size: 10px; color: #94a3b8; text-align: center;">
        Dicetak secara otomatis oleh Capstone Smart Warehouse Dashboard &bull; Dokumen sah serah terima material fisik
      </div>
    </div>
  `;
};

window.closeSlipModal = function () {
  const modal = document.getElementById('slipModal');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
  }
};

window.printSlip = function () {
  window.print();
};

// ==============================================================
// STEP 5: SMART PICK-TO-LIGHT (IOT & DIGITAL TWIN RACK)
// ==============================================================
window.activePickToLights = [];
window.currentViewingTxCode = null;

// Color palette for simultaneous multi-urgent pick
const PTL_PALETTE = [
  { name: "Cyan Biru", hex: "#00d2ff", rgb: [0, 210, 255] },
  { name: "Hijau Neon", hex: "#10dc60", rgb: [16, 220, 96] },
  { name: "Kuning Oranye", hex: "#ffaa00", rgb: [255, 170, 0] },
  { name: "Ungu Magenta", hex: "#da36ff", rgb: [218, 54, 255] },
  { name: "Merah Terang", hex: "#ff2d55", rgb: [255, 45, 85] }
];

const RACK_5_9_MAP = {
  5: { lamp_number: 5, led_pin: 25, buzzer_pin: 26, slot: "Slot 05", rack: "Rak 05" },
  6: { lamp_number: 6, led_pin: 33, buzzer_pin: 27, slot: "Slot 06", rack: "Rak 06" },
  7: { lamp_number: 7, led_pin: 32, buzzer_pin: 14, slot: "Slot 07", rack: "Rak 07" },
  8: { lamp_number: 8, led_pin: 16, buzzer_pin: 18, slot: "Slot 08", rack: "Rak 08" },
  9: { lamp_number: 9, led_pin: 17, buzzer_pin: 19, slot: "Slot 09", rack: "Rak 09" }
};

window.parseBinlocClient = function (binloc) {
  const s = String(binloc || '').trim();
  if (!s || s === '-') {
    const hw = RACK_5_9_MAP[5];
    return {
      zone: "Gudang Utama - Rak 05",
      rack: "Rak 05",
      level: "Tingkat 1",
      slot: "Slot 05",
      led_index: 4,
      lamp_number: 5,
      gpio_pin: hw.led_pin,
      led_gpio: hw.led_pin,
      buzzer_gpio: hw.buzzer_pin,
      audio_pattern: "titt.. titt.. titt.. (1200ms non-blocking cycle)",
      raw: s
    };
  }

  const digits = s.match(/\d+/g);
  let targetRack = 7;
  if (digits && digits.length > 0) {
    const lastNumStr = digits[digits.length - 1];
    const lastTwo = parseInt(lastNumStr.length >= 2 ? lastNumStr.slice(-2) : lastNumStr, 10);
    if ([5, 6, 7, 8, 9].includes(lastTwo)) {
      targetRack = lastTwo;
    } else {
      targetRack = 5 + ((lastTwo - 1) % 5);
    }
  } else {
    let sum = 0;
    for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
    targetRack = 5 + (sum % 5);
  }

  const hw = RACK_5_9_MAP[targetRack];
  return {
    zone: `Gudang Utama - Rak ${String(targetRack).padStart(2, '0')}`,
    rack: `Rak ${String(targetRack).padStart(2, '0')}`,
    level: "Tingkat 1",
    slot: `Slot ${String(targetRack).padStart(2, '0')}`,
    led_index: targetRack - 1,
    lamp_number: targetRack,
    gpio_pin: hw.led_pin,
    led_gpio: hw.led_pin,
    buzzer_gpio: hw.buzzer_pin,
    audio_pattern: "titt.. titt.. titt.. (1200ms non-blocking cycle)",
    raw: s
  };
};

// Audio chime using Web Audio API
window.playChimeSound = function () {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1320, now + 0.1);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.start(now);
    osc.stop(now + 0.36);
  } catch (e) {
    // Audio optional/silent fallback
  }
};

window.triggerPickToLightFlow = async function (payload) {
  const coord = window.parseBinlocClient(payload.binloc);
  const colorInfo = PTL_PALETTE[0]; // Cyan Biru default

  const localLight = {
    txCode: payload.txCode,
    stockCode: payload.stockCode,
    namaMaterial: payload.namaMaterial,
    qty: payload.qty,
    binloc: payload.binloc,
    coordinate: coord,
    rack: coord.rack,
    level: coord.level,
    slot: coord.slot,
    zone: coord.zone,
    led_index: coord.led_index,
    lamp_number: coord.lamp_number,
    gpio_pin: coord.gpio_pin,
    led_gpio: coord.led_gpio,
    buzzer_gpio: coord.buzzer_gpio,
    audio_pattern: coord.audio_pattern,
    color: colorInfo.rgb,
    color_hex: colorInfo.hex,
    color_name: colorInfo.name,
    timestamp: Date.now() / 1000,
    status: 'ACTIVE'
  };

  // Single-Active-Lamp Rule di Client
  window.activePickToLights = [localLight];

  // Play chime and render floating banner
  window.playChimeSound();
  window.renderPickToLightBanner();

  // Call API in background
  if (window.API && typeof window.API.triggerPickToLight === 'function') {
    try {
      const res = await window.API.triggerPickToLight(payload);
      if (res && res.light) {
        window.activePickToLights = [Object.assign(localLight, res.light)];
        window.renderPickToLightBanner();
      }
    } catch (err) {
      console.warn("API triggerPickToLight notice:", err);
    }
  }
};

window.renderPickToLightBanner = function () {
  const container = document.getElementById('pick-to-light-banner-container');
  if (!container) return;

  if (!window.activePickToLights || window.activePickToLights.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = window.activePickToLights.map(light => {
    return `
      <div id="ptl-banner-${light.txCode}" style="background: rgba(15, 23, 42, 0.95); border: 2px solid ${light.color_hex}; border-radius: 12px; padding: 12px 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.5), 0 0 20px ${light.color_hex}55; color: #f8fafc; display: flex; justify-content: space-between; align-items: center; gap: 12px; backdrop-filter: blur(8px); animation: ptl-pulse-glow 2s infinite ease-in-out;">
        <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: ${light.color_hex}; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 14px ${light.color_hex}; flex-shrink: 0; position: relative;">
            <i class="fa-solid fa-lightbulb" style="color: #0f172a; font-size: 16px;"></i>
          </div>
          <div style="min-width: 0;">
            <div style="font-size: 12px; font-weight: 800; color: ${light.color_hex}; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
              <span>PICK-TO-LIGHT &amp; AUDIO AKTIF: ${light.rack} &bull; ${light.slot}</span>
              <span style="font-size: 10px; background: ${light.color_hex}; color: #0f172a; padding: 1px 6px; border-radius: 4px; font-weight: 800;">LED (GPIO ${light.led_gpio || light.gpio_pin})</span>
              <span style="font-size: 10px; background: #f59e0b; color: #0f172a; padding: 1px 6px; border-radius: 4px; font-weight: 800; display: flex; align-items: center; gap: 3px;">
                <i class="fa-solid fa-volume-high"></i> BUZZER (GPIO ${light.buzzer_gpio || 14})
              </span>
            </div>
            <div style="font-size: 11px; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px;">
              <b>${light.qty}x</b> ${light.namaMaterial} &bull; Binloc: <code style="color: #38bdf8;">${light.binloc}</code> &bull; Pola Suara: <span style="color: #fbbf24; font-weight: 700;">titt.. titt.. titt..</span>
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
          <button type="button" onclick="window.openDigitalTwinModal('${light.txCode}')" style="background: #0284c7; color: white; border: none; font-size: 11px; font-weight: 700; padding: 7px 12px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(2,132,199,0.4);">
            <i class="fa-solid fa-route"></i> Denah Alir Rak
          </button>
          <button type="button" onclick="window.dismissPickToLight('${light.txCode}')" style="background: #ef4444; color: white; border: none; font-size: 11px; font-weight: 700; padding: 7px 12px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(239,68,68,0.4);" title="Selesai Ambil / Matikan Lampu & Buzzer">
            <i class="fa-solid fa-power-off"></i> Selesai / Matikan
          </button>
        </div>
      </div>
    `;
  }).join('');
};

window.dismissPickToLight = async function (txCode) {
  const lastLightRef = (window.activePickToLights && window.activePickToLights[0]) || window.currentFloorMapLight || null;
  window.activePickToLights = [];
  window.renderPickToLightBanner();

  // Hentikan aliran garis & padamkan kedipan rak pada Denah Interaktif secara langsung jika sedang terbuka
  const modal = document.getElementById('modal-digital-twin-rack');
  if (modal && modal.style.display === 'flex' && lastLightRef) {
    const inactiveLight = Object.assign({}, lastLightRef, { status: 'OFF' });
    window.currentFloorMapLight = inactiveLight;
    const gridContainer = document.getElementById('digital-twin-rack-grid');
    if (gridContainer && typeof window.buildFloorMapContainerHtml === 'function') {
      gridContainer.innerHTML = window.buildFloorMapContainerHtml(inactiveLight, false);
    }
  }

  if (window.currentViewingTxCode === txCode || !txCode || txCode === 'ALL') {
    const statusEl = document.getElementById('digital-twin-footer-status');
    if (statusEl) {
      statusEl.innerHTML = `<span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #64748b;"></span> Aliran arah dihentikan &bull; Lampu LED &amp; Buzzer telah dimatikan`;
    }
    const btnTurnOff = document.getElementById('btn-dt-turn-off');
    if (btnTurnOff) {
      btnTurnOff.disabled = true;
      btnTurnOff.style.opacity = '0.5';
      btnTurnOff.style.cursor = 'not-allowed';
      btnTurnOff.innerHTML = '<i class="fa-solid fa-check"></i> Lampu &amp; Buzzer Telah Mati';
    }
  }

  if (typeof window.addNotification === 'function') {
    window.addNotification(`Lampu dan Buzzer Pick-to-Light telah dimatikan.`);
  }

  if (window.API && typeof window.API.turnOffPickToLight === 'function') {
    try {
      await window.API.turnOffPickToLight(txCode || 'ALL', 'UI_DASHBOARD');
    } catch (e) {
      console.warn("API turnOffPickToLight notice:", e);
    }
  }
};

window.dismissPickToLightCurrent = function () {
  window.dismissPickToLight(window.currentViewingTxCode || 'ALL');
};

// Fungsi Uji Cepat Sidang Capstone (Langsung Menyalakan Rak 5 s/d 9 + Denah Alir)
window.testQuickRack = async function (rackNum) {
  const sampleBinlocs = {
    5: 'PCB 080305',
    6: 'PCB 080306',
    7: '020307',
    8: '070308',
    9: '060309'
  };
  const dummyPayload = {
    txCode: `TX-TEST-RAK0${rackNum}`,
    stockCode: `100${rackNum}`,
    namaMaterial: `Material Uji Coba Rak 0${rackNum}`,
    qty: 1,
    binloc: sampleBinlocs[rackNum] || `02030${rackNum}`,
    slot: rackNum
  };
  await window.triggerPickToLightFlow(dummyPayload);
  window.openDigitalTwinModal(`TX-TEST-RAK0${rackNum}`);
};

/**
 * Membangun SVG Denah Penunjuk Arah Rak Interaktif (100% sesuai sketsa tangan user)
 *
 *              +-----------------+
 *              |      RAK 9      |
 *              +--------+--------+
 *                       |
 * +---------------+     |     +---------------+
 * |     RAK 7     +-----+-----+     RAK 8     |
 * +---------------+     |     +---------------+
 *                       |
 * +---------------+     |     +---------------+
 * |     RAK 5     +-----+-----+     RAK 6     |
 * +---------------+     |     +---------------+
 *                       |
 *              +--------+--------+
 *              |    Komputer     |
 *              +-----------------+
 */
window.renderPickToLightFloorMapSvg = function (targetRack, isStillActive, light) {
  // Koordinat jalur aliran dari Komputer (320, 352) -> Persimpangan Koridor -> Rak Tujuan
  const guidePaths = {
    5: 'M 320 352 L 320 273 L 210 273',
    6: 'M 320 352 L 320 273 L 430 273',
    7: 'M 320 352 L 320 161 L 210 161',
    8: 'M 320 352 L 320 161 L 430 161',
    9: 'M 320 352 L 320 82'
  };

  // Titik panah masuk tepat di mulut Rak Tujuan
  const entryArrows = {
    5: '222,265 208,273 222,281',
    6: '418,265 432,273 418,281',
    7: '222,153 208,161 222,169',
    8: '418,153 432,161 418,169',
    9: '312,94 320,80 328,94'
  };

  // Arah teks pandu jalan
  const routeInstructions = {
    5: 'Dari Komputer -> Lurus ke Persimpangan 1 -> Belok KIRI ke RAK 5',
    6: 'Dari Komputer -> Lurus ke Persimpangan 1 -> Belok KANAN ke RAK 6',
    7: 'Dari Komputer -> Lurus ke Persimpangan 2 -> Belok KIRI ke RAK 7',
    8: 'Dari Komputer -> Lurus ke Persimpangan 2 -> Belok KANAN ke RAK 8',
    9: 'Dari Komputer -> Lurus Terus ke Ujung Koridor -> RAK 9'
  };

  const rackNodes = [
    { num: 9, x: 215, y: 16,  w: 210, h: 66, led: 'D17', buz: 'D19' },
    { num: 7, x: 24,  y: 128, w: 186, h: 66, led: 'D32', buz: 'D14' },
    { num: 8, x: 430, y: 128, w: 186, h: 66, led: 'D16', buz: 'D18' },
    { num: 5, x: 24,  y: 240, w: 186, h: 66, led: 'D25', buz: 'D26/D21' },
    { num: 6, x: 430, y: 240, w: 186, h: 66, led: 'D33', buz: 'D27/D22' }
  ];

  const activePathD = guidePaths[targetRack] || guidePaths[7];
  const entryArrowPts = entryArrows[targetRack] || entryArrows[7];
  const routeHint = routeInstructions[targetRack] || routeInstructions[7];

  const rackBoxesSvg = rackNodes.map(r => {
    const isTarget = isStillActive && (r.num === targetRack);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    if (isTarget) {
      return `
        <g id="svg-rack-node-${r.num}" class="ptl-svg-rack-active" style="transform-box: fill-box; transform-origin: center; cursor: pointer;" onclick="window.testQuickRack(${r.num})">
          <!-- Outer Glow Aura -->
          <rect x="${r.x - 4}" y="${r.y - 4}" width="${r.w + 8}" height="${r.h + 8}" rx="13" fill="rgba(16, 220, 96, 0.22)" stroke="#10dc60" stroke-width="2" filter="url(#ptl-svg-glow-green)" />
          <!-- Active Target Box -->
          <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" fill="url(#ptl-active-rack-grad)" stroke="#10dc60" stroke-width="3" />
          <!-- Blinking Status Dot -->
          <circle cx="${r.x + 18}" cy="${r.y + 18}" r="5.5" fill="#10dc60" />
          <!-- Title -->
          <text x="${cx}" y="${r.y + 25}" text-anchor="middle" fill="#ffffff" font-family="Montserrat, Inter, sans-serif" font-weight="900" font-size="16" letter-spacing="1">RAK ${r.num}</text>
          <!-- Buzzer Sync Indicator -->
          <text x="${cx}" y="${r.y + 43}" text-anchor="middle" fill="#fde047" font-family="Inter, sans-serif" font-weight="800" font-size="10.5">🔊 titt.. titt.. titt..</text>
          <!-- GPIO Pinout -->
          <text x="${cx}" y="${r.y + 58}" text-anchor="middle" fill="#a7f3d0" font-family="Inter, sans-serif" font-weight="700" font-size="9.5">LED ${r.led} &bull; BUZ ${r.buz} (AMBIL!)</text>
        </g>
      `;
    }

    return `
      <g id="svg-rack-node-${r.num}" style="cursor: pointer;" onclick="window.testQuickRack(${r.num})">
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" fill="#0f172a" stroke="#334155" stroke-width="2" />
        <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#cbd5e1" font-family="Montserrat, Inter, sans-serif" font-weight="800" font-size="15" letter-spacing="0.8">RAK ${r.num}</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#64748b" font-family="Inter, sans-serif" font-weight="600" font-size="10">LED ${r.led} &bull; BUZ ${r.buz}</text>
      </g>
    `;
  }).join('');

  const activeFlowSvg = isStillActive ? `
    <g id="svg-flowing-guide-group">
      <!-- Glow Underlay Path -->
      <path d="${activePathD}" fill="none" stroke="#00d2ff" stroke-width="14" stroke-opacity="0.28" stroke-linecap="round" stroke-linejoin="round" filter="url(#ptl-svg-glow-cyan)" />
      <!-- Hidden reference path for animateMotion -->
      <path id="ptl-active-motion-path" d="${activePathD}" fill="none" stroke="none" />
      <!-- Flowing Animated Dashed Beam (Komputer -> Target RAK) -->
      <path class="ptl-flowing-beam" d="${activePathD}" fill="none" stroke="url(#ptl-beam-grad)" stroke-width="6.5" stroke-dasharray="16 14" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Entry Arrowhead at Target Rack -->
      <polygon points="${entryArrowPts}" fill="#10dc60" filter="url(#ptl-svg-glow-green)" class="ptl-svg-rack-active" />
      <!-- 3 Glowing Traveling Directional Arrows along path from Komputer -> Target RAK -->
      <g>
        <polygon points="-7,-5 8,0 -7,5 -3,0" fill="#fde047" filter="url(#ptl-svg-glow-cyan)">
          <animateMotion dur="1.8s" begin="0s" repeatCount="indefinite" rotate="auto">
            <mpath href="#ptl-active-motion-path" />
          </animateMotion>
        </polygon>
        <polygon points="-7,-5 8,0 -7,5 -3,0" fill="#10dc60" filter="url(#ptl-svg-glow-green)">
          <animateMotion dur="1.8s" begin="0.6s" repeatCount="indefinite" rotate="auto">
            <mpath href="#ptl-active-motion-path" />
          </animateMotion>
        </polygon>
        <polygon points="-7,-5 8,0 -7,5 -3,0" fill="#38bdf8" filter="url(#ptl-svg-glow-cyan)">
          <animateMotion dur="1.8s" begin="1.2s" repeatCount="indefinite" rotate="auto">
            <mpath href="#ptl-active-motion-path" />
          </animateMotion>
        </polygon>
      </g>
    </g>
  ` : '';

  return `
    <!-- Banner Panduan Rute -->
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding:8px 12px; border-radius:8px; background:${isStillActive ? 'rgba(16, 220, 96, 0.12)' : 'rgba(51, 65, 85, 0.35)'}; border:1px solid ${isStillActive ? '#10dc60' : '#475569'};">
      <div style="font-size:12px; font-weight:800; color:${isStillActive ? '#34d399' : '#94a3b8'}; display:flex; align-items:center; gap:8px;">
        <i class="fa-solid ${isStillActive ? 'fa-route' : 'fa-circle-pause'}" style="color:${isStillActive ? '#38bdf8' : '#64748b'};"></i>
        <span>${isStillActive ? routeHint : 'Jalur Penunjuk Arah Siaga (Lampu & Buzzer Dimatikan)'}</span>
      </div>
      ${isStillActive ? `
        <span class="ptl-svg-rack-active" style="font-size:10px; font-weight:900; background:#10dc60; color:#0f172a; padding:3px 8px; border-radius:999px; display:inline-flex; align-items:center; gap:5px;">
          <i class="fa-solid fa-volume-high"></i> SINKRON 1150ms (LED + BUZZER)
        </span>
      ` : `
        <span style="font-size:10px; font-weight:800; background:#334155; color:#cbd5e1; padding:3px 8px; border-radius:999px;">
          STANDBY / OFF
        </span>
      `}
    </div>

    <!-- Interactive SVG Floor Map -->
    <div style="background: radial-gradient(circle at 50% 50%, #162238 0%, #0b1221 100%); border: 1px solid #334155; border-radius: 10px; padding: 10px; display: flex; justify-content: center;">
      <svg id="ptl-floor-map-svg" viewBox="0 0 640 436" style="width: 100%; max-width: 640px; height: auto; display: block;" role="img" aria-label="Denah Penunjuk Arah Rak Pick-to-Light">
        <defs>
          <filter id="ptl-svg-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="ptl-svg-glow-green" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="ptl-beam-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#00d2ff" />
            <stop offset="50%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#10dc60" />
          </linearGradient>
          <linearGradient id="ptl-active-rack-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#065f46" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
          <linearGradient id="ptl-komputer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0369a1" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
        </defs>

        <!-- Subtle Background Blueprint Grid -->
        <g stroke="#1e293b" stroke-width="1" opacity="0.55">
          <line x1="0" y1="108" x2="640" y2="108" stroke-dasharray="4 6" />
          <line x1="0" y1="216" x2="640" y2="216" stroke-dasharray="4 6" />
          <line x1="0" y1="328" x2="640" y2="328" stroke-dasharray="4 6" />
        </g>

        <!-- Base Dim Corridors (Exact Sketch Geometry) -->
        <g id="svg-base-corridors" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Outer corridor border -->
          <path d="M 320 352 L 320 82" stroke="#334155" stroke-width="12" />
          <path d="M 210 273 L 430 273" stroke="#334155" stroke-width="12" />
          <path d="M 210 161 L 430 161" stroke="#334155" stroke-width="12" />
          <!-- Inner corridor track -->
          <path d="M 320 352 L 320 82" stroke="#1e293b" stroke-width="5" />
          <path d="M 210 273 L 430 273" stroke="#1e293b" stroke-width="5" />
          <path d="M 210 161 L 430 161" stroke="#1e293b" stroke-width="5" />
          <!-- Junction nodes -->
          <circle cx="320" cy="273" r="6" fill="#475569" stroke="#1e293b" stroke-width="2" />
          <circle cx="320" cy="161" r="6" fill="#475569" stroke="#1e293b" stroke-width="2" />
        </g>

        <!-- Active Looping Flowing Guide Path -->
        ${activeFlowSvg}

        <!-- 5 Rack Boxes (RAK 9, RAK 7, RAK 8, RAK 5, RAK 6) -->
        ${rackBoxesSvg}

        <!-- KOMPUTER Box (Bottom Center - Start Point) -->
        <g id="svg-komputer-node">
          <rect x="215" y="352" width="210" height="66" rx="10" fill="url(#ptl-komputer-grad)" stroke="${isStillActive ? '#38bdf8' : '#475569'}" stroke-width="2.5" ${isStillActive ? 'filter="url(#ptl-svg-glow-cyan)"' : ''} />
          <circle cx="320" cy="352" r="5.5" fill="${isStillActive ? '#38bdf8' : '#64748b'}" />
          <text x="320" y="381" text-anchor="middle" fill="#ffffff" font-family="Montserrat, Inter, sans-serif" font-weight="900" font-size="15" letter-spacing="0.8">💻 KOMPUTER</text>
          <text x="320" y="401" text-anchor="middle" fill="#bae6fd" font-family="Inter, sans-serif" font-weight="700" font-size="10">Meja Operator (Titik Mulai)</text>
        </g>
      </svg>
    </div>
  `;
};

window.buildFloorMapContainerHtml = function (light, isStillActive) {
  const currentActiveRack = light.lamp_number || 7;
  const svgFloorMapHtml = window.renderPickToLightFloorMapSvg(currentActiveRack, isStillActive, light);

  return `
    ${svgFloorMapHtml}

    <!-- Quick Test Bar untuk Sidang Capstone -->
    <div style="margin-top: 12px; background: #1e293b; padding: 10px 12px; border-radius: 8px; border: 1px solid #334155;">
      <div style="font-size: 10px; font-weight: 800; color: #38bdf8; text-transform: uppercase; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <i class="fa-solid fa-bolt"></i> Uji Cepat Jalur Aliran &amp; Hardware ESP32 (Klik Rak di Denah atau Tombol):
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" onclick="window.testQuickRack(5)" style="background: ${isStillActive && currentActiveRack === 5 ? '#10b981' : '#0284c7'}; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Rak 05 (D25+D26)
        </button>
        <button type="button" onclick="window.testQuickRack(6)" style="background: ${isStillActive && currentActiveRack === 6 ? '#10b981' : '#0284c7'}; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Rak 06 (D33+D27)
        </button>
        <button type="button" onclick="window.testQuickRack(7)" style="background: ${isStillActive && currentActiveRack === 7 ? '#10b981' : '#0284c7'}; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Rak 07 (D32+D14)
        </button>
        <button type="button" onclick="window.testQuickRack(8)" style="background: ${isStillActive && currentActiveRack === 8 ? '#10b981' : '#0284c7'}; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Rak 08 (D16+D18)
        </button>
        <button type="button" onclick="window.testQuickRack(9)" style="background: ${isStillActive && currentActiveRack === 9 ? '#10b981' : '#0284c7'}; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Rak 09 (D17+D19)
        </button>
        <button type="button" onclick="window.dismissPickToLight('ALL')" style="background: #ef4444; color: white; border: none; font-size: 10px; font-weight: 700; padding: 6px 10px; border-radius: 6px; cursor: pointer;">
          Padamkan Semua (OFF)
        </button>
      </div>
    </div>
  `;
};

window.openDigitalTwinModal = function (txCode) {
  const modal = document.getElementById('modal-digital-twin-rack');
  if (!modal) return;

  let light = window.activePickToLights.find(l => l.txCode === txCode);
  if (!light && window.activePickToLights.length > 0) {
    light = window.activePickToLights[0];
  }
  if (!light) {
    const lastTx = window.lastCompletedTxLog || (window.transactionLogs && window.transactionLogs[0]) || {};
    const binloc = lastTx.binloc || '020307';
    const coord = window.parseBinlocClient(binloc);
    light = {
      txCode: lastTx.tx_code || 'DEMO-RAK07',
      stockCode: lastTx.stock_code || '1328',
      namaMaterial: lastTx.namaMaterial || lastTx.item_name || 'BEARING 6205',
      qty: lastTx.qty || 1,
      binloc: binloc,
      rack: coord.rack,
      level: coord.level,
      slot: coord.slot,
      zone: coord.zone,
      led_index: coord.led_index,
      lamp_number: coord.lamp_number,
      gpio_pin: coord.gpio_pin,
      led_gpio: coord.led_gpio,
      buzzer_gpio: coord.buzzer_gpio,
      audio_pattern: coord.audio_pattern,
      color_hex: '#00d2ff',
      color_name: 'Cyan Biru',
      status: 'INACTIVE'
    };
  }

  window.currentViewingTxCode = light.txCode;
  window.currentFloorMapLight = light;

  const isStillActive = window.activePickToLights.some(l => l.txCode === light.txCode);
  const mirrorNote = light.lamp_number === 5 ? ' / Mirror D21' : (light.lamp_number === 6 ? ' / Mirror D22' : '');

  // Render Telemetry metadata (Stock Code, Nama Material, Binloc, Qty Ambil, Hardware Pins)
  const metaContainer = document.getElementById('digital-twin-meta');
  if (metaContainer) {
    metaContainer.innerHTML = `
      <div style="background: #1e293b; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155;">
        <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">Stock Code &amp; Material</div>
        <div style="font-size: 12px; font-weight: 800; color: #f8fafc; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${light.stockCode} - ${light.namaMaterial}">
          <span style="color: #38bdf8;">[${light.stockCode || '-'}]</span> ${light.namaMaterial}
        </div>
      </div>
      <div style="background: #1e293b; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155;">
        <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">Binloc &amp; Rak Target</div>
        <div style="font-size: 13px; font-weight: 800; color: #10dc60; margin-top: 2px;">
          ${light.binloc} &rarr; ${light.rack}
        </div>
      </div>
      <div style="background: #1e293b; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155;">
        <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">Qty Ambil</div>
        <div style="font-size: 15px; font-weight: 900; color: #fbbf24; margin-top: 2px;">
          ${light.qty || 1} Unit
        </div>
      </div>
      <div style="background: #1e293b; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155;">
        <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">Aktuator ESP32 (COM7)</div>
        <div style="font-size: 11px; font-weight: 800; color: #38bdf8; margin-top: 2px; display: flex; flex-direction: column; gap: 2px;">
          <span><i class="fa-solid fa-lightbulb" style="color: ${isStillActive ? '#10dc60' : '#64748b'};"></i> LED: <b>GPIO ${light.led_gpio || light.gpio_pin}</b> (${isStillActive ? 'Kedip Sinkron' : 'Mati'})</span>
          <span><i class="fa-solid fa-volume-high" style="color: ${isStillActive ? '#fbbf24' : '#64748b'};"></i> Buzzer: <b>GPIO ${light.buzzer_gpio || 14}${mirrorNote}</b></span>
        </div>
      </div>
    `;
  }

  // Update Rack Title
  const titleEl = document.getElementById('digital-twin-rack-title');
  if (titleEl) {
    titleEl.textContent = `Denah Alir Komputer -> ${light.rack} (Sinkron ESP32 COM7)`;
  }

  // Render Interactive Floor Map SVG + Quick Test Bar
  const gridContainer = document.getElementById('digital-twin-rack-grid');
  if (gridContainer) {
    gridContainer.innerHTML = window.buildFloorMapContainerHtml(light, isStillActive);
  }

  // Update Footer Button & Status
  const btnTurnOff = document.getElementById('btn-dt-turn-off');
  const statusEl = document.getElementById('digital-twin-footer-status');

  if (btnTurnOff) {
    if (isStillActive) {
      btnTurnOff.disabled = false;
      btnTurnOff.style.opacity = '1';
      btnTurnOff.style.cursor = 'pointer';
      btnTurnOff.innerHTML = '<i class="fa-solid fa-power-off"></i> Selesai Ambil / Matikan Lampu &amp; Buzzer';
    } else {
      btnTurnOff.disabled = true;
      btnTurnOff.style.opacity = '0.5';
      btnTurnOff.style.cursor = 'not-allowed';
      btnTurnOff.innerHTML = '<i class="fa-solid fa-check"></i> Lampu &amp; Buzzer Telah Mati';
    }
  }

  if (statusEl) {
    if (isStillActive) {
      statusEl.innerHTML = `<span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10dc60; box-shadow: 0 0 8px #10dc60; animation: ptl-sync-rhythm 1.15s infinite;"></span> Garis penunjuk mengalir ke <strong>${light.rack}</strong> &bull; LED &amp; Buzzer berkedip sinkron`;
    } else {
      statusEl.innerHTML = `<span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #64748b;"></span> Aliran arah dihentikan &bull; Indikator lampu &amp; buzzer rak mati`;
    }
  }

  modal.style.display = 'flex';
};

window.closeDigitalTwinModal = function () {
  const modal = document.getElementById('modal-digital-twin-rack');
  if (modal) {
    modal.style.display = 'none';
  }
};


