import os
import sys
import json
import time
import re
import urllib.parse
import urllib.request
import queue
from http.server import HTTPServer, BaseHTTPRequestHandler
from datetime import datetime

try:
    sys.stdout.reconfigure(line_buffering=True)
except Exception:
    pass

HOST = '0.0.0.0'
PORT = 8090

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, 'frontend')
DATABASE_DIR = os.path.join(BASE_DIR, 'database')

ITEMS_FILE = os.path.join(DATABASE_DIR, 'sample_items.json')
SHARED_DB_FILE = os.path.join(DATABASE_DIR, 'shared_db.json')

# 5 Hardware Racks Focus on ESP32 30-pin:
# Rak 5: LED 25 | Buzzer 26
# Rak 6: LED 33 | Buzzer 27
# Rak 7: LED 32 | Buzzer 14
# Rak 8: LED 16 | Buzzer 18
# Rak 9: LED 17 | Buzzer 19
RACK_HARDWARE = {
    5: {"lamp_number": 5, "led_pin": 25, "buzzer_pin": 26, "slot": "Slot 05", "rack_name": "Rak 05"},
    6: {"lamp_number": 6, "led_pin": 33, "buzzer_pin": 27, "slot": "Slot 06", "rack_name": "Rak 06"},
    7: {"lamp_number": 7, "led_pin": 32, "buzzer_pin": 14, "slot": "Slot 07", "rack_name": "Rak 07"},
    8: {"lamp_number": 8, "led_pin": 16, "buzzer_pin": 18, "slot": "Slot 08", "rack_name": "Rak 08"},
    9: {"lamp_number": 9, "led_pin": 17, "buzzer_pin": 19, "slot": "Slot 09", "rack_name": "Rak 09"},
}
GPIO_PINS = [25, 33, 32, 16, 17]

# In-memory Pick-to-Light Multi-Active State
ACTIVE_PICK_LIGHTS = []

PALETTE = [
    {"name": "Cyan Biru", "hex": "#00d2ff", "rgb": [0, 210, 255]},
    {"name": "Hijau Neon", "hex": "#10dc60", "rgb": [16, 220, 96]},
    {"name": "Kuning Oranye", "hex": "#ffaa00", "rgb": [255, 170, 0]},
    {"name": "Ungu Magenta", "hex": "#da36ff", "rgb": [218, 54, 255]},
    {"name": "Merah Terang", "hex": "#ff2d55", "rgb": [255, 45, 85]}
]

# ======================================================================================
# SINGLE-WORKER PERSISTENT USB SERIAL BRIDGE (COM7 & ZERO-DEADLOCK QUEUE)
# ======================================================================================
import threading

SERIAL_CONN = None
SERIAL_PORT_NAME = None
SERIAL_CMD_QUEUE = queue.Queue()
SERIAL_WORKER_THREAD = None
SERVER_START_TIME = time.time()
PROCESSED_TX_CODES = set()

def find_esp32_port():
    try:
        import serial.tools.list_ports
        ports = list(serial.tools.list_ports.comports())
        for p in ports:
            desc = (p.description or '').upper()
            hwid = (p.hwid or '').upper()
            if 'CP210' in desc or 'CH340' in desc or 'UART' in desc or '10C4:EA60' in hwid or '1A86:7523' in hwid or 'USB SERIAL' in desc:
                return p.device
        for p in ports:
            if p.device.upper() == 'COM7':
                return 'COM7'
        if ports:
            return ports[0].device
    except Exception as e:
        print(f"[Serial Bridge] Port scan error: {e}")
    return None

def _serial_worker_loop():
    """
    Dedicated single-worker thread that exclusively owns the serial handle.
    Eliminates all concurrent ReadFile/WriteFile deadlocks on Windows CP210x driver.
    Dynamically auto-detects and auto-reconnects when USB is plugged in.
    """
    global SERIAL_CONN, SERIAL_PORT_NAME
    import serial
    
    last_wait_log = 0
    while True:
        try:
            if not SERIAL_CONN or not SERIAL_CONN.is_open:
                port = find_esp32_port()
                if not port:
                    now = time.time()
                    if now - last_wait_log > 10:
                        print("[Serial Worker] Menunggu kabel USB ESP32 dicolokkan ke laptop...", flush=True)
                        last_wait_log = now
                    SERIAL_PORT_NAME = None
                    time.sleep(2.0)
                    continue

                SERIAL_PORT_NAME = port
                try:
                    SERIAL_CONN = serial.Serial(port, 115200, timeout=0.2, dsrdtr=False, rtscts=False)
                    SERIAL_CONN.dtr = False
                    SERIAL_CONN.rts = False
                    time.sleep(1.2)  # Tunggu ESP32 startup self-test selesai
                    SERIAL_CONN.reset_input_buffer()
                    SERIAL_CONN.reset_output_buffer()
                    print(f"[Serial Worker] Port {port} BERHASIL TERHUBUNG! ESP32 5-Rak siap melayani antrian.", flush=True)
                    SERIAL_CONN.write(b"PING\n")
                    SERIAL_CONN.flush()
                    ack = SERIAL_CONN.readline().decode('utf-8', errors='ignore').strip()
                    if ack:
                        print(f"[Serial Worker Startup ACK] {ack}", flush=True)
                except Exception as ce:
                    now = time.time()
                    if now - last_wait_log > 10:
                        print(f"[Serial Worker Warning] Port {port} belum siap: {ce}", flush=True)
                        last_wait_log = now
                    time.sleep(2.0)
                    continue

            try:
                cmd = SERIAL_CMD_QUEUE.get(timeout=0.5)
            except queue.Empty:
                if SERIAL_CONN and SERIAL_CONN.is_open and SERIAL_CONN.in_waiting > 0:
                    line = SERIAL_CONN.readline().decode('utf-8', errors='ignore').strip()
                    if line:
                        print(f"[ESP32 >> PC (Idle)] {line}")
                continue

            if cmd is None:
                break

            clean_cmd = str(cmd).strip()
            if not clean_cmd:
                SERIAL_CMD_QUEUE.task_done()
                continue

            try:
                SERIAL_CONN.reset_input_buffer()
                cmd_bytes = (clean_cmd + '\n').encode('utf-8')
                SERIAL_CONN.write(cmd_bytes)
                SERIAL_CONN.flush()
                print(f"[PC >> ESP32 {SERIAL_PORT_NAME}] Terkirim: {clean_cmd}")

                ack_received = False
                t_start = time.time()
                while time.time() - t_start < 0.4:
                    raw_ack = SERIAL_CONN.readline()
                    if raw_ack:
                        ack_str = raw_ack.decode('utf-8', errors='ignore').strip()
                        if ack_str:
                            print(f"[ESP32 >> PC] {ack_str}")
                            if "[ESP32_ACK]" in ack_str:
                                ack_received = True
                                break
                    time.sleep(0.01)

                if not ack_received:
                    print(f"[Serial Worker WARNING] Tidak ada [ESP32_ACK] untuk: {clean_cmd}")
            except Exception as we:
                print(f"[Serial Worker ERROR] Gagal mengirim {clean_cmd}: {we}")
                try:
                    if SERIAL_CONN:
                        SERIAL_CONN.close()
                except Exception:
                    pass
                SERIAL_CONN = None
            finally:
                SERIAL_CMD_QUEUE.task_done()

        except Exception as e:
            print(f"[Serial Worker Exception] {e}")
            time.sleep(0.5)

def init_serial_bridge():
    global SERIAL_WORKER_THREAD
    SERIAL_WORKER_THREAD = threading.Thread(target=_serial_worker_loop, daemon=True)
    SERIAL_WORKER_THREAD.start()

def send_serial_command(cmd: str):
    if cmd:
        SERIAL_CMD_QUEUE.put(cmd)
        return True
    return False

def close_serial_bridge():
    global SERIAL_CONN
    try:
        send_serial_command("OFF")
        time.sleep(0.1)
        SERIAL_CMD_QUEUE.put(None)
        if SERIAL_CONN and SERIAL_CONN.is_open:
            SERIAL_CONN.close()
            print("[Serial Bridge] Port serial ditutup.")
    except Exception:
        pass

# ======================================================================================
# UNIVERSAL CLOUD RELAY BRIDGE (VERCEL LINK TO LOCAL HARDWARE WITH REPLAY FILTER)
# ======================================================================================
CLOUD_RELAY_TOPIC = "https://ntfy.sh/YOUR_NTFY_TOPIC_HERE"
CLOUD_RELAY_STREAM_URL = f"{CLOUD_RELAY_TOPIC}/json?since=now"

def init_cloud_relay_bridge():
    t = threading.Thread(target=_cloud_relay_listener_loop, daemon=True)
    t.start()

def _cloud_relay_listener_loop():
    print(f"[Cloud Relay Bridge] Subscriber aktif mendengarkan sinyal cloud dari Vercel ({CLOUD_RELAY_TOPIC})...")
    while True:
        try:
            req = urllib.request.Request(
                CLOUD_RELAY_STREAM_URL,
                headers={"User-Agent": "Capstone-PTL-Bridge/1.0"}
            )
            with urllib.request.urlopen(req, timeout=90) as resp:
                for raw_line in resp:
                    if not raw_line:
                        continue
                    line = raw_line.decode('utf-8', errors='ignore').strip()
                    if not line:
                        continue
                    try:
                        event_data = json.loads(line)
                        if event_data.get("event") == "message":
                            msg_time = event_data.get("time", 0)
                            if msg_time > 0 and msg_time < (SERVER_START_TIME - 3):
                                continue
                            raw_msg = event_data.get("message", "")
                            _handle_cloud_relay_message(raw_msg)
                    except Exception:
                        pass
        except Exception:
            time.sleep(2)

def _handle_cloud_relay_message(raw_msg):
    global ACTIVE_PICK_LIGHTS, PROCESSED_TX_CODES
    try:
        if isinstance(raw_msg, str):
            payload = json.loads(raw_msg)
        elif isinstance(raw_msg, dict):
            payload = raw_msg
        else:
            return
    except Exception:
        return

    action = str(payload.get("action", "")).upper()
    if not action:
        return

    tx_code = payload.get("txCode") or payload.get("tx_code") or f"TX-CLOUD-{int(time.time()*1000)%1000000}"
    binloc = payload.get("binloc") or payload.get("binLoc") or "-"
    stock_code = payload.get("stockCode") or payload.get("stock_code") or "-"
    nama_material = payload.get("namaMaterial") or payload.get("name") or "Material Gudang"
    qty = payload.get("qty") or payload.get("jumlah") or 1

    if action == "TRIGGER":
        if tx_code in PROCESSED_TX_CODES:
            print(f"[Cloud Relay REPLAY-IGNORED] Transaksi {tx_code} sudah pernah diproses.")
            return
        PROCESSED_TX_CODES.add(tx_code)
        if len(PROCESSED_TX_CODES) > 500:
            PROCESSED_TX_CODES.clear()

        coord = parse_binloc_coordinate(binloc)
        lamp_num = coord["lamp_number"]
        led_idx = coord["led_index"]
        gpio_val = coord["gpio_pin"]
        buzzer_val = coord["buzzer_pin"]

        color_info = PALETTE[0]

        light_item = {
            "txCode": tx_code,
            "stockCode": stock_code,
            "namaMaterial": nama_material,
            "qty": qty,
            "binloc": binloc,
            "coordinate": coord,
            "rack": coord["rack"],
            "level": coord["level"],
            "slot": coord["slot"],
            "zone": coord["zone"],
            "led_index": led_idx,
            "lamp_number": lamp_num,
            "gpio_pin": gpio_val,
            "led_gpio": gpio_val,
            "buzzer_pin": buzzer_val,
            "buzzer_gpio": buzzer_val,
            "audio_pattern": coord.get("audio_pattern", "titt-titt-titt"),
            "color": color_info["rgb"],
            "color_hex": color_info["hex"],
            "color_name": color_info["name"],
            "timestamp": time.time(),
            "created_at": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            "timeout_seconds": 1800,
            "status": "ACTIVE",
            "source": "VERCEL_CLOUD_RELAY"
        }

        # Single-Active-Lamp Rule: Matikan lampu & buzzer sebelumnya secara bersih
        ACTIVE_PICK_LIGHTS = [light_item]
        print(f"[Cloud Relay >> Server] Menerima sinyal dari Link Vercel: Binloc {binloc} -> Rak #{lamp_num} (LED GPIO {gpio_val} | BUZZER GPIO {buzzer_val}) [{color_info['name']}]")
        send_serial_command(f"ON:{lamp_num}")

    elif action in ("TURN_OFF", "OFF", "CLEAR"):
        print(f"[Cloud Relay >> Server] Menerima perintah OFF dari Link Vercel untuk Tx: {tx_code}")
        ACTIVE_PICK_LIGHTS = []
        send_serial_command("OFF")

def parse_binloc_coordinate(binloc):
    """
    Parses warehouse binloc into structured coordinates specifically mapped to
    5 Active Physical Racks (Rak 5, 6, 7, 8, 9) equipped with LED + Audio Buzzer:
    - Rak 5 (Slot 05): LED GPIO 25 | Buzzer GPIO 26
    - Rak 6 (Slot 06): LED GPIO 33 | Buzzer GPIO 27
    - Rak 7 (Slot 07): LED GPIO 32 | Buzzer GPIO 14
    - Rak 8 (Slot 08): LED GPIO 16 | Buzzer GPIO 18
    - Rak 9 (Slot 09): LED GPIO 17 | Buzzer GPIO 19
    
    Mapping rules:
    - If last 2 digits are 05, 06, 07, 08, 09 (e.g. 020307, 070308, 060309, PCB 080305, PCB 080306):
      Mapped directly to Rak 5, 6, 7, 8, 9.
    - If other digits (e.g. 01, 02, 03, 04, 11, etc.):
      Deterministically mapped to 5..9 via: 5 + ((raw_num - 1) % 5).
    - If non-numeric:
      Deterministically mapped to 5..9 via string hash % 5.
    """
    s = str(binloc).strip() if binloc else ""
    if not s or s == "-":
        hw = RACK_HARDWARE[5]
        return {
            "zone": "Gudang Utama - Rak 05",
            "rack": "Rak 05",
            "level": "Tingkat 1",
            "slot": "Slot 05",
            "led_index": 4,
            "lamp_number": 5,
            "gpio_pin": hw["led_pin"],
            "led_gpio": hw["led_pin"],
            "buzzer_pin": hw["buzzer_pin"],
            "buzzer_gpio": hw["buzzer_pin"],
            "audio_pattern": "titt-titt-titt (1200ms non-blocking cycle)",
            "raw": s
        }

    # Extract all digits from string
    digits = re.findall(r"\d+", s)
    target_rack = 7

    if digits:
        last_num_str = digits[-1]
        last_two = int(last_num_str[-2:]) if len(last_num_str) >= 2 else int(last_num_str)
        if last_two in (5, 6, 7, 8, 9):
            target_rack = last_two
        else:
            target_rack = 5 + ((last_two - 1) % 5)
    else:
        target_rack = 5 + (sum(ord(c) for c in s) % 5)

    hw = RACK_HARDWARE[target_rack]
    return {
        "zone": f"Gudang Utama - Rak {target_rack:02d}",
        "rack": f"Rak {target_rack:02d}",
        "level": "Tingkat 1",
        "slot": f"Slot {target_rack:02d}",
        "led_index": target_rack - 1,
        "lamp_number": target_rack,
        "gpio_pin": hw["led_pin"],
        "led_gpio": hw["led_pin"],
        "buzzer_pin": hw["buzzer_pin"],
        "buzzer_gpio": hw["buzzer_pin"],
        "audio_pattern": "titt-titt-titt (1200ms non-blocking cycle)",
        "raw": s
    }

def clean_expired_lights():
    global ACTIVE_PICK_LIGHTS
    now = time.time()
    ACTIVE_PICK_LIGHTS = [l for l in ACTIVE_PICK_LIGHTS if (now - l.get('timestamp', 0)) < l.get('timeout_seconds', 1800)]

def load_json(filepath, default_val):
    if os.path.exists(filepath):
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading {filepath}: {e}")
    return default_val

def save_json(filepath, data):
    try:
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"Error saving {filepath}: {e}")
        return False

class CapstoneRequestHandler(BaseHTTPRequestHandler):

    def _set_headers(self, status=200, content_type='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Access-Control-Request-Private-Network')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers(200)

    def do_GET(self):
        global ACTIVE_PICK_LIGHTS
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path == '/api/data':
            items = load_json(ITEMS_FILE, [])
            shared_db = load_json(SHARED_DB_FILE, {"transaction_logs": [], "users": [], "ir_list": []})
            response_data = {
                "items": items,
                "logs": shared_db.get("transaction_logs", []),
                "users": shared_db.get("users", []),
                "ir_list": shared_db.get("ir_list", [])
            }
            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps(response_data).encode('utf-8'))
            return

        elif path == '/api/users':
            shared_db = load_json(SHARED_DB_FILE, {"users": []})
            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({"success": True, "users": shared_db.get("users", [])}).encode('utf-8'))
            return

        elif path == '/api/export-master-excel':
            items = load_json(ITEMS_FILE, [])
            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({"success": True, "items": items}).encode('utf-8'))
            return

        elif path == '/api/pick-to-light/status':
            clean_expired_lights()
            has_active = len(ACTIVE_PICK_LIGHTS) > 0
            latest = ACTIVE_PICK_LIGHTS[0] if has_active else None
            
            lamp_num = latest.get("lamp_number", 0) if latest else 0
            led_idx = latest.get("led_index", (lamp_num - 1) if lamp_num > 0 else -1) if latest else -1
            led_gpio = latest.get("led_gpio", latest.get("gpio_pin", 0)) if latest else 0
            buzzer_gpio = latest.get("buzzer_gpio", latest.get("buzzer_pin", 0)) if latest else 0
            binloc_val = latest.get("binloc", "") if latest else ""
            tx_code_val = latest.get("txCode", "") if latest else ""

            response_data = {
                "success": True,
                "active": has_active,
                "rack_number": lamp_num,
                "lamp_number": lamp_num,
                "led_index": led_idx,
                "led_gpio": led_gpio,
                "gpio_pin": led_gpio,
                "buzzer_gpio": buzzer_gpio,
                "buzzer_pin": buzzer_gpio,
                "audio_pattern": "titt-titt-titt (1200ms non-blocking cycle)",
                "binloc": binloc_val,
                "tx_code": tx_code_val,
                "has_active": has_active,
                "active_count": len(ACTIVE_PICK_LIGHTS),
                "latest_light": latest,
                "active_lights": ACTIVE_PICK_LIGHTS,
                "server_time": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                "hardware_hint": "5 Active Racks (Rak 5..9) with Dual LED & Audio Buzzer Feedback"
            }
            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps(response_data).encode('utf-8'))
            return

        elif path in ('/api/pick-to-light/trigger', '/api/pick-to-light/test', '/api/pick-to-light/test-slot'):
            clean_expired_lights()
            query_params = urllib.parse.parse_qs(parsed_url.query)
            stock_code = query_params.get('stockCode', query_params.get('stock_code', ['1328']))[0]
            nama_material = query_params.get('namaMaterial', query_params.get('name', ['BEARING 6205 / ELECTRODE']))[0]
            binloc = query_params.get('binloc', query_params.get('binLoc', ['020307']))[0]
            tx_code = query_params.get('txCode', [f"TX-TEST-{int(time.time()*1000)%1000000}"])[0]
            qty = int(query_params.get('qty', ['1'])[0])

            slot_param = query_params.get('slot', query_params.get('lamp', query_params.get('lampNumber', [None])))[0]
            if slot_param:
                try:
                    s_num = int(slot_param)
                    if s_num in (5, 6, 7, 8, 9):
                        lamp_num = s_num
                    else:
                        lamp_num = 5 + ((s_num - 1) % 5)
                    hw = RACK_HARDWARE[lamp_num]
                    led_idx = lamp_num - 1
                    gpio_val = hw["led_pin"]
                    buzzer_val = hw["buzzer_pin"]
                    coord = {
                        "zone": f"Gudang Utama - Rak {lamp_num:02d}",
                        "rack": f"Rak {lamp_num:02d}",
                        "level": "Tingkat 1",
                        "slot": f"Slot {lamp_num:02d}",
                        "led_index": led_idx,
                        "lamp_number": lamp_num,
                        "gpio_pin": gpio_val,
                        "led_gpio": gpio_val,
                        "buzzer_pin": buzzer_val,
                        "buzzer_gpio": buzzer_val,
                        "audio_pattern": "titt-titt-titt (1200ms non-blocking cycle)",
                        "raw": binloc
                    }
                except Exception:
                    coord = parse_binloc_coordinate(binloc)
                    lamp_num = coord["lamp_number"]
                    led_idx = coord["led_index"]
                    gpio_val = coord["gpio_pin"]
                    buzzer_val = coord["buzzer_pin"]
            else:
                coord = parse_binloc_coordinate(binloc)
                lamp_num = coord["lamp_number"]
                led_idx = coord["led_index"]
                gpio_val = coord["gpio_pin"]
                buzzer_val = coord["buzzer_pin"]

            color_info = PALETTE[0]

            light_item = {
                "txCode": tx_code,
                "stockCode": stock_code,
                "namaMaterial": nama_material,
                "qty": qty,
                "binloc": binloc,
                "coordinate": coord,
                "rack": coord["rack"],
                "level": coord["level"],
                "slot": coord["slot"],
                "zone": coord["zone"],
                "led_index": led_idx,
                "lamp_number": lamp_num,
                "gpio_pin": gpio_val,
                "led_gpio": gpio_val,
                "buzzer_pin": buzzer_val,
                "buzzer_gpio": buzzer_val,
                "audio_pattern": coord.get("audio_pattern", "titt-titt-titt"),
                "color": color_info["rgb"],
                "color_hex": color_info["hex"],
                "color_name": color_info["name"],
                "timestamp": time.time(),
                "created_at": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                "timeout_seconds": 1800,
                "status": "ACTIVE"
            }

            # Single-Active-Lamp Rule
            ACTIVE_PICK_LIGHTS = [light_item]
            print(f"[Pick-to-Light GET-TRIGGER] Tx: {tx_code} | Binloc: {binloc} -> Rak #{lamp_num} (LED GPIO {gpio_val} | BUZZER GPIO {buzzer_val}) [{color_info['name']}]")
            send_serial_command(f"ON:{lamp_num}")

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": f"Pick-to-Light aktif via GET untuk {binloc}",
                "light": light_item,
                "active_count": len(ACTIVE_PICK_LIGHTS),
                "active_lights": ACTIVE_PICK_LIGHTS
            }).encode('utf-8'))
            return

        elif path in ('/api/pick-to-light/turn-off', '/api/pick-to-light/off'):
            ACTIVE_PICK_LIGHTS = []
            print("[Pick-to-Light GET-OFF] All lights and buzzers turned off")
            send_serial_command("OFF")

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": "Semua lampu dan buzzer Pick-to-Light dimatikan via GET",
                "remaining_count": len(ACTIVE_PICK_LIGHTS)
            }).encode('utf-8'))
            return

        # Serve static files from frontend directory
        clean_path = path.lstrip('/')
        if not clean_path or clean_path == '':
            clean_path = 'index.html'

        file_path = os.path.normpath(os.path.join(FRONTEND_DIR, clean_path))

        # Security check: Ensure requested path is inside FRONTEND_DIR
        if not file_path.startswith(FRONTEND_DIR):
            self._set_headers(403, 'text/plain')
            self.wfile.write(b'Forbidden')
            return

        if os.path.exists(file_path) and os.path.isfile(file_path):
            ext = os.path.splitext(file_path)[1].lower()
            mime_types = {
                '.html': 'text/html; charset=utf-8',
                '.css': 'text/css; charset=utf-8',
                '.js': 'application/javascript; charset=utf-8',
                '.json': 'application/json; charset=utf-8',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.svg': 'image/svg+xml',
                '.ico': 'image/x-icon'
            }
            content_type = mime_types.get(ext, 'application/octet-stream')
            self._set_headers(200, content_type)
            with open(file_path, 'rb') as f:
                self.wfile.write(f.read())
            return
        else:
            self._set_headers(404, 'text/html')
            self.wfile.write(b'<h1>404 Not Found - Capstone Smart Warehouse</h1>')
            return

    def do_POST(self):
        global ACTIVE_PICK_LIGHTS
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else '{}'

        try:
            payload = json.loads(body)
        except Exception:
            payload = {}

        if path == '/api/take-item':
            # Urgent Take Item Flow
            stock_code = payload.get('stockCode') or payload.get('stock_code')
            item_id = payload.get('itemId')
            qty_taken = int(payload.get('qtyTaken', 1))
            user_name = payload.get('userName', 'User Teknisi')
            helper_name = payload.get('helperName', 'Helper Gudang')
            user_bidang = payload.get('userBidang', 'Pemeliharaan')
            bin_loc = payload.get('binLoc') or payload.get('binloc')
            user_sig = payload.get('userSignature', '')
            helper_sig = payload.get('helperSignature', '')

            items = load_json(ITEMS_FILE, [])
            shared_db = load_json(SHARED_DB_FILE, {"transaction_logs": [], "users": [], "ir_list": []})

            target_item = None
            for item in items:
                if (item_id is not None and str(item.get('id')) == str(item_id)) or (stock_code and str(item.get('stock_code')).strip() == str(stock_code).strip()):
                    target_item = item
                    break

            if not target_item:
                self._set_headers(404, 'application/json')
                self.wfile.write(json.dumps({"success": False, "message": "Item not found in master database"}).encode('utf-8'))
                return

            current_soh = int(target_item.get('soh', 0))
            if current_soh < qty_taken:
                self._set_headers(400, 'application/json')
                self.wfile.write(json.dumps({"success": False, "message": f"Stok SOH tidak mencukupi ({current_soh} tersisa)"}).encode('utf-8'))
                return

            target_item['soh'] = max(0, current_soh - qty_taken)
            save_json(ITEMS_FILE, items)

            # Generate Tx Code or use provided txCode from client
            tx_code = payload.get('txCode') or payload.get('tx_code') or f"TX-{datetime.now().strftime('%M%S%f')[:6]}"
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

            effective_binloc = (
                bin_loc or
                target_item.get('binloc') or
                target_item.get('Lokasi Rak') or
                target_item.get('lokasi_rak') or
                '-'
            )

            new_log = {
                "tx_code": tx_code,
                "kodeTx": tx_code,
                "date": timestamp,
                "waktu": timestamp,
                "stock_code": target_item.get('stock_code'),
                "stockCode": target_item.get('stock_code'),
                "item_name": target_item.get('name'),
                "namaMaterial": target_item.get('name'),
                "qty": qty_taken,
                "jumlah": qty_taken,
                "unit": target_item.get('unit', 'PCS'),
                "user_name": user_name,
                "teknisi": user_name,
                "helper_name": helper_name,
                "helper": helper_name,
                "bidang": user_bidang,
                "bidangKerja": user_bidang,
                "binloc": effective_binloc,
                "warehouse_unit": target_item.get('unit_kerja', 'Unit 1&2'),
                "tx_type": "Urgent (Tanpa IR)",
                "status": "Belum Terbit",
                "jenis": "Belum Terbit",
                "user_signature": user_sig,
                "helper_signature": helper_sig
            }

            if "transaction_logs" not in shared_db:
                shared_db["transaction_logs"] = []
            shared_db["transaction_logs"].insert(0, new_log)
            save_json(SHARED_DB_FILE, shared_db)

            # Auto-trigger Pick-to-Light for this urgent take
            clean_expired_lights()
            coord = parse_binloc_coordinate(effective_binloc)
            color_info = PALETTE[0]
            lamp_num = coord["lamp_number"]
            led_idx = coord["led_index"]
            gpio_val = coord["gpio_pin"]
            buzzer_val = coord["buzzer_pin"]

            light_item = {
                "txCode": tx_code,
                "stockCode": target_item.get('stock_code'),
                "namaMaterial": target_item.get('name'),
                "qty": qty_taken,
                "binloc": effective_binloc,
                "coordinate": coord,
                "rack": coord["rack"],
                "level": coord["level"],
                "slot": coord["slot"],
                "zone": coord["zone"],
                "led_index": led_idx,
                "lamp_number": lamp_num,
                "gpio_pin": gpio_val,
                "led_gpio": gpio_val,
                "buzzer_pin": buzzer_val,
                "buzzer_gpio": buzzer_val,
                "audio_pattern": coord.get("audio_pattern", "titt-titt-titt"),
                "color": color_info["rgb"],
                "color_hex": color_info["hex"],
                "color_name": color_info["name"],
                "timestamp": time.time(),
                "created_at": timestamp,
                "timeout_seconds": 1800,
                "status": "ACTIVE"
            }
            # Single-Active-Lamp Rule: Matikan rak sebelumnya secara bersih
            ACTIVE_PICK_LIGHTS = [light_item]
            print(f"[Pick-to-Light AUTO-TRIGGER] Tx: {tx_code} | Binloc: {effective_binloc} -> Rak #{lamp_num} (LED GPIO {gpio_val} | BUZZER GPIO {buzzer_val}) [{color_info['name']}]")
            send_serial_command(f"ON:{lamp_num}")

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "txCode": tx_code,
                "item": target_item,
                "log": new_log,
                "pickToLight": light_item
            }).encode('utf-8'))
            return

        elif path in ('/api/pick-to-light/trigger', '/api/pick-to-light/test-slot'):
            clean_expired_lights()
            tx_code = payload.get('txCode') or f"TX-{int(time.time()*1000)}"
            stock_code = payload.get('stockCode', '-')
            nama_material = payload.get('namaMaterial') or payload.get('name', 'Material Gudang')
            qty = payload.get('qty', 1)
            binloc = payload.get('binloc') or payload.get('binLoc', '-')

            slot_param = payload.get('slot') or payload.get('lamp') or payload.get('lampNumber')
            if slot_param is not None:
                try:
                    s_num = int(slot_param)
                    if s_num in (5, 6, 7, 8, 9):
                        lamp_num = s_num
                    else:
                        lamp_num = 5 + ((s_num - 1) % 5)
                    hw = RACK_HARDWARE[lamp_num]
                    led_idx = lamp_num - 1
                    gpio_val = hw["led_pin"]
                    buzzer_val = hw["buzzer_pin"]
                    coord = {
                        "zone": f"Gudang Utama - Rak {lamp_num:02d}",
                        "rack": f"Rak {lamp_num:02d}",
                        "level": "Level 1",
                        "slot": f"Slot {lamp_num:02d}",
                        "led_index": led_idx,
                        "lamp_number": lamp_num,
                        "gpio_pin": gpio_val,
                        "led_gpio": gpio_val,
                        "buzzer_pin": buzzer_val,
                        "buzzer_gpio": buzzer_val,
                        "audio_pattern": "titt-titt-titt (1200ms non-blocking cycle)",
                        "raw": binloc
                    }
                except Exception:
                    coord = parse_binloc_coordinate(binloc)
                    lamp_num = coord["lamp_number"]
                    led_idx = coord["led_index"]
                    gpio_val = coord["gpio_pin"]
                    buzzer_val = coord["buzzer_pin"]
            else:
                coord = parse_binloc_coordinate(binloc)
                lamp_num = coord["lamp_number"]
                led_idx = coord["led_index"]
                gpio_val = coord["gpio_pin"]
                buzzer_val = coord["buzzer_pin"]

            color_info = PALETTE[0]

            light_item = {
                "txCode": tx_code,
                "stockCode": stock_code,
                "namaMaterial": nama_material,
                "qty": qty,
                "binloc": binloc,
                "coordinate": coord,
                "rack": coord["rack"],
                "level": coord["level"],
                "slot": coord["slot"],
                "zone": coord["zone"],
                "led_index": led_idx,
                "lamp_number": lamp_num,
                "gpio_pin": gpio_val,
                "led_gpio": gpio_val,
                "buzzer_pin": buzzer_val,
                "buzzer_gpio": buzzer_val,
                "audio_pattern": coord.get("audio_pattern", "titt-titt-titt"),
                "color": color_info["rgb"],
                "color_hex": color_info["hex"],
                "color_name": color_info["name"],
                "timestamp": time.time(),
                "created_at": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                "timeout_seconds": 1800,
                "status": "ACTIVE"
            }

            # Single-Active-Lamp Rule: Matikan rak sebelumnya secara bersih
            ACTIVE_PICK_LIGHTS = [light_item]
            print(f"[Pick-to-Light TRIGGERED] Tx: {tx_code} | Binloc: {binloc} -> Rak #{lamp_num} (LED GPIO {gpio_val} | BUZZER GPIO {buzzer_val}) [{color_info['name']}]")
            send_serial_command(f"ON:{lamp_num}")

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": f"Pick-to-Light aktif untuk {binloc}",
                "light": light_item,
                "active_count": len(ACTIVE_PICK_LIGHTS),
                "active_lights": ACTIVE_PICK_LIGHTS
            }).encode('utf-8'))
            return

        elif path == '/api/pick-to-light/turn-off':
            tx_code = payload.get('txCode')
            source = payload.get('source', 'UI_DASHBOARD')

            ACTIVE_PICK_LIGHTS = []
            print(f"[Pick-to-Light TURNED OFF ALL] By source: {source} (Tx: {tx_code or 'ALL'})")
            send_serial_command("OFF")

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": "Semua lampu dan buzzer Pick-to-Light berhasil dimatikan",
                "turned_off": tx_code or "ALL",
                "source": source,
                "remaining_count": len(ACTIVE_PICK_LIGHTS),
                "active_lights": ACTIVE_PICK_LIGHTS
            }).encode('utf-8'))
            return

        elif path == '/api/upload-database':
            new_items = payload.get('items', [])
            if not isinstance(new_items, list):
                self._set_headers(400, 'application/json')
                self.wfile.write(json.dumps({"success": False, "message": "Format data tidak valid"}).encode('utf-8'))
                return

            save_json(ITEMS_FILE, new_items)

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": f"Database berhasil diperbarui ({len(new_items)} items)",
                "count": len(new_items)
            }).encode('utf-8'))
            return

        elif path == '/api/users':
            users_list = payload.get('users', [])
            if not isinstance(users_list, list):
                self._set_headers(400, 'application/json')
                self.wfile.write(json.dumps({"success": False, "message": "Format user list tidak valid"}).encode('utf-8'))
                return

            shared_db = load_json(SHARED_DB_FILE, {"transaction_logs": [], "users": []})
            shared_db["users"] = users_list
            save_json(SHARED_DB_FILE, shared_db)

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({
                "success": True,
                "message": f"Data user berhasil disimpan ({len(users_list)} users)",
                "count": len(users_list)
            }).encode('utf-8'))
            return

        elif path == '/api/reset-logs':
            shared_db = load_json(SHARED_DB_FILE, {"transaction_logs": [], "users": []})
            shared_db["transaction_logs"] = []
            save_json(SHARED_DB_FILE, shared_db)

            self._set_headers(200, 'application/json')
            self.wfile.write(json.dumps({"success": True, "message": "Riwayat transaksi berhasil direset"}).encode('utf-8'))
            return

        else:
            self._set_headers(404, 'application/json')
            self.wfile.write(json.dumps({"error": "Endpoint not found"}).encode('utf-8'))
            return

def run_server():
    server_address = (HOST, PORT)
    HTTPServer.allow_reuse_address = True
    httpd = HTTPServer(server_address, CapstoneRequestHandler)
    
    # Inisialisasi Persistent USB Serial Bridge (COM7)
    init_serial_bridge()

    # Inisialisasi Universal Cloud Relay Bridge (Vercel ke Hardware COM7)
    init_cloud_relay_bridge()

    print("============================================================")
    print(" Capstone Smart Warehouse Dashboard Backend Server Active! ")
    print(f" Server listening on host {HOST}:{PORT}")
    print(f" Local URL       : http://localhost:{PORT}")
    print(f" Hotspot Gateway : http://192.168.137.1:{PORT}")
    print(f" Status Endpoint : http://192.168.137.1:{PORT}/api/pick-to-light/status")
    print(f" Test URL (LED 7): http://192.168.137.1:{PORT}/api/pick-to-light/test")
    print(f" Serial Port     : {SERIAL_PORT_NAME or 'Tidak terhubung'}")
    print(f" Serving static  : {FRONTEND_DIR}")
    print("============================================================")
    while True:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopping server...")
            close_serial_bridge()
            httpd.server_close()
            break
        except Exception as e:
            print(f"[HTTP Server Error] {e}. Restarting server loop in 1s...")
            time.sleep(1)

if __name__ == '__main__':
    run_server()

