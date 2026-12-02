/**
 * Main Application Core & Global State Management
 * Capstone Smart Warehouse Dashboard
 * 100% Standalone Localhost Architecture
 */

// Global Application State Variables
window.warehouseData = [];
window.itemsData = [];
window.transactionLogs = [];
window.dataUserList = [];
window.currentActiveItem = null;
window.currentTxDraft = {};

// ==============================================================
// 1. INDEXEDDB ASYNC STORAGE HELPER (CapstoneWarehouseDB)
// ==============================================================
const dbName = "CapstoneWarehouseDB";
const storeName = "masterDataStore";

function initDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

window.saveMasterDataToDB = async function (data) {
  try {
    const db = await initDB();
    if (!db) return;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const request = tx.objectStore(storeName).put(data, "excelData");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("IndexedDB save error:", err);
  }
};

window.getMasterDataFromDB = async function () {
  try {
    const db = await initDB();
    if (!db) return [];
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const request = tx.objectStore(storeName).get("excelData");
      request.onsuccess = () => {
        const result = request.result || [];
        resolve(Array.isArray(result) ? result : []);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn("IndexedDB get error:", err);
    return [];
  }
};

window.loadMasterDataFromDB = window.getMasterDataFromDB;

// ==============================================================
// 2. HELPER METADATA & DESKRIPSI SANITIZER
// ==============================================================
window.isDimensionString = function (str) {
  if (!str) return false;
  const s = String(str).trim().toUpperCase();
  if (/^\d+([,\.]\d+)?\s*[Xx*]\s*\d+/.test(s)) return true;
  if (/^(\d+([,\.]\d+)?|\d+\/\d+)\s*(MM|CM|M|MTR|INCH|IN|\"|')(\s*DIA)?$/i.test(s)) return true;
  if (/^(DIA|DN|OD|ID|SIZE)[\.\s]*\d+/i.test(s)) return true;
  return false;
};

window.sanitizeSpecLeaking = function (str) {
  if (!str) return str;
  let s = String(str).trim();
  s = s.replace(/\s*\(\d+([,\.]\d+)?\s*(LITER|L|KG|GR|ML|BOT|BTL|CAN|DRUM|BAG|SAK|PCS|EA|SET)[^)]*$/i, '');
  s = s.replace(/\s+\d+([,\.]\d+)?\s*(PPB|PPM|PERCENT|%)([\s\/].*)?$/i, '');
  return s.trim();
};

window.resolveCardItemName = function (item) {
  if (!item) return 'Material Tanpa Nama';
  if (typeof item === 'string') {
    return window.isDimensionString(item) ? 'Material Tanpa Nama' : window.sanitizeSpecLeaking(item);
  }
  const primaryName = String(item['Nama Material'] || item.nama_material || item.name || item.itemName || '').trim();
  if (primaryName && primaryName !== '-' && !window.isDimensionString(primaryName)) {
    return window.sanitizeSpecLeaking(primaryName);
  }
  return item.stock_code ? `Material ${item.stock_code}` : 'Material Tanpa Nama';
};

window.buildCompositeDescription = function (item) {
  if (!item) return '-';
  const desc = item['Deskripsi Tambahan'] || item.description || item['Deskripsi'] || item.deskripsi || item.desc || '-';
  return String(desc).trim() || '-';
};

window.getActiveDataset = function () {
  return window.warehouseData || [];
};

// ==============================================================
// 3. THEME TOGGLE (DARK / LIGHT MODE)
// ==============================================================
window.toggleAppTheme = function () {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  try {
    localStorage.setItem('capstone_theme_mode', newTheme);
  } catch (e) {}

  // Update Visualisasi Chart Colors if rendered
  if (typeof window.renderVisualisasiCharts === 'function') {
    window.renderVisualisasiCharts();
  }
};

// ==============================================================
// 4. TAB NAVIGATION CONTROLLER (4 TABS)
// ==============================================================
window.initTabNavigation = function () {
  const tabButtons = document.querySelectorAll('.nav-tabs .tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTabId = btn.getAttribute('data-tab');
      if (!targetTabId) return;

      // Update active button
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Update active tab content
      tabContents.forEach(content => {
        if (content.id === targetTabId) {
          content.classList.add('active');
        } else {
          content.classList.remove('active');
        }
      });

      // Tab specific re-renderers
      if (targetTabId === 'view-catalog' && typeof window.renderCatalog === 'function') {
        window.renderCatalog();
      } else if (targetTabId === 'view-history' && typeof window.renderHistory === 'function') {
        window.renderHistory();
      } else if (targetTabId === 'view-visualisasi' && typeof window.renderVisualisasiCharts === 'function') {
        window.renderVisualisasiCharts();
      } else if (targetTabId === 'view-data-pendukung' && typeof window.renderTableUser === 'function') {
        window.renderTableUser();
      }
    });
  });
};

// ==============================================================
// 5. APPLICATION INITIALIZATION & DATA HYDRATION
// ==============================================================
window.initApp = async function () {
  console.log("🚀 Initializing Capstone Smart Warehouse Dashboard...");

  // 1. Try restore theme
  try {
    const savedTheme = localStorage.getItem('capstone_theme_mode');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  } catch (e) {}

  // 2. Fetch master data from Local Backend or IndexedDB
  let items = [];
  let logs = [];
  let users = [];

  try {
    const cachedItems = await window.getMasterDataFromDB();
    if (Array.isArray(cachedItems) && cachedItems.length > 0) {
      items = cachedItems;
      console.log(`📦 Loaded ${items.length} items from CapstoneWarehouseDB`);
    }
  } catch (e) {}

  // Fetch from backend API
  try {
    const apiData = await window.API.fetchData();
    if (apiData) {
      if (items.length === 0 && Array.isArray(apiData.items) && apiData.items.length > 0) {
        items = apiData.items;
        await window.saveMasterDataToDB(items);
      }
      if (Array.isArray(apiData.logs) && apiData.logs.length > 0) {
        logs = apiData.logs;
      }
      if (Array.isArray(apiData.users) && apiData.users.length > 0) {
        users = apiData.users;
      }
    }
  } catch (err) {
    console.warn("Backend fetch notice:", err);
  }

  // Restore local logs & users fallback from localStorage
  try {
    const savedLogs = localStorage.getItem('capstone_tx_logs');
    if (savedLogs && logs.length === 0) {
      logs = JSON.parse(savedLogs);
    }
    const savedUsers = localStorage.getItem('capstone_users');
    if (savedUsers && users.length === 0) {
      users = JSON.parse(savedUsers);
    }
  } catch (e) {}

  // Fallback to sample items if still empty
  if (items.length === 0) {
    try {
      const fallbackRes = await fetch('database/sample_items.json');
      if (fallbackRes.ok) {
        items = await fallbackRes.json();
        await window.saveMasterDataToDB(items);
      }
    } catch (e) {}
  }

  // Apply to global state
  window.warehouseData = items;
  window.itemsData = items;
  window.transactionLogs = logs;
  window.dataUserList = users;

  // Save state locally
  try {
    localStorage.setItem('capstone_tx_logs', JSON.stringify(logs));
    localStorage.setItem('capstone_users', JSON.stringify(users));
  } catch (e) {}

  // Update Status UI
  const timeLastUpdate = document.getElementById('timeLastUpdate');
  if (timeLastUpdate) {
    timeLastUpdate.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  }
  const syncText = document.getElementById('syncText');
  if (syncText) {
    syncText.textContent = 'Localhost 8090 Standalone (Air-Gap Active)';
  }

  // Render UI Components
  if (typeof window.updateKPIs === 'function') window.updateKPIs();
  if (typeof window.renderCatalog === 'function') window.renderCatalog();
  if (typeof window.renderHistory === 'function') window.renderHistory();
  if (typeof window.renderVisualisasiCharts === 'function') window.renderVisualisasiCharts();
  if (typeof window.renderTableUser === 'function') window.renderTableUser();

  console.log("✅ Capstone Smart Warehouse Dashboard Ready!");
};

// Auto-run on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.initTabNavigation();
  window.initApp();
});

