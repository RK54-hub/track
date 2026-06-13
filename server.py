from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3, os
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'bus_tracking.db')

app = Flask(__name__, static_folder='.')
# make CORS explicitly permissive for all endpoints (helps mobile/other origins)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

# Public URL (set at runtime if ngrok or similar tunnel is started)
PUBLIC_URL = None

# CONFIGURABLE WHITELIST (comma-separated env var, use "*" to allow all)
_ALLOWED_MOBILES_ENV = os.environ.get('ALLOWED_MOBILES', '*').strip()

if _ALLOWED_MOBILES_ENV == '*':
    ALLOWED_MOBILES = None   # None means allow all
else:
    ALLOWED_MOBILES = set([m.strip() for m in _ALLOWED_MOBILES_ENV.split(',') if m.strip()])

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    # --- Add route column ---
    c.execute('''
        CREATE TABLE IF NOT EXISTS bus_entries (
            mobile TEXT PRIMARY KEY,
            name TEXT,
            lat REAL,
            lng REAL,
            busno TEXT,
            route TEXT,           -- Added route column
            updated_at TEXT
        )
    ''')
    # If upgrading an existing DB, add the column if missing
    try:
        c.execute('ALTER TABLE bus_entries ADD COLUMN route TEXT')
    except Exception:
        pass  # Ignore if already exists
    c.execute('''
        CREATE TABLE IF NOT EXISTS access_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            requester TEXT,
            target TEXT,
            status TEXT,       -- pending / granted / denied
            created_at TEXT,
            responded_at TEXT
        )
    ''')
    # geofences table
    c.execute('''
        CREATE TABLE IF NOT EXISTS geofences (
            id TEXT PRIMARY KEY,
            lat REAL,
            lng REAL,
            radius REAL,
            name TEXT,
            created_at TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# --- Chatbot API endpoint ---
@app.route('/chatbot', methods=['POST'])
def chatbot():
    data = request.get_json(force=True)
    user_msg = data.get('message', '').strip().lower()
    # Expanded rule-based responses for all system features
    if not user_msg:
        reply = "Please enter a question."
    elif (
        ('bus' in user_msg and 'live' in user_msg) or
        ('bus' in user_msg and 'last' in user_msg) or
        (user_msg.strip() in ['bus', 'buses', 'show buses', 'show bus']) or
        (('bus' in user_msg or 'buses' in user_msg) and ('show' in user_msg or 'list' in user_msg or 'display' in user_msg))
    ):
        # Show live and last updated buses separately
        conn = get_db()
        c = conn.cursor()
        # Get all buses (busno not null)
        c.execute("SELECT name, busno, updated_at FROM bus_entries WHERE busno IS NOT NULL")
        all_buses = c.fetchall()
        live_buses = []
        last_buses = []
        now = datetime.utcnow()
        for r in all_buses:
            updated_at = r['updated_at']
            try:
                dt = datetime.strptime(updated_at, '%Y-%m-%dT%H:%M:%S.%fZ') if '.' in updated_at else datetime.strptime(updated_at, '%Y-%m-%dT%H:%M:%SZ')
                if (now - dt).total_seconds() <= 30:
                    live_buses.append(r)
                else:
                    last_buses.append(r)
            except Exception:
                last_buses.append(r)
        reply = ""
        if live_buses:
            reply += "Live buses (updated within 30s):\n" + '\n'.join([f"{r['name']} (Bus {r['busno']}) at {r['updated_at']}" for r in live_buses]) + "\n"
        else:
            reply += "No live buses found.\n"
        if last_buses:
            reply += "Last updated buses:\n" + '\n'.join([f"{r['name']} (Bus {r['busno']}) at {r['updated_at']}" for r in last_buses[:3]])
        else:
            reply += "No last updated buses found."
        conn.close()
    elif 'button' in user_msg or 'how to use' in user_msg or 'what does' in user_msg:
        reply = (
            "Button guide:\n"
            "- 'Get Started': Opens the main dashboard.\n"
            "- 'About': Shows system info.\n"
            "- 'Track': Lets you track a bus or user by mobile number.\n"
            "- 'Menu': Opens the sidebar for route planning and search.\n"
            "Other buttons manage devices, share location, or close dialogs."
        )
    elif 'map' in user_msg or 'details' in user_msg:
        reply = (
            "The map displays all live buses and users. You can zoom, pan, and click markers for info. "
            "Bus icons show their current location. The map uses Leaflet and OpenStreetMap data."
        )
    elif 'about' in user_msg or 'system' in user_msg or 'how it work' in user_msg or 'working' in user_msg:
        reply = (
            "This is the RK Live Tracking System. It tracks public buses and users in real time, "
            "shows their locations on a map, and provides route planning, geofencing, and management features. "
            "All data is stored locally for privacy and speed."
        )
    elif 'bus' in user_msg and 'location' in user_msg:
        reply = "You can view all bus locations live on the map. Click on any bus marker for details."
    elif 'how' in user_msg and 'track' in user_msg:
        reply = "To track a bus or user, enter their mobile number and click 'Track'."
    elif 'contact' in user_msg or 'help' in user_msg:
        reply = "For help, contact the system administrator or use the About button."
    elif 'feature' in user_msg or 'can i' in user_msg:
        reply = "Key features include live tracking, route planning, and geofencing."
    else:
        reply = (
            "I'm RK Assistant. You can ask me about live buses, last updated buses, how to use any button, map details, or anything about this system!"
        )
    return jsonify({'reply': reply})
def now_iso():
    return datetime.utcnow().isoformat() + 'Z'

def is_allowed_mobile(mobile):
    if not mobile: 
        return False
    if ALLOWED_MOBILES is None:
        return True
    return mobile in ALLOWED_MOBILES

@app.route('/allowed-mobiles', methods=['GET'])
def allowed_mobiles():
    try:
        if ALLOWED_MOBILES is None:
            return jsonify({'allowed': ['*']})
        return jsonify({'allowed': sorted(list(ALLOWED_MOBILES))})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# --- Location endpoints ---
@app.route('/share-location', methods=['POST'])
def share_location():
    data = request.get_json() or {}
    mobile = data.get('mobile') or data.get('mob') or data.get('id')
    lat = data.get('lat')
    lng = data.get('lng')
    name = data.get('name') or data.get('busname') or ''
    busno = data.get('busno') or ''
    route = data.get('route') or ''  # <-- Accept route from frontend
    if not mobile or lat is None or lng is None:
        return jsonify({'error': 'Missing mobile, lat or lng'}), 400
    try:
        lat = float(lat); lng = float(lng)
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid lat/lng'}), 400
    conn = get_db(); c = conn.cursor()
    c.execute('''
        INSERT OR REPLACE INTO bus_entries (mobile, name, lat, lng, busno, route, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (mobile, name, lat, lng, busno, route, now_iso()))
    conn.commit(); conn.close()
    return jsonify({'status': 'ok', 'mobile': mobile, 'lat': lat, 'lng': lng, 'route': route, 'time': now_iso()})

@app.route('/get-location', methods=['POST'])
def get_location():
    data = request.get_json() or {}
    mobile = data.get('mobile')
    if not mobile:
        return jsonify({'error': 'Missing mobile'}), 400
    conn = get_db(); c = conn.cursor()
    c.execute('SELECT mobile, name, lat, lng, busno, route, updated_at FROM bus_entries WHERE mobile = ?', (mobile,))
    row = c.fetchone(); conn.close()
    if not row:
        return jsonify({'error': 'Location not found'}), 404
    # Determine if location is live or last-known
    last_known = False
    try:
        # If updated_at is older than 30 seconds, treat as last-known
        updated_at = row['updated_at']
        dt = datetime.strptime(updated_at, '%Y-%m-%dT%H:%M:%S.%fZ') if '.' in updated_at else datetime.strptime(updated_at, '%Y-%m-%dT%H:%M:%SZ')
        if (datetime.utcnow() - dt).total_seconds() > 30:
            last_known = True
    except Exception:
        last_known = True
    result = dict(row)
    result['last_known'] = last_known
    return jsonify(result)

@app.route('/locations', methods=['GET','POST'])
def locations():
    if request.method == 'POST':
        data = request.get_json() or {}
        mobile = data.get('mobile')
    else:
        mobile = request.args.get('mobile')
    conn = get_db(); c = conn.cursor()
    if mobile:
        c.execute('SELECT mobile, name, lat, lng, busno, route, updated_at FROM bus_entries WHERE mobile = ?', (mobile,))
    else:
        c.execute('SELECT mobile, name, lat, lng, busno, route, updated_at FROM bus_entries')
    rows = c.fetchall(); conn.close()
    return jsonify({'locations': [dict(r) for r in rows]})

@app.route('/view-db', methods=['GET'])
def view_db():
    conn = get_db(); c = conn.cursor()
    c.execute('SELECT * FROM bus_entries')
    rows = c.fetchall(); conn.close()
    return jsonify([dict(r) for r in rows])

@app.route('/buses', methods=['GET', 'POST'])
def buses():
    # --- POST: upsert bus entry with route ---
    if request.method == 'POST':
        data = request.get_json() or {}
        name = (data.get('name') or '').strip()
        mobile = (data.get('mobile') or '').strip()
        busno = (data.get('busno') or '').strip()
        route = (data.get('route') or '').strip()
        lat = data.get('lat')
        lng = data.get('lng')
        if not mobile:
            return jsonify({'error': 'Missing mobile'}), 400
        try:
            conn = get_db(); c = conn.cursor()
            # Always upsert all fields, including route
            c.execute('''
                INSERT OR REPLACE INTO bus_entries (mobile, name, lat, lng, busno, route, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                mobile,
                name or None,
                float(lat) if (lat is not None and str(lat) != '') else None,
                float(lng) if (lng is not None and str(lng) != '') else None,
                busno or None,
                route or None,
                now_iso()
            ))
            conn.commit(); conn.close()
            return jsonify({'status': 'ok', 'mobile': mobile, 'name': name, 'busno': busno, 'route': route}), 201
        except Exception as e:
            return jsonify({'error': str(e)}), 500
    # --- GET: unchanged ---
    conn = get_db()
    c = conn.cursor()
    try:
        c.execute('SELECT mobile, name, lat, lng, busno, route, updated_at FROM bus_entries')
        rows = c.fetchall()
        return jsonify([dict(r) for r in rows])
    finally:
        try: conn.close()
        except: pass

# --- Access request workflow ---
@app.route('/request-access', methods=['POST'])
def request_access():
    data = request.get_json() or {}
    requester = data.get('requester'); target = data.get('target')
@app.route('/clear-normal-users', methods=['DELETE'])
def clear_normal_users():
    """Delete only normal user entries from bus_entries table."""
    try:
        conn = get_db()
        c = conn.cursor()
        # Remove entries that are not buses (no busno and no route)
        c.execute('DELETE FROM bus_entries WHERE (busno IS NULL OR busno = '') AND (route IS NULL OR route = '')')
        conn.commit()
        conn.close()
        return jsonify({'status': 'ok', 'message': 'Normal users cleared'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500
    if not requester or not target:
        return jsonify({'error': 'Missing requester or target'}), 400

    conn = get_db(); c = conn.cursor()
    # insert initial request as pending
    c.execute('INSERT INTO access_requests (requester, target, status, created_at) VALUES (?, ?, "pending", ?)',
              (requester, target, now_iso()))
    req_id = c.lastrowid

    # If target is whitelisted on the server, auto-grant immediately to avoid timeouts
    auto_granted = False
    if is_allowed_mobile(target):
        try:
            c.execute('UPDATE access_requests SET status = ?, responded_at = ? WHERE id = ?',
                      ('granted', now_iso(), req_id))
            auto_granted = True
            print(f'[request-access] Auto-granted request_id={req_id} requester={requester} target={target}')
        except Exception as e:
            print(f'[request-access] Failed to auto-grant: {e}')

    conn.commit(); conn.close()
    # Note: production should notify the target (push/SMS). Here frontend polls /access-status or /requests-for-target.
    return jsonify({'status': 'granted' if auto_granted else 'created', 'request_id': req_id, 'auto_granted': auto_granted})
    
@app.route('/access-status', methods=['POST'])
def access_status():
    data = request.get_json() or {}
    requester = data.get('requester'); target = data.get('target')
    if not requester or not target:
        return jsonify({'error': 'Missing requester or target'}), 400
    conn = get_db(); c = conn.cursor()
    c.execute('SELECT id, status, created_at, responded_at FROM access_requests WHERE requester = ? AND target = ? ORDER BY id DESC LIMIT 1',
              (requester, target))
    row = c.fetchone(); conn.close()
    if not row:
        return jsonify({'granted': False, 'status': 'none'})
    return jsonify({'granted': row['status'] == 'granted', 'status': row['status'], 'request_id': row['id']})

@app.route('/respond-access', methods=['POST'])
def respond_access():
    data = request.get_json() or {}
    target = data.get('target'); requester = data.get('requester'); action = (data.get('action') or '').lower()
    if not target or not requester or action not in ('grant','deny'):
        return jsonify({'error': 'Missing/invalid data'}), 400

    # Only allow responses if the target is whitelisted
    if not is_allowed_mobile(target):
        print(f'[respond-access] ✗ Target not authorized: {target}')
        return jsonify({'error': 'Target not authorized to respond'}), 403

    new_status = 'granted' if action == 'grant' else 'denied'
    conn = get_db(); c = conn.cursor()
    c.execute('UPDATE access_requests SET status = ?, responded_at = ? WHERE requester = ? AND target = ? AND status = "pending"',
              (new_status, now_iso(), requester, target))
    conn.commit(); updated = c.rowcount; conn.close()
    return jsonify({'status': new_status, 'updated': updated})

@app.route('/requests-for-target', methods=['GET'])
def requests_for_target():
    target = request.args.get('target')
    if not target:
        return jsonify({'error': 'Missing target'}), 400
    conn = get_db(); c = conn.cursor()
    c.execute('SELECT id, requester, status, created_at, responded_at FROM access_requests WHERE target = ? ORDER BY id DESC', (target,))
    rows = c.fetchall(); conn.close()
    return jsonify({'requests': [dict(r) for r in rows]})


@app.route('/geofences', methods=['GET','POST','DELETE'])
def geofences_api():
    try:
        conn = get_db(); c = conn.cursor()
        if request.method == 'GET':
            c.execute('SELECT id, lat, lng, radius, name, created_at FROM geofences')
            rows = c.fetchall(); conn.close()
            return jsonify({'geofences': [dict(r) for r in rows]})
        if request.method == 'POST':
            data = request.get_json() or {}
            gid = (data.get('id') or '').strip()
            lat = data.get('lat'); lng = data.get('lng'); radius = data.get('radius')
            name = (data.get('name') or '').strip()
            if not gid or lat is None or lng is None or radius is None:
                return jsonify({'error': 'Missing fields'}), 400
            c.execute('INSERT OR REPLACE INTO geofences (id, lat, lng, radius, name, created_at) VALUES (?, ?, ?, ?, ?, ?)',
                      (gid, float(lat), float(lng), float(radius), name, now_iso()))
            conn.commit(); conn.close()
            return jsonify({'status': 'ok', 'id': gid})
        if request.method == 'DELETE':
            gid = request.args.get('id')
            if not gid:
                return jsonify({'error': 'Missing id'}), 400
            c.execute('DELETE FROM geofences WHERE id = ?', (gid,))
            conn.commit(); conn.close()
            return jsonify({'status': 'deleted', 'id': gid})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/stop-tracking', methods=['POST'])
def stop_tracking():
    data = request.get_json() or {}
    mobile = data.get('mobile')
    if not mobile:
        return jsonify({'error': 'Missing mobile'}), 400
    conn = get_db(); c = conn.cursor()
    c.execute('DELETE FROM bus_entries WHERE mobile = ?', (mobile,))
    conn.commit(); conn.close()
    return jsonify({'status': 'stopped'})

@app.route('/clear-db', methods=['DELETE'])
def clear_db():
    """Clear all records from the database tables"""
    try:
        conn = get_db()
        c = conn.cursor()
        c.execute('DELETE FROM bus_entries')
        c.execute('DELETE FROM access_requests')
        conn.commit()
        conn.close()
        return jsonify({'status': 'ok', 'message': 'Database cleared'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/optimize-route', methods=['POST'])
def optimize_route():
    """Simple nearest-neighbor TSP optimizer. Expects JSON: { points: [ {lat:.., lng:.., id?:..}, ... ] }
    Returns ordered list of points.
    """
    data = request.get_json() or {}
    pts = data.get('points')
    if not pts or not isinstance(pts, list):
        return jsonify({'error': 'Missing points list'}), 400

    def hav(a,b):
        import math
        R = 6371e3
        toRad = math.pi/180
        phi1 = a['lat']*toRad; phi2 = b['lat']*toRad
        dphi = (b['lat']-a['lat'])*toRad; dl = (b['lng']-a['lng'])*toRad
        sa = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dl/2)**2
        return R * 2 * math.atan2(math.sqrt(sa), math.sqrt(1-sa))

    n = len(pts)
    used = [False]*n
    route = []
    cur = 0
    for i in range(n):
        route.append(pts[cur]); used[cur] = True
        best = -1; bd = float('inf')
        for j in range(n):
            if used[j]: continue
            d = hav(pts[cur], pts[j])
            if d < bd: bd = d; best = j
        if best == -1: break
        cur = best

    return jsonify({'optimized': route})


@app.route('/interpolate-path', methods=['POST'])
def interpolate_path():
    """Interpolate between list of points. POST JSON: { points: [{lat,lng},...], count: int }
       returns { points: [...] }
    """
    data = request.get_json() or {}
    pts = data.get('points') or []
    count = int(data.get('count') or 0)
    if not pts or count <= 0:
        return jsonify({'points': pts})
    # naive linear interpolation along segments to produce approximately count points
    out = []
    totalSegs = max(1, len(pts)-1)
    perSeg = max(1, count // totalSegs)
    for i in range(len(pts)-1):
        a = pts[i]; b = pts[i+1]
        out.append({'lat': a['lat'], 'lng': a['lng']})
        for s in range(1, perSeg+1):
            t = s / (perSeg+1)
            out.append({'lat': a['lat'] + (b['lat']-a['lat'])*t, 'lng': a['lng'] + (b['lng']-a['lng'])*t})
    out.append({'lat': pts[-1]['lat'], 'lng': pts[-1]['lng']})
    return jsonify({'points': out})


@app.route('/nearest-stops', methods=['GET'])
def nearest_stops():
    """Return nearest permanent stops (server-side). Query params: lat, lng, n"""
    try:
        lat = request.args.get('lat'); lng = request.args.get('lng'); n = int(request.args.get('n') or 3)
        if lat is None or lng is None:
            return jsonify({'error': 'Missing lat/lng'}), 400
        lat = float(lat); lng = float(lng)
        # hard-coded stops (mirror frontend list) - read from file if available
        STOPS = [
            {'name':'Kottapattu Bus Stop','lat':10.77534,'lng':78.70338},
            {'name':'Trichy International Airport Bus Stop','lat':10.76007,'lng':78.70656},
            {'name':'Subramaniyapuram Bus Stop','lat':10.78576,'lng':78.69900},
            {'name':'Jail Corner Bus Stop','lat':10.78176,'lng':78.70161},
            {'name':'Morise City Bus Stop','lat':10.74698,'lng':78.71284},
            {'name':'Thruverilchypatti Bus Stop','lat':10.74319,'lng':78.71471},
            {'name':'Gundur Bus Stop','lat':10.73466,'lng':78.71697},
            {'name':'M.I.E.T Bus Stop','lat':10.72921,'lng':78.71883},
            {'name':'Mathurroundanam Bus Stop','lat':10.71663,'lng':78.72332},
            {'name':'Palaya Police Station Bus Stop','lat':10.71184,'lng':78.72506},
            {'name':'Aavur Road Bus Stop','lat':10.70627,'lng':78.72744},
            {'name':'Thenampillai Bus Stop','lat':10.69928,'lng':78.73234},
            {'name':'Kainangkarai Bus Stop','lat':10.68845,'lng':78.73592},
            {'name':'Mandaiyursalai Bus Stop','lat':10.66168,'lng':78.74036},
            {'name':'Anna University Bus Stop','lat':10.65754,'lng':78.74086},
            {'name':'Suriya Bus Stop','lat':10.65223,'lng':78.74200},
            {'name':'Seplanthopu Bus Stop','lat':10.64558,'lng':78.74334},
            {'name':'Veerampatti Bus Stop','lat':10.63925,'lng':78.74531},
            {'name':'Nallur Bus Stop','lat':10.63184,'lng':78.74766},
            {'name':'Nallur Toll Bus Stop','lat':10.62721,'lng':78.74752},
            {'name':'Pallikudam Bus Stop','lat':10.61147,'lng':78.75929},
            {'name':'Kalamavur Gate Bus Stop','lat':10.60022,'lng':78.76188},
            {'name':'Mookambigai College Of Engineering','lat':10.59515,'lng':78.76586},
            {'name':'Puthu Theru Bus Stop','lat':10.75032,'lng':78.71121},
            {'name':'Bharathidasan University Bus Stop','lat':10.67806,'lng':78.73773}
        ]
        # compute haversine
        import math
        def hav(aLat,aLng,bLat,bLng):
            toRad = math.pi/180
            R = 6371e3
            phi1 = aLat*toRad; phi2 = bLat*toRad
            dphi = (bLat-aLat)*toRad; dl = (bLng-aLng)*toRad
            sa = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dl/2)**2
            return R * 2 * math.atan2(math.sqrt(sa), math.sqrt(1-sa))
        scored = []
        for s in STOPS:
            d = hav(lat,lng,s['lat'],s['lng'])
            scored.append({'name':s['name'],'lat':s['lat'],'lng':s['lng'],'d':d})
        scored.sort(key=lambda x: x['d'])
        return jsonify({'stops': scored[:n]})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# --- Simple viewer page to open in browser ---
@app.route('/view-locations', methods=['GET'])
def view_locations_page():
    html = """<!doctype html><html><head><meta charset="utf-8"><title>Live Locations</title>
    <meta name="viewport" content="width=device-width,initial-scale=1"/><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
    <style>html,body,#map{height:100%;margin:0;padding:0} .info{position:absolute;left:8px;top:8px;z-index:600;background:#fff;padding:6px;border-radius:4px;}</style></head>
    <body><div class="info">Live locations (updates every 2s)</div><div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>(function(){const origin=window.location.origin||'';const map=L.map('map').setView([20.5937,78.9629],6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map);let markers={};
    async function fetchLocs(){try{const r=await fetch(origin+'/locations');if(!r.ok)throw new Error('HTTP '+r.status);
    const j=await r.json();if(!j||!Array.isArray(j.locations))return;
    const keys=new Set();j.locations.forEach(loc=>{if(loc.lat==null||loc.lng==null)return;const key=loc.mobile||loc.busno||loc.name;keys.add(key);
    if(markers[key]) markers[key].setLatLng([loc.lat,loc.lng]); else markers[key]=L.marker([loc.lat,loc.lng]).addTo(map).bindPopup('<b>'+ (loc.name||'') +'</b><br/>'+(loc.mobile||''));
    });
    Object.keys(markers).forEach(k=>{ if(!keys.has(k)){ map.removeLayer(markers[k]); delete markers[k]; }});
    const coords=Object.values(markers).map(m=>m.getLatLng()); if(coords.length && !map._fit){ map.fitBounds(coords,{padding:[40,40]}); map._fit=true; }
    }catch(e){console.warn('fetchLocs',e);} }
    fetchLocs();setInterval(fetchLocs,2000);})();</script></body></html>"""
    return html

# --- Debug / diagnostic endpoints ---
@app.route('/ping', methods=['GET'])
def ping():
    return jsonify({'status': 'ok', 'service': 'Live Tracking Server'})

@app.route('/get-ngrok-url', methods=['GET'])
def get_ngrok_url():
    """Return the current ngrok URL if available"""
    if PUBLIC_URL:
        return jsonify({'public_url': PUBLIC_URL})
    return jsonify({'public_url': None, 'message': 'No public URL available'})

@app.route('/get-lan-ip', methods=['GET'])
def get_lan_ip():
    """Return the detected LAN IP address of this hardware/server."""
    try:
        import socket
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        lan_ip = s.getsockname()[0]
        s.close()
        return jsonify({'lan_ip': lan_ip})
    except Exception as e:
        return jsonify({'lan_ip': None, 'error': str(e)}), 500

# ============================================================
# Store Mobile Endpoints (modified to enforce whitelist)
# ============================================================
@app.route('/store-mobile', methods=['POST'])
def store_mobile_post():
	"""Store mobile number and name via POST"""
	data = request.get_json() or {}
	mobile = (data.get('mobile') or '').strip()
	name = (data.get('name') or '').strip()
	
	print(f'[POST /store-mobile] Received mobile: {mobile}, name: {name}')
	
	if not mobile:
		print('[POST /store-mobile] ✗ Mobile is empty')
		return jsonify({'ok': False, 'message': 'Mobile number is required'}), 400

	# enforce server-side whitelist
	if not is_allowed_mobile(mobile):
		print(f'[POST /store-mobile] ✗ Mobile not allowed: {mobile}')
		return jsonify({'ok': False, 'message': 'Mobile not authorized'}), 403
	
	try:
		conn = get_db()
		c = conn.cursor()
		
		# Create accounts table if not exists
		c.execute('''
			CREATE TABLE IF NOT EXISTS accounts (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				mobile TEXT UNIQUE NOT NULL,
				name TEXT,
				created_at TEXT DEFAULT CURRENT_TIMESTAMP,
				updated_at TEXT DEFAULT CURRENT_TIMESTAMP
			)
		''')
		
		# Insert mobile and name
		c.execute(
			'INSERT OR REPLACE INTO accounts (mobile, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
			(mobile, name, now_iso(), now_iso())
		)
		
		conn.commit()
		changes = c.rowcount
		conn.close()
		
		print(f'[POST /store-mobile] ✓ Stored successfully | Mobile: {mobile}, Name: {name} | Changes: {changes}')
		
		return jsonify({
			'ok': True,
			'message': 'Mobile and name stored successfully',
			'mobile': mobile,
			'name': name,
			'timestamp': now_iso()
		}), 201
		
	except Exception as error:
		print(f'[POST /store-mobile] ✗ Database error: {str(error)}')
		return jsonify({'ok': False, 'message': f'Database error: {str(error)}'}), 500

@app.route('/store-mobile', methods=['GET'])
def store_mobile_get():
	"""Store mobile number via GET (fallback)"""
	mobile = (request.args.get('mobile', '') or '').strip()
	name = (request.args.get('name', '') or '').strip()
	
	print(f'[GET /store-mobile] Received mobile: {mobile}, name: {name}')
	
	if not mobile:
		print('[GET /store-mobile] ✗ Mobile is empty')
		return jsonify({'ok': False, 'message': 'Mobile number is required'}), 400

	# enforce server-side whitelist
	if not is_allowed_mobile(mobile):
		print(f'[GET /store-mobile] ✗ Mobile not allowed: {mobile}')
		return jsonify({'ok': False, 'message': 'Mobile not authorized'}), 403
	
	try:
		conn = get_db()
		c = conn.cursor()
		
		# Create accounts table if not exists
		c.execute('''
			CREATE TABLE IF NOT EXISTS accounts (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				mobile TEXT UNIQUE NOT NULL,
				name TEXT,
				created_at TEXT DEFAULT CURRENT_TIMESTAMP,
				updated_at TEXT DEFAULT CURRENT_TIMESTAMP
			)
		''')
		
		# Insert mobile and name
		c.execute(
			'INSERT OR REPLACE INTO accounts (mobile, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
			(mobile, name, now_iso(), now_iso())
		)
		
		conn.commit()
		conn.close()
		
		print(f'[GET /store-mobile] ✓ Stored successfully | Mobile: {mobile}, Name: {name}')
		
		return jsonify({
			'ok': True,
			'message': 'Mobile and name stored successfully',
			'mobile': mobile,
			'name': name
		}), 200
		
	except Exception as error:
		print(f'[GET /store-mobile] ✗ Database error: {str(error)}')
		return jsonify({'ok': False, 'message': f'Database error: {str(error)}'}), 500

# --- Optional: ngrok support for public tunneling (no firewall changes required)
try:
    from pyngrok import ngrok, conf as ngrok_conf
except Exception:
    ngrok = None
    ngrok_conf = None

# --- static serve fallback ---
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_file(path):
    if path == '':
        index = os.path.join(BASE_DIR, 'index.html')
        if os.path.exists(index):
            return send_from_directory(BASE_DIR, 'index.html')
        return jsonify({'status': 'Live Tracking Server', 'endpoints': ['/share-location','/get-location','/locations','/request-access']})
    if os.path.exists(os.path.join(BASE_DIR, path)):
        return send_from_directory(BASE_DIR, path)
    return jsonify({'error': 'Not Found'}), 404

@app.route('/whatsapp-link', methods=['GET'])
def whatsapp_link():
    """
    Returns a WhatsApp click-to-chat link with both LAN and ngrok public URLs in the message.
    Example: /whatsapp-link?to=919999999999&request_id=363&requester=req_isibl5al4
    """
    to = request.args.get('to', '')  # WhatsApp number in international format
    request_id = request.args.get('request_id', '')
    requester = request.args.get('requester', '')
    ngrok_url = PUBLIC_URL or ''
    # Try to get LAN IP for local link
    lan_ip = None
    try:
        import socket
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        lan_ip = s.getsockname()[0]
        s.close()
    except Exception:
        lan_ip = None

    if not lan_ip or lan_ip.startswith('127.'):
        try:
            import socket
            for info in socket.getaddrinfo(socket.gethostname(), None):
                candidate = info[4][0]
                if candidate and not candidate.startswith('127.') and ':' not in candidate:
                    lan_ip = candidate
                    break
        except Exception:
            pass

    if not lan_ip:
        lan_ip = '127.0.0.1'

    port = int(os.environ.get('PORT', 3000))
    # Compose links
    local_link = f"http://{lan_ip}:{port}/?request_id={request_id}&requester={requester}"
    public_link = ngrok_url + f"/?request_id={request_id}&requester={requester}" if ngrok_url else None
    msg = (
        "Live tracking request from RK Live Tracking System\n\n"
        f"Requester: {requester}\n\n"
        f"Tap to grant access:\n{local_link}\n\n"
        f"Public link (fallback):\n{public_link or 'No public tunnel available. Connect with the local LAN link above or start ngrok manually.'}"
    )
    import urllib.parse
    encoded_msg = urllib.parse.quote(msg)
    wa_url = f"https://wa.me/{to}?text={encoded_msg}" if to else f"https://wa.me/?text={encoded_msg}"
    return jsonify({
        'whatsapp_link': wa_url,
        'message': msg,
        'ngrok_url': ngrok_url,
        'local_link': local_link,
        'public_link': public_link
    })

if __name__ == '__main__':
    import socket, subprocess, time, json, urllib.request, shutil, platform

    # replace the previous try_open_firewall with this improved version
    def try_open_firewall(port):
        """Best-effort: try to open the given TCP port or allow the current Python executable.
        Requires elevated privileges. Prints exact commands to run if it cannot.
        """
        import sys
        print('Attempting to open firewall port (best-effort) ...')
        system = platform.system().lower()
        # Windows: prefer program rule (allows python.exe), fallback to port rule
        if system == 'windows':
            py = sys.executable
            # Check whether the process already has admin privileges
            is_admin = False
            try:
                import ctypes
                is_admin = ctypes.windll.shell32.IsUserAnAdmin() != 0
            except Exception:
                is_admin = False

            ps_cmd = f'New-NetFirewallRule -DisplayName "LiveTracking (python)" -Direction Inbound -Program "{py}" -Action Allow -Profile Any'
            netsh_cmd = f'netsh advfirewall firewall add rule name="LiveTracking (python)" dir=in action=allow program="{py}" enable=yes'

            if not is_admin:
                print('  Not running as administrator. Skipping automatic Windows firewall rule creation.')
                print('  Run one of these in an Admin PowerShell if you need external access:')
                print('    PowerShell:')
                print('      ' + ps_cmd)
                print('    OR (legacy netsh):')
                print('      ' + netsh_cmd)
                return False

            try:
                subprocess.run(['powershell', '-NoProfile', '-Command', ps_cmd], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                print('Windows firewall rule (program) added via PowerShell.')
                return True
            except Exception as e_ps:
                try:
                    subprocess.run(['netsh', 'advfirewall', 'firewall', 'add', 'rule', 'name=LiveTracking (python)', 'dir=in', 'action=allow', f'program={py}', 'enable=yes'], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                    print('Windows firewall rule (program) added via netsh.')
                    return True
                except Exception as e_ns:
                    print('Could not add Windows firewall rule automatically. Run one of these in an Admin PowerShell:')
                    print('  PowerShell:')
                    print('    ' + ps_cmd)
                    print('  OR (legacy netsh):')
                    print('    ' + netsh_cmd)
                    print('PowerShell error:', str(e_ps))
                    print('netsh error:', str(e_ns))
                    return False
        # linux variants
        if shutil.which('ufw'):
            cmd = ['sudo', 'ufw', 'allow', f'{port}/tcp']
            try:
                p = subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                print('ufw rule added.')
                return True
            except Exception as e:
                print('Could not add ufw rule. Run as root or execute:')
                print('  ' + ' '.join(cmd))
                print('Error:', str(e))
                return False
        if shutil.which('firewall-cmd'):
            cmd1 = ['sudo', 'firewall-cmd', '--permanent', f'--add-port={port}/tcp']
            cmd2 = ['sudo', 'firewall-cmd', '--reload']
            try:
                subprocess.run(cmd1, check=True)
                subprocess.run(cmd2, check=True)
                print('firewalld rule added.')
                return True
            except Exception as e:
                print('Could not add firewalld rule. Run as root or execute:')
                print('  ' + ' '.join(cmd1))
                print('  ' + ' '.join(cmd2))
                print('Error:', str(e))
                return False
        # macOS guidance
        if system == 'darwin':
            print('macOS detected. Please allow "python" (or your interpreter) in System Preferences → Security & Privacy → Firewall → Firewall Options.')
            return False
        print('No known firewall tool detected. Please open TCP port', port, 'manually in your OS firewall.')
        return False

    def get_local_ips():
        ips = set()
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(('8.8.8.8', 80))
            ips.add(s.getsockname()[0]); s.close()
        except Exception:
            pass
        try:
            hn = socket.gethostname()
            for info in socket.getaddrinfo(hn, None):
                ips.add(info[4][0])
        except Exception:
            pass
        return [ip for ip in ips if not ip.startswith('127.') and ':' not in ip]

    local_ips = get_local_ips() 
    PORT = int(os.environ.get('PORT', 3000))
    print('Starting Live Tracking Server')
    print(f'  Listening on 0.0.0.0:{PORT}')
    if local_ips:
        for ip in local_ips:
            print(f'  -> reachable on http://{ip}:{PORT}/')
    else:
        print('  (Could not detect local LAN IP; use the machine IP or http://localhost:{PORT})')

    # Attempt to open firewall port (best-effort). This may require elevated privileges.
    try_open_firewall(PORT)

    # --- enhanced ngrok logic: try pyngrok (with token), then fall back to starting ngrok binary if available ---
    public_url = None
    ngrok_proc = None
    if ngrok is not None and ngrok_conf is not None:
        NGROK_TOKEN = os.environ.get('NGROK_AUTH_TOKEN') or os.environ.get('NGROK_TOKEN')
        if NGROK_TOKEN:
            try:
                ngrok_conf.get_default().auth_token = NGROK_TOKEN
                tunnel = ngrok.connect(PORT, bind_tls=True)
                public_url = getattr(tunnel, 'public_url', None) or str(tunnel)
                print(f'  ngrok (pyngrok) tunnel started: {public_url}')
                # publish to module-level PUBLIC_URL so /status can return it
                try:
                    PUBLIC_URL = public_url
                except Exception:
                    globals()['PUBLIC_URL'] = public_url
            except Exception as e:
                print('  pyngrok failed to start tunnel:', str(e))
        else:
            print('  pyngrok installed but NGROK_AUTH_TOKEN not set. To enable, set NGROK_AUTH_TOKEN env var.')
    else:
        print('  pyngrok not available (optional).')

    # fallback: try to start local ngrok binary (if pyngrok didn't provide public_url)
    def query_ngrok_api(retries=40, delay=0.5):
        url = 'http://127.0.0.1:4040/api/tunnels'
        for _ in range(retries):
            try:
                with urllib.request.urlopen(url, timeout=2) as resp:
                    data = json.load(resp)
                    for t in data.get('tunnels', []):
                        # prefer https tunnel
                        if t.get('proto') in ('https','http') and t.get('public_url'):
                            return t.get('public_url')
            except Exception:
                time.sleep(delay)
        return None

    if public_url is None:
        # try starting ngrok binary if present in PATH
        ngrok_bin = shutil.which('ngrok')
        if ngrok_bin:
            try:
                print('  Attempting to start local ngrok binary as fallback...')
                # start "ngrok http PORT" in background
                ngrok_proc = subprocess.Popen([ngrok_bin, 'http', str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
                # poll the local ngrok API for the public URL
                public_url = query_ngrok_api(retries=40, delay=0.5)
                if ngrok_proc.poll() is not None and ngrok_proc.stderr is not None:
                    err = ngrok_proc.stderr.read().strip()
                    if err:
                        print('  ngrok binary stderr:', err)
                if public_url:
                    print(f'  ngrok binary tunnel started: {public_url}')
                    try:
                        PUBLIC_URL = public_url
                    except Exception:
                        globals()['PUBLIC_URL'] = public_url
                else:
                    print('  ngrok binary started but no tunnel detected on http://127.0.0.1:4040 — check ngrok logs or run ngrok manually.')
            except Exception as e:
                print('  Failed to start ngrok binary:', str(e))
        else:
            print('  ngrok binary not found in PATH. Install ngrok or set NGROK_AUTH_TOKEN for pyngrok.')

    if public_url is None:
        print('  No public tunnel created. To expose the server publicly either:')
        print('    - install pyngrok and set NGROK_AUTH_TOKEN (pip install pyngrok; set env NGROK_AUTH_TOKEN), or')
        print('    - install ngrok binary and ensure it is in your PATH, or')
        print('    - open your system firewall and use the printed LAN IP and port.')
    else:
        print(f'  Public URL: {public_url}')
        print('  Note: use this HTTPS URL to access the app from mobile and to get geolocation permission in browsers.')

    # --- HTTPS setup: prefer existing cert/key, else try to generate a self-signed cert using openssl ---
    cert_file = os.path.join(BASE_DIR, 'server.crt')
    key_file = os.path.join(BASE_DIR, 'server.key')
    ssl_context = None
    if os.path.exists(cert_file) and os.path.exists(key_file):
        ssl_context = (cert_file, key_file)
        print(f'  Using existing certificate: {cert_file} / {key_file}')
    else:
        # try to auto-generate a self-signed cert if openssl is available
        openssl_bin = shutil.which('openssl')
        if openssl_bin:
            try:
                print('  Generating self-signed certificate using OpenSSL (valid 365 days)...')
                # create certificate without interactive prompt (CN=localhost)
                subprocess.run([openssl_bin, 'req', '-x509', '-nodes', '-newkey', 'rsa:2048', '-days', '365',
                                '-keyout', key_file, '-out', cert_file, '-subj', '/CN=localhost'],
                               check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                if os.path.exists(cert_file) and os.path.exists(key_file):
                    ssl_context = (cert_file, key_file)
                    print(f'  Created self-signed certificate: {cert_file} / {key_file}')
            except Exception as e:
                print('  Failed to create self-signed certificate with OpenSSL:', str(e))
        else:
            print('  OpenSSL not found in PATH; cannot auto-generate certificate.')
            print('  To enable HTTPS place server.crt and server.key in the project directory or install OpenSSL.')

    # Run Flask app with or without SSL depending on availability
    try:
        if ssl_context:
            print(f'  Starting HTTPS server on https://0.0.0.0:{PORT}/ (may show certificate warnings for self-signed cert)')
            app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True, use_reloader=False, ssl_context=ssl_context)
        else:
            print(f'  Starting HTTP server on http://0.0.0.0:{PORT}/')
            app.run(host='0.0.0.0', port=PORT, debug=False, threaded=True, use_reloader=False)
    finally:
        # cleanup fallback ngrok binary process if we started one
        try:
            if ngrok_proc and ngrok_proc.poll() is None:
                ngrok_proc.terminate()
        except Exception:
            pass