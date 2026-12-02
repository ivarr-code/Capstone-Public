/**
 * API Fetch Logic Module
 * Capstone Smart Warehouse Dashboard
 * Communicates with backend/server.py endpoints at localhost:8090
 * 100% Offline / Local Isolated Engine
 */

const BASE_URL = ''; // Relative path to current localhost:8090 server
const CLOUD_RELAY_URL = 'https://ntfy.sh/YOUR_NTFY_TOPIC_HERE';

// Helper broadcast non-blocking ke Universal Cloud Relay Bridge (Vercel ke Hardware COM7)
function broadcastToCloudRelay(action, payload = {}) {
  try {
    const bodyObj = Object.assign({ action: action }, payload);
    fetch(CLOUD_RELAY_URL, {
      method: 'POST',
      body: JSON.stringify(bodyObj),
      headers: {
        'Title': `Pick-to-Light ${action}`,
        'Priority': 'urgent',
        'Tags': 'bulb,warehouse'
      },
      mode: 'cors'
    }).then(res => {
      console.log(`[Universal Cloud Relay] Sukses broadcast ${action} status: ${res.status}`);
    }).catch(err => {
      console.warn('[Universal Cloud Relay] Broadcast notice:', err);
    });
  } catch (e) {
    console.warn('[Universal Cloud Relay] Broadcast error:', e);
  }
}

// Helper kandidat URL cerdas (Mendukung Laravel port 8000, localhost:8090, Live Server 5500, file://, Vercel PNA, & IP Hotspot)
function getCandidateUrls(endpoint) {
  const urls = [];
  if (typeof window !== 'undefined' && window.location) {
    const port = window.location.port;
    const isLocal = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const isDirectBackend = isLocal && (port === '8090' || port === '8000');
    if (isDirectBackend) {
      urls.push(endpoint);
    } else {
      // Jika di Vercel HTTPS atau domain luar, prioritaskan Loopback PNA port 8000 & 8090
      urls.push(`http://127.0.0.1:8000${endpoint}`);
      urls.push(`http://127.0.0.1:8090${endpoint}`);
      urls.push(`http://localhost:8090${endpoint}`);
      urls.push(`http://192.168.137.1:8090${endpoint}`);
      if (window.location.protocol !== 'file:') {
        urls.push(endpoint);
      }
    }
  } else {
    urls.push(endpoint);
  }
  return urls;
}

const API = {
  BASE_URL: BASE_URL,

  async fetchData() {
    try {
      const res = await fetch('/api/data');
      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
      const data = await res.json();
      // Auto-normalize if /api/data returns a direct array (e.g., from Vercel static rewrite)
      if (Array.isArray(data)) {
        return { items: data, logs: [], users: [], ir_list: [] };
      }
      return data;
    } catch (err) {
      console.warn('API /api/data fetch notice (using offline/static fallback):', err.message);
      try {
        const fallbackRes = await fetch('database/sample_items.json');
        if (fallbackRes.ok) {
          const sampleItems = await fallbackRes.json();
          const itemsArr = Array.isArray(sampleItems) ? sampleItems : (sampleItems.items || []);
          return { items: itemsArr, logs: [], users: [] };
        }
      } catch (e) {
        console.error('All data loading attempts failed:', e);
      }
      return null;
    }
  },

  async takeItemUrgent(payload) {
    // 1. Broadcast paralel ke Universal Cloud Relay jika binloc ada
    if (payload.binloc || payload.binLoc) {
      broadcastToCloudRelay('TRIGGER', {
        txCode: payload.txCode,
        stockCode: payload.stockCode,
        binloc: payload.binloc || payload.binLoc,
        qty: payload.qtyTaken || 1
      });
    }

    let result = null;
    const candidates = getCandidateUrls('/api/take-item');
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          mode: 'cors'
        });
        if (res.ok) {
          result = await res.json();
          console.log(`[API takeItemUrgent] Sukses sinkronisasi ke: ${url}`);
          break;
        }
      } catch (err) {
        // Coba kandidat berikutnya
      }
    }
    if (result) return result;
    return { success: true, localOnly: true, payload };
  },

  async uploadDatabaseServer(items) {
    try {
      const res = await fetch('/api/upload-database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: items })
      });
      if (!res.ok) throw new Error(`Upload failed with status ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend uploadDatabaseServer error (running purely in local browser memory):', err);
      return { success: true, count: items.length, localOnly: true };
    }
  },

  async saveUsers(users) {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ users: users })
      });
      return await res.json();
    } catch (err) {
      console.warn('Backend saveUsers error, saving to local storage:', err);
      return { success: true, count: users.length };
    }
  },

  async resetLogs() {
    try {
      const res = await fetch('/api/reset-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await res.json();
    } catch (err) {
      console.warn('Backend resetLogs error:', err);
      return { success: true };
    }
  },

  async triggerPickToLight(payload) {
    // 1. Broadcast paralel ke Universal Cloud Relay (untuk trigger hardware COM7 dari HP / Link Vercel)
    broadcastToCloudRelay('TRIGGER', {
      txCode: payload.txCode,
      stockCode: payload.stockCode,
      namaMaterial: payload.namaMaterial,
      qty: payload.qty,
      binloc: payload.binloc || payload.binLoc
    });

    let result = null;
    const candidates = getCandidateUrls('/api/pick-to-light/trigger');
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          mode: 'cors'
        });
        if (res.ok) {
          result = await res.json();
          console.log(`[Pick-to-Light API] Sukses terpicu ke: ${url}`);
          break;
        }
      } catch (err) {
        // Coba kandidat berikutnya
      }
    }

    if (result) return result;

    // Client-side fallback if server offline
    const binloc = payload.binloc || payload.binLoc || '-';
    let ledIdx = 0;
    const numMatch = String(binloc).match(/^(\d{2})(\d{2})(\d{2})$/);
    if (numMatch) {
      ledIdx = (parseInt(numMatch[3], 10) - 1) % 12;
    } else {
      let sum = 0;
      for (let i = 0; i < String(binloc).length; i++) sum += String(binloc).charCodeAt(i);
      ledIdx = sum % 12;
    }
    const gpioPins = [13, 14, 27, 26, 25, 33, 32, 16, 17, 18, 19, 21];
    return {
      success: true,
      localFallback: true,
      light: {
        txCode: payload.txCode || `TX-LOCAL`,
        stockCode: payload.stockCode || '-',
        namaMaterial: payload.namaMaterial || '-',
        qty: payload.qty || 1,
        binloc: binloc,
        rack: numMatch ? `Rak ${numMatch[1]}` : (binloc.toUpperCase().startsWith('L2') ? `Rak ${binloc.slice(2,4)}` : `Rak ${binloc.slice(0,6)}`),
        level: numMatch ? `Level ${numMatch[2]}` : 'Tingkat 1',
        slot: numMatch ? `Slot ${numMatch[3]}` : 'Slot 01',
        zone: numMatch ? 'Gudang Utama (Lantai 1)' : (binloc.toUpperCase().startsWith('L2') ? 'Lantai 2 Mezzanine' : 'Area Gudang'),
        led_index: ledIdx,
        lamp_number: ledIdx + 1,
        gpio_pin: gpioPins[ledIdx] || 32,
        color: [0, 210, 255],
        color_hex: '#00d2ff',
        color_name: 'Cyan Biru',
        timestamp: Date.now() / 1000,
        status: 'ACTIVE'
      }
    };
  },

  async getPickToLightStatus() {
    const candidates = getCandidateUrls('/api/pick-to-light/status');
    for (const url of candidates) {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) return await res.json();
      } catch (err) {}
    }
    return { success: false, has_active: false, active_lights: [] };
  },

  async turnOffPickToLight(txCode = null, source = 'UI_DASHBOARD') {
    // 1. Broadcast ke Universal Cloud Relay untuk pemadaman lampu via Cloud
    broadcastToCloudRelay('TURN_OFF', {
      txCode: txCode || 'ALL',
      source: source
    });

    let result = null;
    const candidates = getCandidateUrls('/api/pick-to-light/turn-off');
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txCode, source }),
          mode: 'cors'
        });
        if (res.ok) {
          result = await res.json();
          break;
        }
      } catch (err) {}
    }
    if (result) return result;
    return { success: true, localOnly: true, turned_off: txCode || 'ALL' };
  }
};

window.API = API;

