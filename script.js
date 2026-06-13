// --- Patch: Normalize bus stop name matching for route finding ---
function normalizeName(str) {
    return (str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// --- View DB Dialog: Scroll Up/Down Buttons ---
			document.addEventListener('DOMContentLoaded', function() {
				var viewDbList = document.getElementById('view-db-list');
				var dbScrollUpBtn = document.getElementById('db-scroll-up');
				var dbScrollDownBtn = document.getElementById('db-scroll-down');
				if (viewDbList && dbScrollUpBtn) {
					dbScrollUpBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						viewDbList.scrollBy({ top: -100, behavior: 'smooth' });
					});
				}
				if (viewDbList && dbScrollDownBtn) {
					dbScrollDownBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						viewDbList.scrollBy({ top: 100, behavior: 'smooth' });
					});
				}
			});
		// Fills the bus entry dialog's lat/lng fields with the user's current location
		function fillCurrentLocationIntoDialog(showStatus) {
			if (!navigator.geolocation) {
				setBusStatus('Geolocation not supported', true);
				return;
			}
			setBusStatus('Getting current location...', !!showStatus);
			navigator.geolocation.getCurrentPosition(function(pos) {
				if (busEntryLat) busEntryLat.value = pos.coords.latitude;
				if (busEntryLng) busEntryLng.value = pos.coords.longitude;
				setBusStatus('Location filled', !!showStatus);
			}, function(err) {
				setBusStatus('Could not get location', true);
			}, { enableHighAccuracy: true, timeout: 10000 });
		}
'use strict';
window.ngrokUrl = null;

// Single cleaned script for the app
(function () {
	// --- Chatbot UI and Logic ---
	document.addEventListener('DOMContentLoaded', function () {
		const chatbotBtn = document.getElementById('chatbot-btn');
		const chatbotWindow = document.getElementById('chatbot-window');
		const chatbotClose = document.getElementById('chatbot-close');
		const chatbotForm = document.getElementById('chatbot-form');
		const chatbotInput = document.getElementById('chatbot-input');
		const chatbotMessages = document.getElementById('chatbot-messages');
		let isLoading = false;

		if (chatbotBtn && chatbotWindow) {
			chatbotBtn.addEventListener('click', () => {
				chatbotWindow.style.display = 'flex';
				chatbotInput.focus();
			});
		}
		if (chatbotClose) {
			chatbotClose.addEventListener('click', () => {
				chatbotWindow.style.display = 'none';
			});
		}

		if (chatbotForm) {
			chatbotForm.addEventListener('submit', async function (e) {
				e.preventDefault();
				const userMsg = chatbotInput.value.trim();
				if (!userMsg || isLoading) return;
				appendChatMsg('user', userMsg);
				chatbotInput.value = '';
				chatbotInput.disabled = true;
				isLoading = true;
				appendChatMsg('bot', '...'); // Loading indicator
				autoScroll();
				try {
					const resp = await fetch('/chatbot', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ message: userMsg })
					});
					const data = await resp.json();
					replaceLastBotMsg(data.reply || 'Sorry, I could not understand.');
				} catch (e) {
					replaceLastBotMsg('Sorry, there was a problem connecting to the assistant.');
				}
				chatbotInput.disabled = false;
				isLoading = false;
				chatbotInput.focus();
			});
		}

		// Keyboard shortcut: Enter to send, Esc to close
		if (chatbotInput) {
			chatbotInput.addEventListener('keydown', function(e) {
				if (e.key === 'Escape') {
					chatbotWindow.style.display = 'none';
				}
			});
		}

		function appendChatMsg(sender, text) {
			const msgDiv = document.createElement('div');
			msgDiv.style.margin = '6px 0';
			msgDiv.style.padding = '6px 10px';
			msgDiv.style.borderRadius = '10px';
			msgDiv.style.maxWidth = '85%';
			msgDiv.style.wordBreak = 'break-word';
			msgDiv.style.background = sender === 'user' ? '#e3f0ff' : '#e9e9e9';
			msgDiv.style.alignSelf = sender === 'user' ? 'flex-end' : 'flex-start';
			msgDiv.textContent = text;
			msgDiv.className = 'chatbot-msg-' + sender;
			chatbotMessages.appendChild(msgDiv);
			autoScroll();
		}

		function replaceLastBotMsg(text) {
			const msgs = chatbotMessages.querySelectorAll('.chatbot-msg-bot');
			if (msgs.length > 0) {
				msgs[msgs.length - 1].textContent = text;
				autoScroll();
			}
		}

		function autoScroll() {
			chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
		}
	});
	// Helpers
	function $(id) { return document.getElementById(id); }
	function exists(el) { return typeof el !== 'undefined' && el !== null; }

	// Geocoding helper (Nominatim)
	// --- Geocode a location name to coordinates using Nominatim ---
function geocodeLocation(query) {
  return fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then((data) => {
      if (data && data.length > 0) {
        return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      } else {
        throw new Error('Location not found: ' + query);
      }
    });
}

// Alternate: async/await variant (swap in if preferred)
/*
async function geocodeLocation_async(query) {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
  const data = await res.json();
  if (data && data.length > 0) return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  throw new Error('Location not found: ' + query);
}
*/

	// Expose initializeMap globally
	window.initializeMap = function initializeMap() {
		if (window._mapInitialized) return;
		window._mapInitialized = true;
		// Try to center map on user's current location
		function setupMap(center, zoom) {
			// Ensure the map div exists before initializing
			var mapDiv = document.getElementById('map');
			if (!mapDiv) {
				console.error('Map div not found!');
				return;
			}
			window.map = L.map('map', { zoomControl: false }).setView(center, zoom);
			const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '© OpenStreetMap contributors'
			}).addTo(window.map);
			window.normalTileLayer = osm;
			window.satelliteTileLayer = null;
			window.satelliteLabelsLayer = null;
			window.isSatelliteView = false;
			// Add zoom control only after map is created
			const zoomControl = L.control.zoom({ position: 'bottomright' }).addTo(window.map);
			setTimeout(() => {
				const zoomElem = document.querySelector('.leaflet-control-zoom.leaflet-bar.leaflet-control');
				if (zoomElem) {
					zoomElem.style.marginBottom = '60px';
					zoomElem.style.marginRight = '10px';
				}
			}, 200);
		}

		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(
				function (position) {
					setupMap([position.coords.latitude, position.coords.longitude], 13);
				},
				function () {
					// Fallback to default center if location not available
					setupMap([20.5937, 78.9629], 6);
				},
				{ enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
			);
		} else {
			// Geolocation not supported
			setupMap([20.5937, 78.9629], 6);
		}

		// (Zoom control now added inside setupMap only)

		// --- Permanent stops: create markers once and store them ---
		// (replaces previous single-marker try block)
		(function () {
			const PERMANENT_STOPS = [
				{ name: 'Kottapattu Bus Stop', lat: 10.77534, lng: 78.70338 },
				{ name: 'Trichy International Airport Bus Stop', lat: 10.76007, lng: 78.70656 },
				{ name: 'Subramaniyapuram Bus Stop', lat: 10.78576, lng: 78.69900 },
				{ name: 'Jail Corner Bus Stop', lat: 10.78176, lng: 78.70161 },
				{ name: 'Morise City Bus Stop', lat: 10.74698, lng: 78.71284 },
				{ name: 'Thruverilchypatti Bus Stop', lat: 10.74319, lng: 78.71471 },
				{ name: 'Gundur Bus Stop', lat: 10.73466, lng: 78.71697 },
				{ name: 'M.I.E.T Bus Stop', lat: 10.72921, lng: 78.71883 },
				{ name: 'Mathurroundanam Bus Stop', lat: 10.71663, lng: 78.72332 },
				{ name: 'Palaya Police Station Bus Stop', lat: 10.71184, lng: 78.72506 },
				{ name: 'Aavur Road Bus Stop', lat: 10.70627, lng: 78.72744 },
				{ name: 'Thenampillai Bus Stop', lat: 10.69928, lng: 78.73234 },
				{ name: 'Kainangkarai Bus Stop', lat: 10.68845, lng: 78.73592 },
				{ name: 'Mandaiyursalai Bus Stop', lat: 10.66168, lng: 78.74036 },
				{ name: 'Anna University Bus Stop', lat: 10.65754, lng: 78.74086 },
				{ name: 'Suriya Bus Stop', lat: 10.65223, lng: 78.74200 },
				{ name: 'Seplanthopu Bus Stop', lat: 10.64558, lng: 78.74334 },
				{ name: 'Veerampatti Bus Stop', lat: 10.63925, lng: 78.74531 },
				{ name: 'Nallur Bus Stop', lat: 10.63184, lng: 78.74766 },
				{ name: 'Nallur Toll Bus Stop', lat: 10.62721, lng: 78.74752 },
				{ name: 'Pallikudam Bus Stop', lat: 10.61147, lng: 78.75929 },
				{ name: 'Kalamavur Gate Bus Stop', lat: 10.60022, lng: 78.76188 },
				{ name: 'Mookambigai College Of Engineering', lat: 10.59515, lng: 78.76586 },
				{ name: 'Puthu Theru Bus Stop', lat: 10.75032, lng: 78.71121 },
				{ name: 'Bharathidasan University Bus Stop', lat: 10.67806, lng: 78.73773 }
			];

			window.permanentMarkers = window.permanentMarkers || [];
			let busIcon = null;
			// Moved getBusIconForZoom to global scope below


			// Ensure floating popup elements are available
			const routeInfoDistance = document.getElementById('route-info-distance');
			const routeInfoDuration = document.getElementById('route-info-duration');
			try {
				   busIcon = (typeof getBusIconForZoom === 'function') ? getBusIconForZoom(window.map.getZoom()) : null;
			   } catch (e) { busIcon = null; }

			   PERMANENT_STOPS.forEach(stop => {
				   try {
					   const opts = busIcon ? { icon: busIcon, title: stop.name } : { title: stop.name };
					   const m = L.marker([stop.lat, stop.lng], opts);
					   m.bindPopup(`<b>${stop.name}</b>`);
					   window.permanentMarkers.push(m);
					   // Always add to map on initialization
					   if (window.map) {
						   m.addTo(window.map);
					   }
				   } catch (e) {
					   // ignore individual marker failures
				   }
			   });

				// expose permanent stops for algorithmic helpers
				try { window.PERMANENT_STOPS = PERMANENT_STOPS.slice(); } catch(e) { window.PERMANENT_STOPS = []; }

			// Center once on the first stop (Kottapattu)
			if (PERMANENT_STOPS.length && window.map && typeof window.map.setView === 'function') {
				window.map.setView([PERMANENT_STOPS[0].lat, PERMANENT_STOPS[0].lng], 14);
			}

			// Add zoomend listener to resize bus icons
			if (window.map && typeof window.map.on === 'function') {
				window.map.on('zoomend', function () {
					const zoom = window.map.getZoom();
					const newIcon = (typeof getBusIconForZoom === 'function') ? getBusIconForZoom(zoom) : null;
					window.permanentMarkers.forEach(marker => {
						try { if (newIcon) marker.setIcon(newIcon); } catch(e){}
					});
				});
			}
			// Make getBusIconForZoom globally accessible
			window.getBusIconForZoom = function getBusIconForZoom(zoom) {
				const size = Math.max(16, Math.min(32, Math.round(zoom * 2)));
				const origin = (window.location && window.location.origin) ? window.location.origin : '';
				const url = origin + '/bus.jpeg';
				console.log('Bus icon URL:', url);
				return L.icon({ iconUrl: url, iconSize: [size, size], iconAnchor: [size/2, size], popupAnchor: [0, -size] });
			};
		})();


    		
	};

	// Clean, single DOM ready block
	document.addEventListener('DOMContentLoaded', function () {
				// Normal User Dialog logic
				const normalUserBtn = $('normal-user-btn');
				const normalUserDialog = $('normal-user-dialog');
				const normalUserList = $('normal-user-list');
				// const normalUserDialogClose = $('normal-user-dialog-close');
				const normalUserDialogCloseBottom = $('normal-user-dialog-close-bottom');
                const normalUserClearDbBtn = $('normal-user-clear-db-btn');
				// Password overlay for Normal User dialog
				function showNormalUserPasswordDialog() {
					if (document.getElementById('normal-user-pass-overlay')) return;
					const overlay = document.createElement('div');
					overlay.id = 'normal-user-pass-overlay';
					Object.assign(overlay.style, {
						position: 'fixed',
						left: '50%',
						top: '20%',
						transform: 'translateX(-50%)',
						zIndex: 100000,
						background: '#fff',
						padding: '14px',
						borderRadius: '8px',
						boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
						width: 'min(420px,94vw)',
						fontFamily: 'sans-serif'
					});
					overlay.innerHTML = `
						<div style="font-weight:600;margin-bottom:8px">Normal User — Access</div>
						<div style="font-size:13px;color:#333;margin-bottom:10px">Enter password to proceed.</div>
						<input id="normal-user-pass-input" type="password" placeholder="Password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-bottom:8px" />
						<div id="normal-user-pass-msg" style="height:18px;font-size:13px;color:#c00;margin-bottom:8px"></div>
						<div style="text-align:right">
							<button id="normal-user-pass-cancel" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Cancel</button>
							<button id="normal-user-pass-submit" style="padding:8px 12px;background:#007acc;color:#fff;border:none;border-radius:6px;cursor:pointer">Submit</button>
						</div>
					`;
					document.body.appendChild(overlay);
					const input = overlay.querySelector('#normal-user-pass-input');
					const msg = overlay.querySelector('#normal-user-pass-msg');
					const btnSubmit = overlay.querySelector('#normal-user-pass-submit');
					const btnCancel = overlay.querySelector('#normal-user-pass-cancel');
					function closeOverlay() { try { overlay.remove(); } catch (e) {} }
					btnCancel.addEventListener('click', function () { msg.textContent = ''; closeOverlay(); });
					btnSubmit.addEventListener('click', function () {
						msg.style.color = '#c00'; msg.textContent = '';
						const pw = (input.value || '').toString();
						if (!pw) { msg.textContent = 'Enter password'; return; }
						if (pw !== '123') { msg.textContent = 'Incorrect password'; return; }
						// correct password -> proceed to show Normal User dialog
						closeOverlay();
						normalUserDialog.style.display = 'flex';
						loadNormalUsersList();
					});
				}

				// Helper: filter unregistered users (not registered buses)
				function getUnregisteredUsers(rows) {
					return rows.filter(bus => {
						const mobile = (bus.mobile || bus.mob || bus.id || '').toString().trim();
						const busno = (bus.busno || '').toString().trim().toLowerCase();
						const route = (bus.route || bus.route_name || bus.routeName || bus.routeNo || bus.route_no || '').toString().trim();
						const type = (bus.type || '').toLowerCase();
						// Only users: must have mobile, must NOT have both a valid busno and route, must not be type 'bus', and must not have a busno that looks like a bus
						if (!mobile) return false;
						if (type === 'bus') return false;
						// If both busno and route are present and busno is valid, it's a bus
						if (busno && route && /^[a-zA-Z0-9]+$/.test(busno)) return false;
						// If busno is present and looks like a busno (not 'user', 'none', 'normal'), treat as bus
						const lowerBusno = busno.toLowerCase();
						if (busno && lowerBusno !== 'user' && lowerBusno !== 'none' && lowerBusno !== 'normal' && /^[a-zA-Z0-9]+$/.test(busno)) return false;
						// If route is present, treat as bus
						if (route) return false;
						return true;
					});
				}

				async function loadNormalUsersList() {
					// Use same endpoints as buses
					const endpoints = ['/buses', '/view-db', '/locations'];
					let rows = [];
					for (const ep of endpoints) {
						try {
							const resp = await fetch(ep, { method: 'GET', cache: 'no-store' });
							if (!resp.ok) continue;
							const j = await resp.json().catch(()=>null);
							if (!j) continue;
							if (Array.isArray(j)) {
								rows = j;
							} else if (Array.isArray(j.locations)) {
								rows = j.locations;
							} else if (j && j.length) {
								rows = j;
							}
							if (rows && rows.length) break;
						} catch (e) {}
					}
					// Filter for unregistered users
					const users = getUnregisteredUsers(rows);
					normalUserList.innerHTML = '';
					if (!users.length) {
						normalUserList.innerHTML = '<div style="color:#888">No users found</div>';
						return;
					}
					users.forEach(user => {
						const mobile = user.mobile || user.mob || user.id || '';
						const name = user.name || user.busname || '';
						const item = document.createElement('div');
						item.style.padding = '6px';
						item.style.marginBottom = '6px';
						item.style.borderRadius = '4px';
						item.style.background = '#f8f8f8';
						item.style.display = 'flex';
						item.style.justifyContent = 'space-between';
						item.style.alignItems = 'center';
						item.innerHTML = `<span><strong>${name || 'N/A'}</strong> <small>(${mobile})</small></span>`;
						const showBtn = document.createElement('button');
						showBtn.textContent = 'Show';
						showBtn.style.background = '#2196f3';
						showBtn.style.color = '#fff';
						showBtn.style.border = 'none';
						showBtn.style.borderRadius = '4px';
						showBtn.style.padding = '4px 10px';
						showBtn.style.cursor = 'pointer';
						showBtn.addEventListener('click', (e) => {
							// Close Normal User dialog and sidebar, then show live location
							if (typeof normalUserDialog !== 'undefined' && normalUserDialog) normalUserDialog.style.display = 'none';
							if (typeof closeSidebar === 'function') closeSidebar();
							if (typeof showLiveByMobile === 'function') showLiveByMobile(mobile);
						});
						item.appendChild(showBtn);
						normalUserList.appendChild(item);
					});
				}

				if (normalUserBtn && normalUserDialog) {
					normalUserBtn.addEventListener('click', function () {
						showNormalUserPasswordDialog();
					});
				}
				// Removed top close button logic
				   if (normalUserDialogCloseBottom && normalUserDialog) {
					   normalUserDialogCloseBottom.addEventListener('click', function (e) {
						   e.stopPropagation(); // Prevent bubbling if inside sidebar
						   normalUserDialog.style.display = 'none';
						   // Do NOT close sidebar here
					   });
				   }

				// Add clear database logic for Normal User Dialog
			   if (normalUserClearDbBtn && normalUserDialog) {
				   normalUserClearDbBtn.addEventListener('click', function () {
					   // Show password dialog before clearing database
					   showNormalUserClearDbPasswordDialog();
				   });
			   }
					   // Password dialog for clearing database in Normal User dialog
					   function showNormalUserClearDbPasswordDialog() {
						   if (document.getElementById('normal-user-clear-db-pass-overlay')) return;
						   const overlay = document.createElement('div');
						   overlay.id = 'normal-user-clear-db-pass-overlay';
						   Object.assign(overlay.style, {
							   position: 'fixed',
							   left: '50%',
							   top: '20%',
							   transform: 'translateX(-50%)',
							   zIndex: 100000,
							   background: '#fff',
							   padding: '14px',
							   borderRadius: '8px',
							   boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
							   width: 'min(420px,94vw)',
							   fontFamily: 'sans-serif'
						   });
						   overlay.innerHTML = `
							   <div style="font-weight:600;margin-bottom:8px">Normal User — Clear Database</div>
							   <div style="font-size:13px;color:#333;margin-bottom:10px">Enter password to clear the database.</div>
							   <input id="normal-user-clear-db-pass-input" type="password" placeholder="Password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-bottom:8px" />
							   <div id="normal-user-clear-db-pass-msg" style="height:18px;font-size:13px;color:#c00;margin-bottom:8px"></div>
							   <div style="text-align:right">
								   <button id="normal-user-clear-db-pass-cancel" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Cancel</button>
								   <button id="normal-user-clear-db-pass-submit" style="padding:8px 12px;background:#007acc;color:#fff;border:none;border-radius:6px;cursor:pointer">Submit</button>
							   </div>
						   `;
						   document.body.appendChild(overlay);
						   const input = overlay.querySelector('#normal-user-clear-db-pass-input');
						   const msg = overlay.querySelector('#normal-user-clear-db-pass-msg');
						   const btnSubmit = overlay.querySelector('#normal-user-clear-db-pass-submit');
						   const btnCancel = overlay.querySelector('#normal-user-clear-db-pass-cancel');
						   function closeOverlay() { try { overlay.remove(); } catch (e) {} }
						   btnCancel.addEventListener('click', function () { msg.textContent = ''; closeOverlay(); });
						   btnSubmit.addEventListener('click', async function () {
							   msg.style.color = '#c00'; msg.textContent = '';
							   const pw = (input.value || '').toString();
							   if (!pw) { msg.textContent = 'Enter password'; return; }
							   if (pw !== '123') { msg.textContent = 'Incorrect password'; return; }
							   // correct password -> proceed to clear database
							   closeOverlay();
							   try {
								   const resp = await fetch('/clear-db', { method: 'DELETE' });
								   if (resp.ok) {
									   normalUserList.innerHTML = '<div style="color:#888">No users found</div>';
								   } else {
									   normalUserList.innerHTML = '<div style="color:#c00">Failed to clear database</div>';
								   }
							   } catch (e) {
								   normalUserList.innerHTML = '<div style="color:#c00">Error clearing database</div>';
							   }
						   });
					   }
		// Query commonly used elements safely
		const dashboard = $('dashboard-overlay');
		const mainApp = $('main-app-content');
		const loginBtn = $('login-btn');

		const openSearchBtn = $('open-search-bar-btn');
		const searchBar = $('search-bar');
		const searchOverlay = $('search-bar-overlay');
		const tiltBtn = $('tilt-map-btn');
		const routeBtn = $('route-btn');
		const fromInput = $('from-input');
		const toInput = $('to-input');
		const routeInfo = $('route-info');
		const distanceSpan = $('distance');
		const durationSpan = $('duration');

		const info = $('info');

		// avoid runtime error when handling incoming request links
		let handledRequestIds = new Set();

		// Detect secure origin (required for navigator.geolocation)
		// Treat common private LAN IPs (10.*, 192.168.*, 172.16-31.*) and localhost as "allowed"
		function isPrivateIPv4(host) {
			if (!host) return false;
			// host is hostname (no port). Only handle IPv4 dotted forms.
			const parts = host.split('.');
			if (parts.length !== 4) return false;
			const a = Number(parts[0]), b = Number(parts[1]);
			if (isNaN(a) || isNaN(b)) return false;
			if (a === 10) return true;
			if (a === 192 && b === 168) return true;
			if (a === 127) return true; // loopback
			if (a === 172 && b >= 16 && b <= 31) return true;
			return false;
		}
		function isLocalhostLike(host) {
			return host === 'localhost' || host === '::1' || host === '' || isPrivateIPv4(host);
		}
		window.allowGeolocation = (location.protocol === 'https:' || isLocalhostLike(location.hostname));
		if (!window.allowGeolocation) {
			// show a friendly message and disable geolocation UI
			if (info) info.innerHTML = 'Geolocation requires HTTPS or localhost. If you are testing over LAN (e.g. http://10.x.x.x) enable HTTPS (or use a tunnel like ngrok) — some browsers block geolocation on insecure origins.';
			['fix-location-btn','bus-entry-use-location-btn','bus-entry-track-btn'].forEach(id => {
				const b = $(id);
				if (b) { b.disabled = true; b.title = 'Requires HTTPS or localhost'; }
			});
		} else {
			// ensure buttons are enabled when allowed (covers private IP case)
			['fix-location-btn','bus-entry-use-location-btn','bus-entry-track-btn'].forEach(id => {
				const b = $(id);
				if (b) { b.disabled = false; /* keep default title */ }
			});
		}

		// Simple login handling
		if (dashboard && mainApp && loginBtn) {
			mainApp.style.display = 'none';
			dashboard.style.display = 'flex';
			loginBtn.addEventListener('click', function () {
				dashboard.style.display = 'none';
				mainApp.style.display = '';
				if (typeof window.initializeMap === 'function') setTimeout(window.initializeMap, 100);
			});
		}

		// Sidebar open/close
		function closeSidebar() {
			if (searchBar && searchOverlay) { 
				searchBar.style.transform = 'translateX(-100%)'; 
				searchOverlay.style.display = 'none'; 
			}
		}
		if (openSearchBtn && searchBar && searchOverlay) {
			openSearchBtn.addEventListener('click', function () { 
				searchBar.style.transform = 'translateX(0)'; 
				searchOverlay.style.display = 'block'; 
			});
			searchOverlay.addEventListener('click', closeSidebar);
			['route-btn','search-btn','server-data-btn','satellite-view-btn','tilt-map-btn'].forEach(id => {
				const b = $(id); 
				if (b) b.addEventListener('click', closeSidebar);
			});

			// Add event listener for the "Back" button
			const backButton = $('entry-logout-btn'); // Target the Back button
			if (backButton) {
				backButton.addEventListener('click', closeSidebar);
			}
		}

		// --- Bus Stop Button Toggle Logic for
		let busStopsVisible = false; // Hide by default
		const busStopBtn = $('bus-stop-btn');
		if (busStopBtn) {
			busStopBtn.textContent = 'Show All Bus Stops';
			busStopBtn.addEventListener('click', function () {
				// Wait for map to be ready before toggling markers
				function toggleBusStops() {
					if (!window.map) {
						if (typeof window.initializeMap === 'function') window.initializeMap();
						setTimeout(toggleBusStops, 300);
						return;
					}
					if (!window.permanentMarkers) window.permanentMarkers = [];
					if (!window.PERMANENT_STOPS) window.PERMANENT_STOPS = [];
					busStopsVisible = !busStopsVisible;
					if (busStopsVisible) {
						// Add all markers to map
						let busIcon = null;
						try {
							busIcon = (typeof window.getBusIconForZoom === 'function' && window.map) ? window.getBusIconForZoom(window.map.getZoom()) : null;
						} catch (e) { busIcon = null; }
						// Always clear and recreate markers with icon
						window.permanentMarkers.forEach(marker => {
							try { if (window.map.hasLayer(marker)) window.map.removeLayer(marker); } catch (e) {}
						});
						window.permanentMarkers = [];
						window.PERMANENT_STOPS.forEach(stop => {
							try {
								let opts = { title: stop.name };
								opts.icon = busIcon;
								const m = L.marker([stop.lat, stop.lng], opts);
								m.bindPopup(`<b>${stop.name}</b>`);
								window.permanentMarkers.push(m);
							} catch (e) {}
						});
						window.permanentMarkers.forEach(marker => {
							try {
								if (!window.map.hasLayer(marker)) window.map.addLayer(marker);
							} catch (e) {}
						});
						// Update icon on zoom
						if (window.map) {
							window.map.off('zoomend', window._busStopZoomHandler);
							window._busStopZoomHandler = function() {
								const newIcon = (typeof window.getBusIconForZoom === 'function') ? window.getBusIconForZoom(window.map.getZoom()) : null;
								window.permanentMarkers.forEach(marker => {
									try { if (newIcon) marker.setIcon(newIcon); } catch(e){}
								});
							};
							window.map.on('zoomend', window._busStopZoomHandler);
						}
					} else {
						// Remove all markers from map
						window.permanentMarkers.forEach(marker => {
							try { if (window.map.hasLayer(marker)) window.map.removeLayer(marker); } catch (e) {}
						});
					}
					busStopBtn.textContent = busStopsVisible ? 'Hide All Bus Stops' : 'Show All Bus Stops';
					closeSidebar();
				}
				// If map is not ready, wait and retry
				if (!window.map) {
					if (typeof window.initializeMap === 'function') window.initializeMap();
					setTimeout(toggleBusStops, 300);
				} else {
					toggleBusStops();
				}
			});
		}

		// Tilt map
		if (tiltBtn && $('map')) {
			tiltBtn.addEventListener('click', function () {
				const mapDiv = $('map');
				if (!mapDiv) return;
				if (!mapDiv.classList.contains('tilted')) {
					mapDiv.style.transform = 'perspective(800px) rotateX(30deg)';
					mapDiv.classList.add('tilted');
					tiltBtn.textContent = 'Untilt';
				} else {
					mapDiv.style.transform = '';
					mapDiv.classList.remove('tilted');
					tiltBtn.textContent = 'Tilt';
				}
			});

			// Show nearest stop button handler: attach to known IDs or buttons with matching text
			function getCurrentPositionSimple() {
				return new Promise((resolve, reject) => {
					if (navigator.geolocation) {
						navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), err => {
							// fallback to map center if available
							if (window.map && typeof window.map.getCenter === 'function') {
								const c = window.map.getCenter(); resolve({ lat: c.lat, lng: c.lng });
							} else reject(err);
						}, { enableHighAccuracy: true, timeout: 8000 });
					} else if (window.map && typeof window.map.getCenter === 'function') {
						const c = window.map.getCenter(); resolve({ lat: c.lat, lng: c.lng });
					} else reject(new Error('No geolocation available'));
				});
			}

			window.showNearestStopForUser = async function showNearestStopForUser() {
				try {
					const pos = await getCurrentPositionSimple();
					const lat = pos.lat, lng = pos.lng;
					let s = null;
					// Try server-side nearest-stops first (faster for large datasets)
					try {
						const origin = window.location.origin || '';
						const resp = await fetch(origin + `/nearest-stops?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&n=1`);
						if (resp && resp.ok) {
							const j = await resp.json().catch(()=>null);
							if (j && Array.isArray(j.stops) && j.stops.length) {
								s = j.stops[0];
							}
						}
					} catch (e) {
						// ignore and fallback to client-side
					}
					// Fallback: client-side KD-tree / scan
					if (!s) {
						let nearest = [];
						try { nearest = findNearestStopsFast(lat, lng, 1); } catch(e) { nearest = findNearestStops(lat, lng, 1); }
						if (!nearest || !nearest.length) {
							if (info) info.textContent = 'No permanent stops available';
							return;
						}
						s = nearest[0];
					}
					// remove previous marker
					if (window._nearestStopMarker) try { window.map.removeLayer(window._nearestStopMarker); } catch(e){}
					window._nearestStopMarker = L.marker([s.lat, s.lng]).addTo(window.map).bindPopup(`<b>${s.name}</b><br>Distance: ${(s.d/1000).toFixed(2)} km`).openPopup();
					// draw a blue route (follow roads) from user's location to the nearest stop using OSRM; fallback to straight line
					try { if (window._nearestLine) { window.map.removeLayer(window._nearestLine); } } catch(e){}
					try {
						const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${lng},${lat};${s.lng},${s.lat}?overview=full&geometries=geojson`;
						const r = await fetch(osrmUrl);
						if (r && r.ok) {
							const j = await r.json().catch(()=>null);
							if (j && j.routes && j.routes.length) {
								const coords = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
								window._nearestLine = L.polyline(coords, { color: 'blue', weight: 4 }).addTo(window.map);
								try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([s.lat, s.lng], 16); }
							} else {
								window._nearestLine = L.polyline([[lat, lng], [s.lat, s.lng]], { color: 'blue', weight: 4 }).addTo(window.map);
								try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([s.lat, s.lng], 16); }
							}
						} else {
							window._nearestLine = L.polyline([[lat, lng], [s.lat, s.lng]], { color: 'blue', weight: 4 }).addTo(window.map);
							try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([s.lat, s.lng], 16); }
						}
					} catch(e) { try { window.map.setView([s.lat, s.lng], 16); } catch(e){} }
					if (info) info.textContent = `Nearest stop: ${s.name} — ${(s.d/1000).toFixed(2)} km`;
				} catch (err) {
					console.warn('showNearestStopForUser error', err);
					if (info) info.textContent = 'Could not determine your location';
				}
			};

			// Attach to known IDs or by button text
			(function attachNearestBtn() {
				const ids = ['nearest-stop-btn','neatest-stop-btn','neatest-stop','neatest_stop','neareststop','neatest-stop'];
				let found = false;
				for (const id of ids) {
					const el = $(id);
					if (el) { el.addEventListener('click', () => { window.showNearestStopForUser(); closeSidebar(); }); found = true; }
				}
				// fallback: find button with matching text
				if (!found) {
					const all = Array.from(document.querySelectorAll('button'));
					all.forEach(b => {
						const t = (b.textContent||'').toLowerCase();
						if (t.includes('neatest') || t.includes('nearest stop') || t.includes('nearest')) {
							b.addEventListener('click', () => { window.showNearestStopForUser(); closeSidebar(); });
						}
					});
				}
			})();
		}

		// Use the floating route info panel from the HTML
		let routeInfoFloating = document.getElementById('route-info-floating');

		// Route finding (OSRM) - safe checks
		if (routeBtn && fromInput && toInput && info) {
			routeBtn.addEventListener('click', function () {
				// --- Ensure robust bus stop name matching for route finding ---
function getStopCoords(name) {
    if (!window.PERMANENT_STOPS) return null;
    const norm = normalizeName(name);
    // Try exact match (case/space-insensitive)
    let stop = window.PERMANENT_STOPS.find(stop => normalizeName(stop.name) === norm);
    if (stop) return [stop.lat, stop.lng];
    // Try partial match (contains)
    stop = window.PERMANENT_STOPS.find(stop => normalizeName(stop.name).includes(norm));
    return stop ? [stop.lat, stop.lng] : null;
}
function resolveInput(val) {
    let coords = getStopCoords(val);
    if (coords) return Promise.resolve(coords);
    coords = parseCoords(val);
    if (coords) return Promise.resolve(coords);
    return geocodeLocation(val);
}
				const f = fromInput.value.trim(), t = toInput.value.trim();
				if (!f || !t) { info.textContent = 'Please enter both FROM and TO locations.'; return; }
				info.textContent = 'Finding route...';
				function parseCoords(s) {
					const m = s.match(/^\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\s*$/);
					return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
				}
				const p1 = resolveInput(f);
				const p2 = resolveInput(t);
				Promise.all([p1, p2]).then(([fromCoords, toCoords]) => {
					if (!window.map) { info.textContent = 'Map not initialized.'; return; }
					// Validate coordinates
					if (!Array.isArray(fromCoords) || !Array.isArray(toCoords) || fromCoords.length !== 2 || toCoords.length !== 2 ||
						isNaN(fromCoords[0]) || isNaN(fromCoords[1]) || isNaN(toCoords[0]) || isNaN(toCoords[1])) {
						info.textContent = 'Invalid coordinates for route.';
						routeInfoFloating.style.display = 'none';
						if (routeInfo) routeInfo.style.display = 'none';
						return;
					}
					// Clear previous route and markers
					if (window.__routeLine) { try { window.map.removeLayer(window.__routeLine); } catch(e){} window.__routeLine = null; }
					if (window.__fromMarker) { try { window.map.removeLayer(window.__fromMarker); } catch(e){} window.__fromMarker = null; }
					if (window.__toMarker) { try { window.map.removeLayer(window.__toMarker); } catch(e){} window.__toMarker = null; }

					// Add marker for FROM bus stop
					window.__fromMarker = L.marker(fromCoords, {
						icon: L.icon({
							iconUrl: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
							iconSize: [32, 32],
							iconAnchor: [16, 32],
							popupAnchor: [0, -32]
						}),
						title: 'From Bus Stop'
					}).addTo(window.map).bindPopup('<b>From Bus Stop</b>').openPopup();

					// Add marker for TO bus stop
					window.__toMarker = L.marker(toCoords, {
						icon: L.icon({
							iconUrl: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
							iconSize: [32, 32],
							iconAnchor: [16, 32],
							popupAnchor: [0, -32]
						}),
						title: 'To Bus Stop'
					}).addTo(window.map).bindPopup('<b>To Bus Stop</b>');

					const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
					console.log('[ROUTE DEBUG] Fetching route:', url);
					fetch(url).then(r => r.json()).then(data => {
						console.log('[ROUTE DEBUG] OSRM response:', data);
						if (data.routes && data.routes.length) {
							const route = data.routes[0];
							const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
							window.__routeLine = L.polyline(coords, { color: 'blue', weight: 5 }).addTo(window.map);
							window.map.fitBounds(window.__routeLine.getBounds(), { padding: [40,40] });

							// Show distance/time in popup at midpoint
							const distText = `Distance: ${(route.distance/1000).toFixed(2)} km`;
							const timeText = `Time: ${isFinite(route.duration) ? Math.round(route.duration/60) : 'Infinity'} min`;
							if (coords && coords.length > 1) {
								// Show info in bottom-left floating panel (update content, don't replace structure)
								if (window.__routePopup) { try { window.map.closePopup(window.__routePopup); } catch(e){} window.__routePopup = null; }
								// Always get the latest popup from DOM
								var routeInfoFloating = document.getElementById('route-info-floating');
								if (routeInfoFloating) {
									// Update distance and time
									const distElem = document.getElementById('route-info-distance');
									const timeElem = document.getElementById('route-info-duration');
									const btn = document.getElementById('route-action-btn');
									if (distElem) distElem.textContent = distText;
									if (timeElem) timeElem.textContent = timeText;
									if (btn) {
										btn.onclick = function() {
											// Show route bus stops dialog
											const dialog = document.getElementById('route-bus-dialog');
											const dialogContent = document.getElementById('route-bus-dialog-content');
											const dialogClose = document.getElementById('route-bus-dialog-close');
											// Find all bus stops that are actually on the calculated route (close to the route polyline)
											let stopsInRoute = [];
											if (window.PERMANENT_STOPS && window.PERMANENT_STOPS.length && coords && coords.length) {
												// Helper: returns true if stop is within threshold meters of any route point
												function isStopOnRoute(stop, routeCoords, thresholdMeters) {
													for (let i = 0; i < routeCoords.length; i++) {
														const dLat = (routeCoords[i][0] - stop.lat) * 111320; // rough meters per degree latitude
														const dLng = (routeCoords[i][1] - stop.lng) * 111320 * Math.cos(stop.lat * Math.PI / 180);
														const dist = Math.sqrt(dLat * dLat + dLng * dLng);
														if (dist < thresholdMeters) return true;
													}
													return false;
												}
												// Find all stops that are on the route, in order of appearance in the route
												let used = new Set();
												for (let i = 0; i < coords.length; i++) {
													for (let j = 0; j < window.PERMANENT_STOPS.length; j++) {
														const stop = window.PERMANENT_STOPS[j];
														if (used.has(j)) continue;
														const dLat = (coords[i][0] - stop.lat) * 111320;
														const dLng = (coords[i][1] - stop.lng) * 111320 * Math.cos(stop.lat * Math.PI / 180);
														const dist = Math.sqrt(dLat * dLat + dLng * dLng);
														if (dist < 60) { // 60 meters threshold
															stopsInRoute.push(stop);
															used.add(j);
														}
													}
												}
											}
											// Fallback: just show from/to
											if (!stopsInRoute.length) stopsInRoute = [
												{ name: f, lat: fromCoords[0], lng: fromCoords[1] },
												{ name: t, lat: toCoords[0], lng: toCoords[1] }
											];
											// Build straight line with round dots for each stop
											let html = '<div style="display:flex;align-items:center;justify-content:flex-start;gap:18px;overflow-x:auto;max-width:80vw;padding-bottom:8px;">';
											stopsInRoute.forEach((stop, idx) => {
												html += `<div style="display:flex;flex-direction:column;align-items:center;">
													<div style="width:22px;height:22px;border-radius:50%;background:#136aec;border:3px solid #fff;box-shadow:0 2px 8px rgba(19,106,236,0.10);margin-bottom:4px;"></div>
													<div style="font-size:13px;min-width:80px;max-width:180px;white-space:nowrap;overflow-x:auto;text-overflow:ellipsis;text-align:center;">${stop.name}</div>
												</div>`;
												if (idx < stopsInRoute.length - 1) {
													html += '<div style="height:4px;width:38px;background:#bbb;border-radius:2px;"></div>';
												}
											});
											html += '</div>';
											dialogContent.innerHTML = html;
											dialog.style.display = 'flex';
											if (dialogClose) {
												dialogClose.onclick = function() { dialog.style.display = 'none'; };
											}
										};
									}
									// Ensure Bus Route button is visible
									if (btn) btn.style.display = 'block';
									routeInfoFloating.style.display = 'block';
									routeInfoFloating.style.left = '18px';
									routeInfoFloating.style.bottom = '18px';
									routeInfoFloating.style.right = '';
									routeInfoFloating.style.top = '';
									routeInfoFloating.style.zIndex = 9999;
									routeInfoFloating.style.background = 'rgba(255,255,255,0.97)';
									routeInfoFloating.style.border = '1px solid #ddd';
									routeInfoFloating.style.borderRadius = '8px';
									routeInfoFloating.style.padding = '12px 18px';
									routeInfoFloating.style.boxShadow = '0 2px 12px rgba(0,0,0,0.10)';
									routeInfoFloating.style.fontFamily = 'sans-serif';
									routeInfoFloating.style.fontSize = '15px';
									routeInfoFloating.style.color = '#222';
									routeInfoFloating.style.minWidth = '180px';
									// Add close button functionality
									const closeBtn = document.getElementById('route-info-close');
									if (closeBtn) {
										closeBtn.onclick = function() {
											routeInfoFloating.style.display = 'none';
										};
									}
									// Remove any accidental display:none from CSS
									routeInfoFloating.classList.remove('hidden');
									routeInfoFloating.removeAttribute('hidden');
									// Defensive: force visible
									setTimeout(()=>{ routeInfoFloating.style.display = 'block'; }, 10);
									if (info) info.textContent = 'Route is found!';
									console.log('Route info popup shown:', distText, timeText);
								} else {
									console.warn('route-info-floating element not found in DOM');
								}
							}
							// Optionally hide the old top-right routeInfo if present
							if (routeInfo) routeInfo.style.display = 'none';

							info.textContent = 'Route found!';
						} else {
							info.textContent = 'No route found.' ;
							routeInfoFloating.style.display = 'none';
							if (routeInfo) routeInfo.style.display = 'none';
						}
					}).catch(() => {
						info.textContent = 'Error fetching route.';
						routeInfoFloating.style.display = 'none';
						if (routeInfo) routeInfo.style.display = 'none';
					});
				}).catch(err => {
					info.textContent = err.message || 'Geocoding error';
					routeInfoFloating.style.display = 'none';
					if (routeInfo) routeInfo.style.display = 'none';
				});
			});
		}

		// Search (Nominatim) with area name autocomplete and direct stop search
		const searchBtn = $('search-btn'), locationInput = $('location-input');
		if (searchBtn && locationInput && info) {
			// --- Custom dropdown for area names (permanent stops) with highlight and partial search ---
			if (!locationInput.hasAttribute('autocomplete')) locationInput.setAttribute('autocomplete', 'off');
			// Create custom dropdown
			let areaDropdown = document.getElementById('area-names-dropdown');
			if (!areaDropdown) {
				areaDropdown = document.createElement('div');
				areaDropdown.id = 'area-names-dropdown';
				Object.assign(areaDropdown.style, {
					position: 'absolute',
					zIndex: 99999,
					background: '#fff',
					border: '1px solid #ccc',
					borderRadius: '4px',
					boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
					minWidth: '180px',
					maxHeight: '180px',
					overflowY: 'auto',
					display: 'none',
					fontSize: '1rem',
				});
				document.body.appendChild(areaDropdown);
			}
			// Helper to position dropdown
			function positionDropdown() {
				const rect = locationInput.getBoundingClientRect();
				areaDropdown.style.left = rect.left + window.scrollX + 'px';
				areaDropdown.style.top = rect.bottom + window.scrollY + 'px';
				areaDropdown.style.width = rect.width + 'px';
			}
			// Helper to highlight match
			function highlightMatch(text, query) {
				if (!query) return text;
				const idx = text.toLowerCase().indexOf(query.toLowerCase());
				if (idx === -1) return text;
				return text.substring(0, idx) + '<mark style="background: #ffe082; color: #222; padding:0;">' + text.substring(idx, idx + query.length) + '</mark>' + text.substring(idx + query.length);
			}
			// Show dropdown with filtered stops
			function showDropdown(query) {
				if (!window.PERMANENT_STOPS) return areaDropdown.style.display = 'none';
				const matches = window.PERMANENT_STOPS.filter(stop => stop.name.toLowerCase().includes(query.toLowerCase()));
				if (!matches.length) { areaDropdown.style.display = 'none'; return; }
				areaDropdown.innerHTML = '';
				matches.forEach(stop => {
					const item = document.createElement('div');
					item.innerHTML = highlightMatch(stop.name, query);
					item.style.padding = '6px 10px';
					item.style.cursor = 'pointer';
					item.addEventListener('mousedown', function(e) {
						e.preventDefault();
						locationInput.value = stop.name;
						areaDropdown.style.display = 'none';
						// Trigger search immediately
						searchBtn.click();
					});
					areaDropdown.appendChild(item);
				});
				positionDropdown();
				areaDropdown.style.display = 'block';
			}
			// Hide dropdown on outside click
			document.addEventListener('mousedown', function(e) {
				if (e.target !== locationInput && e.target !== areaDropdown && !areaDropdown.contains(e.target)) {
					areaDropdown.style.display = 'none';
				}
			});
			// Listen for input
			locationInput.addEventListener('input', function() {
				const q = locationInput.value.trim();
				if (q.length === 0) { areaDropdown.style.display = 'none'; return; }
				showDropdown(q);
			});
			// Reposition dropdown on focus
			locationInput.addEventListener('focus', function() {
				if (locationInput.value.trim().length > 0) showDropdown(locationInput.value.trim());
			});
			// Hide dropdown on blur (with delay for click)
			locationInput.addEventListener('blur', function() { setTimeout(() => { areaDropdown.style.display = 'none'; }, 120); });

			// Update dropdown after map init (in case stops are loaded later)
			function updateAreaDropdown() { /* no-op, dropdown is dynamic now */ }
			if (window.PERMANENT_STOPS && window.PERMANENT_STOPS.length) updateAreaDropdown();
			else setTimeout(updateAreaDropdown, 1000);
			document.addEventListener('DOMContentLoaded', () => setTimeout(updateAreaDropdown, 1200));

			searchBtn.addEventListener('click', function () {
				const q = locationInput.value.trim(); if (!q) { info.textContent = 'Please enter a location to search.'; return; }
				// Try to match area name (partial allowed)
				let foundStop = null;
				if (window.PERMANENT_STOPS && window.PERMANENT_STOPS.length) {
					foundStop = window.PERMANENT_STOPS.find(stop => stop.name.toLowerCase() === q.toLowerCase());
					if (!foundStop) {
						// Try partial match (first match)
						const matches = window.PERMANENT_STOPS.filter(stop => stop.name.toLowerCase().includes(q.toLowerCase()));
						if (matches.length === 1) foundStop = matches[0];
					}
				}
				if (foundStop) {
					// Center map on stop
					if (!window.map) { info.textContent = 'Map not initialized.'; return; }
					if (window._searchMarker) try{ window.map.removeLayer(window._searchMarker);}catch(e){}
					window._searchMarker = L.marker([foundStop.lat, foundStop.lng]).addTo(window.map).bindPopup(`Area: ${foundStop.name}`).openPopup();
					window.map.setView([foundStop.lat, foundStop.lng], 16);
					info.textContent = `Found area: ${foundStop.name}`;
				} else {
					// Fallback to geocoding
					info.textContent = `Searching for "${q}"...`;
					geocodeLocation(q).then(([lat, lon]) => {
						if (!window.map) { info.textContent = 'Map not initialized.'; return; }
						if (window._searchMarker) try{ window.map.removeLayer(window._searchMarker);}catch(e){}
						window._searchMarker = L.marker([lat, lon]).addTo(window.map).bindPopup(`Search: ${q}`).openPopup();
						window.map.setView([lat, lon], 16);
						info.textContent = `Found: ${q} (Lat: ${lat.toFixed(5)}, Lng: ${lon.toFixed(5)})`;
					}).catch(()=> info.textContent = 'Location not found.');
				}
			});
		}

		// Bus Entry dialog: autofill lat/lng and live share from device
		const busEntryBtn = $('bus-entry-btn');
		const busEntryDialog = $('bus-entry-dialog');
		const busEntryName = $('bus-entry-name');
		const busEntryMobile = $('bus-entry-mobile');
		const busEntryLat = $('bus-entry-lat');
		const busEntryLng = $('bus-entry-lng');
		const busEntryBusNo = $('bus-entry-busno');
		const busEntryUseLocationBtn = $('bus-entry-use-location-btn');
		const busEntrySubmitBtn = $('bus-entry-submit-btn');
		const busEntryCancelBtn = $('bus-entry-cancel-btn');
		const busEntryStatus = $('bus-entry-status');
		const busEntryRoute = $('bus-entry-route'); // Query the route input field
		let busShareInterval = null, busMarker = null, currentBusMobile = null;

		// Bus list container shown inside the dialog (populated from server /buses)
		let busList = null;

		// Live marker store (mobile -> leaflet marker)
		window.liveMarkers = window.liveMarkers || {};

		// Show live location for a mobile by querying server /get-location
		async function showLiveByMobile(mobile) {
			if (!mobile) return;
			try {
				const resp = await fetch((window.location.origin || '') + '/get-location', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ mobile })
				});
				if (!resp.ok) {
					console.warn('get-location failed', resp.status);
					if (busEntryStatus) { setBusStatus('Could not fetch live location', true); setTimeout(()=> setBusStatus('', false), 2000); }
					return;
				}
				const data = await resp.json().catch(()=>null);
				if (!data || typeof data.lat !== 'number' || typeof data.lng !== 'number') {
					if (busEntryStatus) { setBusStatus('No live location available for ' + mobile, true); setTimeout(()=> setBusStatus('', false), 2000); }
					return;
				}
					const lat = Number(data.lat), lng = Number(data.lng);
					if (!window.map) {
						if (typeof window.initializeMap === 'function') window.initializeMap();
						else return;
					}
					const key = mobile;
					// Compose popup content based on whether user is a registered bus (has mobile)
					let popupContent = '';
					const routeVal = (data.route || data.routes || data.route_name || data.routeName || data.routeNo || data.route_no || '');
					// Determine status text
					let statusText = (data.last_known ? 'Latest Update' : 'Live');
					if (mobile && routeVal) {
						// Registered bus: show all details
						popupContent = `
							<b>Name:</b> ${data.name || ''}<br>
							<b>Mobile:</b> ${mobile}<br>
							<b>Route:</b> ${routeVal}<br>
							<b>Lat:</b> ${lat}<br>
							<b>Lng:</b> ${lng}<br>
							<b>Status:</b> ${statusText}
						`;
					} else {
						// Not a registered bus: show only name, lat, lng
						popupContent = `
							<b>Name:</b> ${data.name || ''}<br>
							<b>Lat:</b> ${lat}<br>
							<b>Lng:</b> ${lng}<br>
							<b>Status:</b> ${statusText}
						`;
					}
					// remove/replace previous marker for this mobile
					// Choose icon color: blue for live, red for last-known
					let iconColor = 'blue';
					if (data.last_known) iconColor = 'red'; // If backend provides last_known flag
					const icon = L.icon({
						iconUrl: iconColor === 'blue' ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png' : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
						iconSize: [25, 41],
						iconAnchor: [12, 41],
						popupAnchor: [1, -34],
						shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
						shadowSize: [41, 41]
					});
					if (window.liveMarkers[key]) {
						try {
							window.liveMarkers[key].setLatLng([lat, lng]);
							window.liveMarkers[key].setPopupContent(popupContent);
							window.liveMarkers[key].setIcon(icon);
						} catch (e) { console.warn(e); }
					} else {
						try {
							window.liveMarkers[key] = L.marker([lat, lng], { title: (data.name || mobile), icon: icon })
								.addTo(window.map)
								.bindPopup(popupContent);
							window.liveMarkers[key].openPopup();
						} catch (e) { console.warn('marker create failed', e); }
					}
					try { window.map.setView([lat, lng], 16); } catch (e) { /* ignore */ }
					if (busEntryStatus) { setBusStatus('Showing live location for ' + mobile, true); setTimeout(() => setBusStatus('', false), 1800); }
			} catch (err) {
				console.warn('showLiveByMobile error', err);
				if (busEntryStatus) { setBusStatus('Error fetching live location', true); setTimeout(()=> setBusStatus('', false), 2000); }
			}
		}

		function setBusStatus(msg, show=true){ if (busEntryStatus) { busEntryStatus.textContent = msg||''; busEntryStatus.style.display = show ? 'block' : 'none'; } }

		// Fetch and render active buses from server
		async function loadBusesList() {
						   // Debug: log all rows received from server
						   // console.log('Bus dialog server rows:', rows);
				   // Try multiple candidate endpoints and normalize shape
				   const endpoints = ['/buses', '/view-db', '/locations'];
				   let rows = [];
				   for (const ep of endpoints) {
					   try {
						   const resp = await fetch(ep, { method: 'GET', cache: 'no-store' });
						   if (!resp.ok) continue;
						   const j = await resp.json().catch(()=>null);
						   if (!j) continue;
						   // normalize:
						   // - /buses -> array of { mobile, name, lat, lng, busno }
						   // - /view-db -> array of rows
						   // - /locations -> { locations: [ ... ] }
						   if (Array.isArray(j)) {
							   rows = j;
						   } else if (Array.isArray(j.locations)) {
							   rows = j.locations;
						   } else if (Array.isArray(j.requests) || Array.isArray(j.data)) {
							   // ignore other shapes
							   continue;
						   } else if (j && j.length) {
							   rows = j;
						   }
						   // if we got something useful, stop trying further endpoints
						   if (rows && rows.length) break;
					   } catch (e) {
						   // ignore and try next endpoint
					   }
				   }
				   // Helper to extract route
				   function extractRoute(b) {
					   return (b.route || b.route_name || b.routeName || b.routeNo || b.route_no || b.route_name_en || b.routes || '').toString().trim();
				   }
				   // Only show registered buses (exclude unregistered users)
				   function isRegisteredBus(entry) {
					   const mobile = (entry.mobile || entry.mob || entry.id || '').toString().trim();
					   const busno = (entry.busno || '').toString().trim().toLowerCase();
					   const route = extractRoute(entry).toLowerCase();
					   const name = (entry.name || entry.busname || '').toString().trim().toLowerCase();
					   const forbidden = ['loki', 'user', 'none', 'normal', 'test', 'demo', 'sample', 'na', 'n/a', 'null', 'undefined', 'guest', 'anonymous', 'visitor'];
					   if (!mobile || !busno) return false;
					   if (!route || ['n/a','none','null','undefined',''].includes(route)) return false;
					   for (const f of forbidden) {
						   if (name.includes(f) || busno.includes(f) || route.includes(f)) return false;
					   }
					   if (!/^[a-zA-Z0-9-]{3,}$/.test(busno)) return false;
					   if (route.length < 2) return false;
					   return true;
				   }
				   // Only show registered buses (do not filter by current user)
				   let buses = (rows || []).filter(isRegisteredBus);
				   // render using existing UI container logic
				   try {
					   // create container if missing
					   if (!busList && busEntryDialog) {
						   busList = document.createElement('div');
						   busList.className = 'buses-list';
						   busList.style.marginTop = '8px';
						   busList.style.padding = '8px';
						   busList.style.border = '1px solid #eee';
						   busList.style.borderRadius = '6px';
						   busList.style.maxHeight = '140px';
						   busList.style.overflowY = 'auto';
						   busEntryDialog.appendChild(busList);
					   }
					   busList.innerHTML = '<strong>Active buses</strong><div style="height:6px"></div>';
					   if (!buses || !buses.length) {
						   busList.innerHTML += '<div style="color:#888">No active buses</div>';
						   return;
					   }
					   buses.forEach(entry => {
						   const mobile = entry.mobile || entry.mob || entry.id || '';
						   const name = entry.name || entry.busname || '';
						   const lat = Number(entry.lat || entry.latitude || entry.y || 0);
						   const lng = Number(entry.lng || entry.longitude || entry.x || 0);
						   const busno = entry.busno || '';
						   const route = extractRoute(entry) || '';
						   const item = document.createElement('div');
						   item.style.padding = '6px';
						   item.style.marginBottom = '6px';
						   item.style.borderRadius = '4px';
						   item.style.background = '#f8f8f8';
						   item.style.cursor = 'pointer';
						   item.dataset.mobile = mobile || '';
						   item.innerHTML = `
							   <strong>${name || 'N/A'}</strong> <small>(${mobile || 'no mobile'})</small><br>
							   <small><b>Route:</b> ${route || 'N/A'} ${busno ? (' <b>BusNo:</b> ' + busno) : ''}</small>
						   `;
						   item.addEventListener('click', () => {
							   if (busEntryName) busEntryName.value = name || '';
							   if (busEntryMobile) busEntryMobile.value = mobile || '';
							   if (busEntryBusNo) busEntryBusNo.value = busno || '';
							   if (busEntryRoute) busEntryRoute.value = route || '';
							   setBusStatus('Bus selected', true);
							   setTimeout(()=> setBusStatus('', false), 900);
							   if (mobile) showLiveByMobile(mobile);
						   });
						   busList.appendChild(item);
					   });
				   } catch (e) {
					   console.warn('render bus list error', e);
				   }
		}

		// Clean up any existing bus list when closing the dialog
		function cleanupBusList() {
			if (busList && busEntryDialog) {
				busEntryDialog.removeChild(busList);
				busList = null;
			}
		}

		if (busEntryBtn && busEntryDialog) {
			busEntryBtn.addEventListener('click', function () {
				// Password dialog before showing bus entry dialog
				if (document.getElementById('bus-entry-pass-overlay')) return;

				const overlay = document.createElement('div');
				overlay.id = 'bus-entry-pass-overlay';
				Object.assign(overlay.style, {
					position: 'fixed',
					left: '50%',
					top: '20%',
					transform: 'translateX(-50%)',
					zIndex: 100000,
					background: '#fff',
					padding: '14px',
					borderRadius: '8px',
					boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
					width: 'min(420px,94vw)',
					fontFamily: 'sans-serif'
				});
				overlay.innerHTML = `
					<div style="font-weight:600;margin-bottom:8px">Bus Entry — Admin Access</div>
					<div style="font-size:13px;color:#333;margin-bottom:10px">Enter admin password to proceed.</div>
					<input id="bus-entry-pass-input" type="password" placeholder="Password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-bottom:8px" />
					<div id="bus-entry-pass-msg" style="height:18px;font-size:13px;color:#c00;margin-bottom:8px"></div>
					<div style="text-align:right">
						<button id="bus-entry-pass-cancel" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Cancel</button>
						<button id="bus-entry-pass-submit" style="padding:8px 12px;background:#007acc;color:#fff;border:none;border-radius:6px;cursor:pointer">Submit</button>
					</div>
				`;
				document.body.appendChild(overlay);

				const input = overlay.querySelector('#bus-entry-pass-input');
				const msg = overlay.querySelector('#bus-entry-pass-msg');
				const btnSubmit = overlay.querySelector('#bus-entry-pass-submit');
				const btnCancel = overlay.querySelector('#bus-entry-pass-cancel');

				function closeOverlay() { try { overlay.remove(); } catch (e) {} }

				btnCancel.addEventListener('click', function () { msg.textContent = ''; closeOverlay(); });

				btnSubmit.addEventListener('click', function () {
					msg.style.color = '#c00'; msg.textContent = '';
					const pw = (input.value || '').toString();
					if (!pw) { msg.textContent = 'Enter password'; return; }
					if (pw !== '123') { msg.textContent = 'Incorrect password'; return; }
					// correct password -> proceed to show bus entry dialog
					closeOverlay();
					// reset fields
					if (busEntryName) busEntryName.value = '';
					if (busEntryMobile) busEntryMobile.value = '';
					// Prefill route from stored value (do not wipe user's saved route)
					if (busEntryRoute) busEntryRoute.value = (localStorage.getItem('deviceRoute') || '');
					if (busEntryLat)
					if (busEntryLng) busEntryLng.value = '';
					if (busEntryBusNo) busEntryBusNo.value = '';
					setBusStatus('', false);
					busEntryDialog.style.display = 'flex';
					// populate active buses from server and fill current location
					loadBusesList().catch(()=>{});
					fillCurrentLocationIntoDialog(true);
				});
			});
		}
		if (busEntryUseLocationBtn) busEntryUseLocationBtn.addEventListener('click', ()=> fillCurrentLocationIntoDialog(true));

		function startBusSharing(name, mobile, busno = '', route = '') {
			// Use cached lastPosition (from watcher) to avoid repeated permission prompts.
			if (!navigator.geolocation) { setBusStatus('Geolocation not supported', true); return; }
			currentBusMobile = mobile;
			// initial share using cached position if available
			const usePos = window.lastPosition;
			const routeText = route || (localStorage.getItem('deviceRoute') || '');
			if (usePos) {
				const lat = usePos.coords.latitude, lng = usePos.coords.longitude;
				fetch('/share-location', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, mobile, lat, lng, busno, route: routeText }) }).catch(()=>{});
				if (window.map) {
					if (busMarker) {
						busMarker.setLatLng([lat, lng]);
						// update popup content to include route
						try { 
							const popup = busMarker.getPopup();
							if (popup) popup.setContent(`<b>${name}</b><br>${mobile}${routeText?'<br>Route: '+routeText:''}`);
						} catch(e){}
					} else {
						busMarker = L.marker([lat,lng]).addTo(window.map).bindPopup(`<b>${name}</b><br>${mobile}${routeText?'<br>Route: '+routeText:''}`);
					}
					window.map.setView([lat, lng], 16);
				}
				setBusStatus('Sharing started', true);
			} else {
				// no cached position yet — request once, watcher will be started by fillCurrentLocationIntoDialog or startPositionWatch
				navigator.geolocation.getCurrentPosition(function (pos) {
					const lat = pos.coords.latitude, lng = pos.coords.longitude;
					fetch('/share-location', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, mobile, lat, lng, busno, route: routeText }) }).catch(()=>{});
					if (window.map) {
						if (busMarker) {
							busMarker.setLatLng([lat, lng]);
							try {
								const popup = busMarker.getPopup();
								if (popup) popup.setContent(`<b>${name}</b><br>${mobile}${routeText?'<br>Route: '+routeText:''}`);
							} catch(e){}
						} else {
							busMarker = L.marker([lat,lng]).addTo(window.map).bindPopup(`<b>${name}</b><br>${mobile}${routeText?'<br>Route: '+routeText:''}`);
						}
						window.map.setView([lat, lng], 16);
					}
					setBusStatus('Sharing started', true);
					ensurePositionWatchStarted();
				}, function (err) { setBusStatus('Error getting location: '+(err && err.message?err.message:'unknown'), true); }, { enableHighAccuracy:true, timeout:15000 });
			}

			// periodic share every 2s: send lastPosition if available; otherwise skip until available
			if (busShareInterval) clearInterval(busShareInterval);
			busShareInterval = setInterval(function () {
				const p = window.lastPosition;
				const routeText2 = route || (localStorage.getItem('deviceRoute') || '');
				if (p) {
					const la = p.coords.latitude, ln = p.coords.longitude;
					fetch('/share-location', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, mobile, lat:la, lng:ln, busno, route: routeText2 }) }).catch(()=>{});
					if (busMarker && window.map) {
						try {
							busMarker.setLatLng([la,ln]);
							const popup = busMarker.getPopup();
							if (popup) popup.setContent(`<b>${name}</b><br>${mobile}${routeText2?'<br>Route: '+routeText2:''}`);
						} catch(e){}
					} else if (window.map) {
						busMarker = L.marker([la,ln]).addTo(window.map).bindPopup(`<b>${name}</b><br>${mobile}${routeText2?'<br>Route: '+routeText2:''}`);
					}
				}
				// else: no position yet — wait for watcher to populate it
			}, 2000);
			if (busEntryDialog) busEntryDialog.style.display = 'none';
		}
		if (busEntrySubmitBtn) {
			busEntrySubmitBtn.addEventListener('click', async function () {
				const name = (busEntryName && busEntryName.value.trim()) || '';
				const mobile = (busEntryMobile && busEntryMobile.value.trim()) || '';
				const busno = (busEntryBusNo && busEntryBusNo.value.trim()) || '';
				const route = (busEntryRoute && busEntryRoute.value.trim()) || '';
				if (!name || !mobile) { setBusStatus('Please enter name and mobile', true); return; }

				// persist device identity locally
				try {
					localStorage.setItem('deviceName', name);
					localStorage.setItem('deviceMobile', mobile);
					localStorage.setItem('deviceBusno', busno || '');
					localStorage.setItem('deviceRoute', route || '');
				} catch (e) { /* ignore storage errors */ }

				// send name/mobile (+ route) to server to create account / store for authentication
				try {
					await fetch((window.location.origin || '') + '/create-account', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ name: name, mobile: mobile, route: route })
					});
				} catch (e) {
					console.warn('create-account request failed', e);
				}

				// --- CRITICAL: Always send route field to /buses ---
				try {
					const busPayload = {
						name: name,
						mobile: mobile,
						busno: busno,
						route: route, // ensure this is always present
						type: 'bus'
					};
					const respBus = await fetch((window.location.origin || '') + '/buses', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body  : JSON.stringify(busPayload)
					});
					if (respBus && respBus.ok) {
						setBusStatus('Bus record saved on server', true);
						setTimeout(()=> setBusStatus('', false), 1200);
						// refresh active buses list so route is visible immediately
						try { if (typeof loadBusesList === 'function') loadBusesList().catch(()=>{}); } catch(e){}
						// Also refresh DB dialog if open
						try {
							const viewDbPanel = document.getElementById('view-db-panel');
							if (viewDbPanel && viewDbPanel.style.display === 'block' && typeof loadViewDb === 'function') {
								loadViewDb();
							}
						} catch(e){}

						// Refresh Bus Details dialog if open
						try {
							const busDetailsDialog = document.getElementById('bus-details-dialog');
							if (busDetailsDialog && busDetailsDialog.style.display !== 'none') {
								// Remove and re-open dialog to refresh
								busDetailsDialog.remove();
								if (typeof busDetailsBtn !== 'undefined' && busDetailsBtn) busDetailsBtn.click();
							}
						} catch(e){}
					} else {
						setBusStatus('Could not save bus record', true);
						setTimeout(()=> setBusStatus('', false), 1500);
					}
				} catch(e) {
					console.warn('/buses POST failed', e);
				}

				// continue with existing sharing behavior
				startBusSharing(name, mobile, busno, route);
			});
		}
		if (busEntryCancelBtn) busEntryCancelBtn.addEventListener('click', function () {
			if (busEntryDialog) busEntryDialog.style.display = 'none';
		});

		// (inside DOMContentLoaded, after bus-entry dialog bindings)
		const busEntryTrackBtn = $('bus-entry-track-btn');
		let trackedRequestedMobileMarker = null;
		let trackedRequestedInterval = null;
		let accessPollInterval = null;

		// get a local requester id (reuse busEntry mobile token if present or generate)
		function getRequesterId() {
			let id = localStorage.getItem('requesterId') || localStorage.getItem('busEntryMobile') || null;
			if (!id) {
				id = 'req_' + Math.random().toString(36).substr(2,9);
				localStorage.setItem('requesterId', id);
			}
			return id;
		}

		// Helper: open WhatsApp chat to a given number with a prefilled message.
		const WHATSAPP_SENDER = 'RK Live Tracking System'; // shown in the message text (cannot force sender client-side)
		// Optional: if you have a publicly configured domain, set it here; keep empty to avoid forcing unreachable host.
		const DOMAIN_NAME = ''; // e.g. 'RKLiveTrackingSystem.com' or '' to let server suggest best link
		
		// Fetch ngrok URL once on page load and cache it globally
		window.ngrokUrl = null;
		(async function fetchNgrokUrl() {
			try {
				const resp = await fetch((window.location.origin || '') + '/get-ngrok-url');
				const data = await resp.json().catch(()=>null);
				if (data && data.public_url) {
					window.ngrokUrl = data.public_url;
				}
			} catch (e) {
				// ignore if unable to fetch
			}
		})();
		
		function openWhatsAppChat(targetNumber, text) {
			if (!targetNumber) return;
			let digits = (targetNumber+'').replace(/\D/g,'');
			if (digits.length === 10) digits = '91' + digits;
			// Always append ngrok link if available
			let msg = text || '';
			const activeNgrokUrl = typeof window.ngrokUrl === 'string' ? window.ngrokUrl : '';
			if (activeNgrokUrl && !msg.includes(activeNgrokUrl)) {
				msg += `\n\nLive tracking link: ${activeNgrokUrl}`;
			}
			const url = 'https://wa.me/' + encodeURIComponent(digits) + '?text=' + encodeURIComponent(msg);
			window.open(url, '_blank');
		}

		function sendAccessRequest(targetMobile) {
			const requester = getRequesterId();
			if (!targetMobile) return Promise.reject(new Error('No target mobile'));
			const url = (window.location.origin || '') + '/request-access';
			return fetch(url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ requester, target: targetMobile })
			}).then(async (resp) => {
				const text = await resp.text().catch(()=>null);
				let json = null;
				try { json = text ? JSON.parse(text) : null; } catch(e) { json = null; }
				if (!resp.ok) {
					const errMsg = (json && (json.error || json.message)) || (text || resp.statusText) || 'Server error';
					console.error('request-access failed', resp.status, errMsg, json);
					throw new Error(errMsg);
				}
				return json || { ok: true };
			}).catch(err => {
				console.error('sendAccessRequest error', err);
				throw err;
			});
		}

		function pollAccessStatus(targetMobile, onGranted, onDenied, timeoutMs = 60000) {
			// clear previous poll if any
			if (accessPollInterval) { clearInterval(accessPollInterval); accessPollInterval = null; }
			const requester = getRequesterId();
			const started = Date.now();
			accessPollInterval = setInterval(() => {
				// stop after timeout
				if (Date.now() - started > timeoutMs) {
					clearInterval(accessPollInterval);
					accessPollInterval = null;
					if (onDenied) onDenied('Request timed out');
					return;
				}
				const url = (window.location.origin || '') + '/access-status';
				fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ requester, target: targetMobile })
				}).then(r => r.json()).then(data => {
					// expected response: { granted: true } or { granted: false, reason: '...' }
					if (data && data.granted) {
						clearInterval(accessPollInterval);
						accessPollInterval = null;
						if (onGranted) onGranted();
					}
				}).catch(() => {
					// ignore transient errors, continue polling
				});
			}, 2000);
		}

		function startTrackingRequestedMobile(mobile) {
			// stop any existing
			if (trackedRequestedInterval) { clearInterval(trackedRequestedInterval); trackedRequestedInterval = null; }
			if (trackedRequestedMobileMarker && window.map) {
				try { window.map.removeLayer(trackedRequestedMobileMarker); } catch (e) {}
				trackedRequestedMobileMarker = null;
			}
			// poll /get-location every 2s
			trackedRequestedInterval = setInterval(() => {
				const url = (window.location.origin || '') + '/get-location';
				fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ mobile })
				}).then(r => r.json()).then(data => {
					// expected { lat: number, lng: number, name?: string }
					if (data && typeof data.lat === 'number' && typeof data.lng === 'number' && window.map) {
						// Choose icon color: blue for live, red for last-known
						let iconColor = 'blue';
						if (data.last_known) iconColor = 'red';
						const icon = L.icon({
							iconUrl: iconColor === 'blue' ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png' : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
							iconSize: [25, 41],
							iconAnchor: [12, 41],
							popupAnchor: [1, -34],
							shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
							shadowSize: [41, 41]
						});
						// Determine status text
						let statusText = (data.last_known ? 'Latest Update' : 'Live');
						if (trackedRequestedMobileMarker) {
							try {
								trackedRequestedMobileMarker.setLatLng([data.lat, data.lng]);
								trackedRequestedMobileMarker.setIcon(icon);
								trackedRequestedMobileMarker.setPopupContent(`<b>${data.name||'Tracked'}</b><br>${mobile}<br><b>Status:</b> ${statusText}`);
							} catch (e) {}
						} else {
							try {
								trackedRequestedMobileMarker = L.marker([data.lat, data.lng], { title: data.name || ('Mobile: ' + mobile), icon: icon }).addTo(window.map).bindPopup(`<b>${data.name||'Tracked'}</b><br>${mobile}<br><b>Status:</b> ${statusText}`);
								trackedRequestedMobileMarker.openPopup();
							} catch (e) {}
						}
						try { window.map.setView([data.lat, data.lng], 16); } catch(e){}
					}
				}).catch(()=>{ /* ignore fetch errors; will retry */ });
			}, 2000);
		}

		if (busEntryTrackBtn) {
			busEntryTrackBtn.addEventListener('click', function () {
				const target = (busEntryMobile && busEntryMobile.value.trim()) || '';
				if (!target) {
					if (busEntryStatus) { busEntryStatus.style.display = 'block'; busEntryStatus.textContent = 'Enter a mobile number to track.'; }
					return;
				}
				// avoid duplicate modal
				if (document.getElementById('track-pass-overlay')) return;

				const overlay = document.createElement('div');
				overlay.id = 'track-pass-overlay';
				Object.assign(overlay.style, {
					position: 'fixed',
					left: '50%',
					top: '18%',
					transform: 'translateX(-50%)',
					zIndex: 100000,
					background: '#fff',
					padding: '14px',
					borderRadius: '8px',
					boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
					width: 'min(420px,94vw)',
					fontFamily: 'sans-serif'
				});
				overlay.innerHTML = `
					<div style="font-weight:600;margin-bottom:8px">Track This Mobile — Confirm</div>
					<div style="font-size:13px;color:#333;margin-bottom:8px">Enter password to proceed to WhatsApp.</div>
					<input id="track-pass-input" type="password" placeholder="Password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-bottom:8px" />
					<div id="track-pass-msg" style="height:18px;font-size:13px;color:#c00;margin-bottom:8px"></div>
					<div style="text-align:right">
						<button id="track-pass-cancel" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Cancel</button>
						<button id="track-pass-submit" style="padding:8px 12px;background:#28a745;color:#fff;border:none;border-radius:6px;cursor:pointer">Submit</button>
					</div>
				`;
				document.body.appendChild(overlay);

				const input = overlay.querySelector('#track-pass-input');
				const msg = overlay.querySelector('#track-pass-msg');
				const btnSubmit = overlay.querySelector('#track-pass-submit');
				const btnCancel = overlay.querySelector('#track-pass-cancel');

				function closeModal() { try { overlay.remove(); } catch(e){} }

				btnCancel.addEventListener('click', function () { msg.textContent = ''; closeModal(); });

				btnSubmit.addEventListener('click', async function () {
					const pw = (input.value || '').toString();
					msg.style.color = '#c00'; msg.textContent = '';
					if (!pw) { msg.textContent = 'Enter password'; return; }
					if (pw !== '123') { msg.textContent = 'Incorrect password'; return; }
					closeModal();

					// Compose WhatsApp message using backend endpoint
					const requester = getRequesterId();
					// Optionally generate a random request_id or use timestamp
					const request_id = Date.now().toString();
					try {
						const resp = await fetch(`/whatsapp-link?to=${encodeURIComponent(target)}&request_id=${encodeURIComponent(request_id)}&requester=${encodeURIComponent(requester)}`);
						const data = await resp.json();
						const message = data && data.message ? data.message : '';
						openWhatsAppChat(target, message);
					} catch (e) {
						console.warn('Could not open WhatsApp chat', e);
					}
				});
			});
		}

		// Replace the previous auto-grant-on-load logic with an explicit permission dialog
		(function handleRequestLinkOnLoad() {
			try {
				const params = new URLSearchParams(window.location.search);
				const request_id = params.get('request_id') || params.get('req') || null;
				const requester = params.get('requester') || params.get('from') || null;
				if (!request_id || !requester) return;
				if (handledRequestIds && handledRequestIds.has && handledRequestIds.has(request_id)) return;

				// Build and show a small non-blocking modal asking the user to ALLOW or DENY tracking
				if (document.getElementById('grant-access-overlay')) {
					// already shown
					return;
				}

				const overlay = document.createElement('div');
				overlay.id = 'grant-access-overlay';
				Object.assign(overlay.style, { position:'fixed', left:'50%', top:'12%', transform:'translateX(-50%)', zIndex:100000, background:'#fff', padding:'12px', borderRadius:'8px', boxShadow:'0 6px 20px rgba(0,0,0,0.2)', width:'min(520px,94vw)', fontFamily:'sans-serif' });
				overlay.innerHTML = `
					<div style="font-weight:600;margin-bottom:8px">Live tracking request</div>
					<div style="font-size:13px;color:#333;margin-bottom:12px">
						User <b>${requester}</b> requests to view your live location. Allow this device to share your location?
					</div>
					<div style="text-align:right">
						<button id="grant-deny-btn" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Deny</button>
						<button id="grant-allow-btn" style="padding:8px 12px;background:#28a745;color:#fff;border:none;border-radius:6px;cursor:pointer">Allow</button>
					</div>
				`;
				document.body.appendChild(overlay);

				const btnAllow = overlay.querySelector('#grant-allow-btn');
				const btnDeny = overlay.querySelector('#grant-deny-btn');

				async function respondToServer(action, targetMobile) {
					try {
						// Always use the device's own mobile number as target
						const mobile = localStorage.getItem('deviceMobile') || targetMobile || '';
						// include persisted route so server can store it alongside grant/deny
						const route = localStorage.getItem('deviceRoute') || '';
						await fetch((window.location.origin || '') + '/respond-access', {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ requester: requester, target: mobile, action, route })
						});
					} catch (e) { /* best-effort */ }
				}

				btnAllow.addEventListener('click', async () => {
					// ensure device identity
					let name = localStorage.getItem('deviceName') || (busEntryName && busEntryName.value && busEntryName.value.trim());
					let mobile = localStorage.getItem('deviceMobile') || (busEntryMobile && busEntryMobile.value && busEntryMobile.value.trim());
					let busno = localStorage.getItem('deviceBusno') || (busEntryBusNo && busEntryBusNo.value && busEntryBusNo.value.trim()) || '';
					let deviceRoute = localStorage.getItem('deviceRoute') || (busEntryRoute && busEntryRoute.value && busEntryRoute.value.trim()) || '';

					// prompt minimally if missing
					if (!mobile) mobile = window.prompt('Enter your mobile number to start sharing:') || '';
					if (!name) name = window.prompt('Enter your name:') || '';

					try { 
						if (name) localStorage.setItem('deviceName', name); 
						if (mobile) localStorage.setItem('deviceMobile', mobile); 
						if (busno) localStorage.setItem('deviceBusno', busno); 
						if (deviceRoute) localStorage.setItem('deviceRoute', deviceRoute);
					} catch(e){}

					if (!mobile || !name) {
						if (busEntryStatus) { busEntryStatus.style.display='block'; busEntryStatus.textContent = 'Cannot start sharing without name and mobile.'; }
						// still inform server this was denied due to missing identity
						await respondToServer('deny', mobile || '');
						cleanup();
						return;
					}

					// notify server we granted access
					await respondToServer('grant', mobile);

					// update/ensure bus record on backend includes route (best-effort)
					try {
						fetch((window.location.origin || '') + '/buses', {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ name, mobile, busno, route: deviceRoute || '' })
						}).catch(()=>{});
					} catch(e) {}

					// start sharing and tracking (ensure watcher running)
					try { ensurePositionWatchStarted(); } catch(e){}
					try { setBusStatus('Access granted. Starting live sharing...', true); } catch(e){}
					try { startBusSharing(name, mobile, busno, deviceRoute); } catch(e){ console.warn('startBusSharing failed', e); }

					// also start polling the requester's live location to show on this map
					try { startTrackingRequestedMobile(requester); } catch(e){ console.warn('startTrackingRequestedMobile failed', e); }

					// mark handled and cleanup UI
					if (handledRequestIds && handledRequestIds.add) handledRequestIds.add(request_id);
					cleanup();
					cleanUrl();
				});

				btnDeny.addEventListener('click', async () => {
					await respondToServer('deny', localStorage.getItem('deviceMobile') || '');
					if (busEntryStatus) { busEntryStatus.style.display='block'; busEntryStatus.textContent = 'You denied a tracking request.'; }
					if (handledRequestIds && handledRequestIds.add) handledRequestIds.add(request_id);
					cleanup();
					cleanUrl();
				});

				function cleanup() { try { overlay.remove(); } catch(e){} }
				function cleanUrl() {
					if (window.history && window.history.replaceState) {
						const cleanUrl = window.location.origin + window.location.pathname;
						try { window.history.replaceState({}, document.title, cleanUrl); } catch(e) {}
					}
				}
			} catch (e) { /* ignore */ }
		})();

		// View DB panel (compact)
		const viewDbBtn = $('view-db-btn'), viewDbPanel = $('view-db-panel'), viewDbList = $('view-db-list'), viewDbPanelClose = $('view-db-panel-close');
		if (viewDbBtn && viewDbPanel && viewDbList) {
			// Helper to cleanup all DB markers from map
			function cleanupDbMarkers() {
				if (window.viewDbMarkers) {
					Object.values(window.viewDbMarkers).forEach(m => {
						try { window.map.removeLayer(m); } catch(e){}
					});
					window.viewDbMarkers = {};
				}
			}

			// helper to load and render DB rows into viewDbList
			async function loadViewDb() {
				viewDbList.innerHTML = '<div style="padding:8px;color:#666">Loading...</div>';
				try {
					const r = await fetch((window.location.origin || '') + '/view-db');
					const data = await r.json();
					// render
					   // Use the same isRegisteredBus logic as in loadBusesList
					   function extractRoute(b) {
						   return (b.route || b.route_name || b.routeName || b.routeNo || b.route_no || b.route_name_en || b.routes || '').toString().trim();
					   }
					   function isRegisteredBus(entry) {
						   const mobile = (entry.mobile || entry.mob || entry.id || '').toString().trim();
						   const route = extractRoute(entry).toLowerCase();
						   if (!mobile) return false;
						   if (typeof route !== 'string' || !route.trim() || ['n/a','none','null','undefined',''].includes(route.trim())) return false;
						   if (route.length < 2) return false;
						   return true;
					   }
					   let buses = (data || []).filter(isRegisteredBus);
					   // Always include the current user if registered as a bus
					   let currentMobile = '';
					   try {
						   currentMobile = localStorage.getItem('deviceMobile') || '';
					   } catch (e) { currentMobile = ''; }
					   if (currentMobile) {
						   const selfEntry = (data || []).find(entry => {
							   const mobile = (entry.mobile || entry.mob || entry.id || '').toString().trim();
							   return mobile === currentMobile && isRegisteredBus(entry);
						   });
						   if (selfEntry && !buses.some(b => (b.mobile || b.mob || b.id || '').toString().trim() === currentMobile)) {
							   buses.push(selfEntry);
						   }
					   }
					   viewDbList.innerHTML = '';
					   if (!buses.length) {
						   viewDbList.innerHTML = '<div style="color:#888">No registered buses found</div>';
						   return;
					   }
					   buses.forEach(row=>{
						   const item = document.createElement('div');
						   item.style.display='flex'; item.style.justifyContent='space-between'; item.style.alignItems='center'; item.style.padding='8px'; item.style.border='1px solid rgba(0,0,0,0.06)'; item.style.marginBottom='8px';
						   const infoDiv = document.createElement('div');
						   const routeText = extractRoute(row);
						   infoDiv.innerHTML = `<strong>${row.name||row.busno||''}</strong><div style="font-size:12px">${row.mobile||row.busno||''}${routeText ? ' — <small style="color:#666">Route: ' + routeText + '</small>' : ''}</div><div style="font-size:12px;color:#666">${row.lat}, ${row.lng}</div>`;
						   const ctrl = document.createElement('div');
						   const showBtn = document.createElement('button'); showBtn.textContent='Show'; showBtn.style.marginRight='6px';
						   showBtn.addEventListener('click', function(){
							   const mobile = (row.mobile||row.busno||row.name||'').toString().trim();
							   if (!mobile) { alert('No mobile number for this row'); return; }
							   showLiveByMobile(mobile);
							   // No prompt for destination, just show live location
							   viewDbPanel.style.display = 'none';
							   // Close sidebar if open (robust)
							   function closeSidebar() {
								   var searchBar = document.getElementById('search-bar');
								   var searchOverlay = document.getElementById('search-bar-overlay');
								   if (searchBar) searchBar.style.transform = 'translateX(-100%)';
								   if (searchOverlay) searchOverlay.style.display = 'none';
							   }
							   closeSidebar();
						   });
						   ctrl.appendChild(showBtn);
						   item.appendChild(infoDiv);
						   item.appendChild(ctrl);
						   viewDbList.appendChild(item);
					   });
				} catch (err) {
					viewDbList.innerHTML = '<div style="padding:8px;color:#c00">Error loading data.</div>';
					console.error(err);
				}
			}

			viewDbBtn.addEventListener('click', function () {
				// toggle
				if (viewDbPanel.style.display === 'block') {
					viewDbPanel.style.display = 'none';
					cleanupDbMarkers(); // clear all markers on panel close
					return;
				}

				// style and position panel: fixed, top 100px, compact height
				viewDbPanel.style.display = 'block';
				viewDbPanel.style.position = 'fixed';
				viewDbPanel.style.top = '100px';
				viewDbPanel.style.right = '20px';
				viewDbPanel.style.width = '280px'; // reduced width
                viewDbPanel.style.backgroundColor = 'white';
                viewDbPanel.style.boxShadow = '0 6px 18px rgba(0,0,0,0.12)';
                viewDbPanel.style.borderRadius = '6px';
                viewDbPanel.style.overflow = 'visible';
                viewDbPanel.style.zIndex = 9999;

				// Ensure close button is always visible in the top right
				const closeBtn = viewDbPanel.querySelector('#view-db-panel-close');
				if (closeBtn) {
					closeBtn.style.position = 'absolute';
					closeBtn.style.top = '8px';
					closeBtn.style.right = '8px';
					closeBtn.style.zIndex = 10001;
					closeBtn.style.background = '#e53935';
					closeBtn.style.color = '#fff';
					closeBtn.style.border = 'none';
					closeBtn.style.borderRadius = '50%';
					closeBtn.style.width = '28px';
					closeBtn.style.height = '28px';
					closeBtn.style.fontSize = '18px';
					closeBtn.style.cursor = 'pointer';
					closeBtn.style.display = 'flex';
					closeBtn.style.alignItems = 'center';
					closeBtn.style.justifyContent = 'center';
					closeBtn.title = 'Close';
				}

                // make the list scrollable inside the constrained panel
                const FOOTER_H = 72; // height reserved for footer
                // Mobile-friendly scrolling styles
                viewDbList.style.height = `calc(35vh - ${FOOTER_H}px)`; // reduced height
                viewDbList.style.maxHeight = `calc(35vh - ${FOOTER_H}px)`;
                viewDbList.style.overflowY = 'scroll';
                viewDbList.style.WebkitOverflowScrolling = 'touch'; // Enable momentum scrolling on iOS
                viewDbList.style.scrollbarWidth = 'thin';
                viewDbList.style.msOverflowStyle = 'none'; // Hide scrollbar on IE/Edge
                viewDbList.style.scrollSnapType = 'y proximity'; // Smooth snap to items
                viewDbList.style.touchAction = 'pan-y'; // Enable touch scrolling
                viewDbList.style.overscrollBehavior = 'contain'; // Prevent page scroll when at top/bottom
                viewDbList.style.padding = '8px';
                // ensure footer space is reserved so last items are not hidden under footer
                viewDbPanel.style.paddingBottom = FOOTER_H + 'px';

                // ensure single footer (clear) exists: remove old if present
                const existingFooter = viewDbPanel.querySelector('.db-footer');
                if (existingFooter) existingFooter.remove();

                // create footer container
                const footer = document.createElement('div');
                footer.className = 'db-footer';
                footer.style.padding = '8px';
                footer.style.borderTop = '1px solid #eee';
                footer.style.background = 'white';

                const clearBtn = document.createElement('button');
                clearBtn.textContent = 'Clear Database';
                clearBtn.style.padding = '8px 12px';
                clearBtn.style.backgroundColor = '#ff4444';
                clearBtn.style.color = 'white';
                clearBtn.style.border = 'none';
                clearBtn.style.borderRadius = '4px';
                clearBtn.style.width = '100%';
                clearBtn.style.cursor = 'pointer';
                clearBtn.onmouseover = function() { this.style.backgroundColor = '#ff6666'; };
                clearBtn.onmouseout = function() { this.style.backgroundColor = '#ff4444'; };

                // REPLACED: show password modal, require password "123" to proceed
                clearBtn.addEventListener('click', function () {
					// avoid duplicate overlays
					if (document.getElementById('clear-db-pass-overlay')) return;

					const overlay = document.createElement('div');
					overlay.id = 'clear-db-pass-overlay';
					Object.assign(overlay.style, {
						position: 'fixed',
						left: '50%',
						top: '20%',
						transform: 'translateX(-50%)',
						zIndex: 100000,
						background: '#fff',
						padding: '14px',
						borderRadius: '8px',
						boxShadow: '0 8px 28px rgba(0,0,0,0.2)',
						width: 'min(420px,94vw)',
						fontFamily: 'sans-serif'
					});
					overlay.innerHTML = `
						<div style="font-weight:600;margin-bottom:8px">Confirm Clear Database</div>
						<div style="font-size:13px;color:#333;margin-bottom:10px">Enter admin password to permanently clear the database.</div>
						<input id="clear-db-pass-input" type="password" placeholder="Password" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:6px;margin-bottom:8px" />
						<div id="clear-db-pass-msg" style="height:18px;font-size:13px;color:#c00;margin-bottom:8px"></div>
						<div style="text-align:right">
							<button id="clear-db-pass-cancel" style="margin-right:8px;padding:8px 12px;background:#bbb;color:#fff;border:none;border-radius:6px;cursor:pointer">Cancel</button>
							<button id="clear-db-pass-submit" style="padding:8px 12px;background:#d9534f;color:#fff;border:none;border-radius:6px;cursor:pointer">Submit</button>
						</div>
					`;
					document.body.appendChild(overlay);

					const input = overlay.querySelector('#clear-db-pass-input');
					const msg = overlay.querySelector('#clear-db-pass-msg');
					const btnSubmit = overlay.querySelector('#clear-db-pass-submit');
					const btnCancel = overlay.querySelector('#clear-db-pass-cancel');

					function closeOverlay() { try { overlay.remove(); } catch (e) {} }

					btnCancel.addEventListener('click', function () { msg.textContent = ''; closeOverlay(); });

					btnSubmit.addEventListener('click', async function () {
						msg.style.color = '#c00'; msg.textContent = '';
						const pw = (input.value || '').toString();
						if (!pw) { msg.textContent = 'Enter password'; return; }
						if (pw !== '123') { msg.textContent = 'Incorrect password'; return; }
						// correct password -> proceed to clear DB
						try {
							const resp = await fetch((window.location.origin || '') + '/clear-db', { method: 'DELETE' });
							if (resp.ok) {
								closeOverlay();
								// remove markers and refresh list
								try { cleanupDbMarkers(); } catch(e){}
								try { await loadViewDb(); } catch(e){}
								// brief success feedback in footer
								const okMsg = document.createElement('div');
								okMsg.style.padding = '8px';
								okMsg.style.color = 'green';
								okMsg.textContent = 'Database cleared successfully';
								footer.innerHTML = '';
								footer.appendChild(okMsg);
								setTimeout(() => {
									footer.innerHTML = '';
									footer.appendChild(clearBtn);
								}, 1500);
							} else {
								const txt = await resp.text().catch(()=>null);
								msg.textContent = 'Failed to clear database';
								console.warn('/clear-db failed', txt);
							}
						} catch (e) {
							console.error(e);
							msg.textContent = 'Error clearing database';
						}
					});
                });
                
				footer.appendChild(clearBtn);
				viewDbPanel.appendChild(footer);

				// initial load
				loadViewDb();
			});

			if (viewDbPanelClose) {
				viewDbPanelClose.addEventListener('click', function(){
					viewDbPanel.style.display = 'none';
					cleanupDbMarkers(); // clear all markers when closing via X button
				});
			}
			
		}

		// Satellite View toggle
		const satelliteViewBtn = $('satellite-view-btn');
		if (satelliteViewBtn) {
			satelliteViewBtn.addEventListener('click', function () {
				// ensure map and normal layer exist
				if (!window.map) return;
				// lazy-create satellite layers when needed
				if (!window.satelliteTileLayer) {
					try {
						window.satelliteTileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
							maxZoom: 19,
							attribution: 'Tiles © Esri'
						});
					} catch (e) {
						console.warn('Could not create satellite tile layer', e);
						return;
					}
				}
				if (!window.isSatelliteView) {
					// switch to satellite: remove normal and add satellite
					try { if (window.normalTileLayer && window.map.hasLayer(window.normalTileLayer)) window.map.removeLayer(window.normalTileLayer); } catch (e) {}
					window.satelliteTileLayer.addTo(window.map);
					satelliteViewBtn.textContent = 'Normal View';
					window.isSatelliteView = true;
				} else {
					// switch back to normal tiles
					try { if (window.satelliteTileLayer && window.map.hasLayer(window.satelliteTileLayer)) window.map.removeLayer(window.satelliteTileLayer); } catch (e) {}
					if (window.normalTileLayer) window.normalTileLayer.addTo(window.map);
					satelliteViewBtn.textContent = 'Satellite View';
					window.isSatelliteView = false;
				}
			});
		}

		// Fix (center) to user's current location button (improved)
		const fixLocationBtn = $('fix-location-btn');
		if (fixLocationBtn) {
			function getCurrentPositionPromise(options) {
				return new Promise((resolve, reject) => {
					if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
					navigator.geolocation.getCurrentPosition(resolve, reject, options);
				});
			}

			fixLocationBtn.addEventListener('click', async function () {
				// Prefer using cached lastPosition from the watcher
				if (info) info.textContent = 'Getting current location...';
				let pos = window.lastPosition;
				if (!pos) {
					// fallback to one-time get (may prompt if user hasn't allowed previously)
					try {
						pos = await getCurrentPositionPromise({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
						// ensure watcher is started for future reuse (guarded)
						if (typeof ensurePositionWatchStarted === 'function') {
							try { ensurePositionWatchStarted(); } catch(e) { /* ignore */ }
						}
					} catch (err) {
						if (info) info.textContent = 'Error getting location: ' + (err && err.message ? err.message : 'unknown');
						return;
					}
				}
				const lat = pos.coords.latitude, lng = pos.coords.longitude, acc = pos.coords.accuracy || 0;
				if (!window.map && typeof window.initializeMap === 'function') {
					try { window.initializeMap(); } catch (e) {}
				}
				if (!window.map) { if (info) info.textContent = 'Map not ready yet.'; return; }
				if (window.marker) { try { window.marker.setLatLng([lat, lng]); } catch (e) {} }
				else { try { window.marker = L.marker([lat, lng], { title: 'Your Location' }).addTo(window.map).bindPopup('You are here'); } catch (e) {} }
				try { window.map.setView([lat, lng], 16); } catch (e) {}
				if (info) info.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}, Accuracy: ${Math.round(acc)}m`;
			});
		}

		// Alternate Fix-My-Location: attempt to query Permissions API before requesting position.
		// (Use this instead of the above handler if you want to detect prompt state; kept commented)
		/*
		fixLocationBtn.addEventListener('click', async function () {
			if (info) info.textContent = 'Getting current location...';
			if (!navigator.geolocation) { if (info) info.textContent = 'Geolocation not supported'; return; }
			try {
				if (navigator.permissions && navigator.permissions.query) {
					const perm = await navigator.permissions.query({ name: 'geolocation' });
					if (perm.state === 'denied') { if (info) info.textContent = 'Location permission denied'; return; }
				}
			} catch (e) {
				// ignore; fall back to direct request
			}
			try {
				const pos = await getCurrentPositionPromise({ enableHighAccuracy: true, timeout: 15000 });
				// reuse the same update logic
				const lat = pos.coords.latitude, lng = pos.coords.longitude, acc = pos.coords.accuracy || 0;
				ensurePositionWatchStarted();
				if (!window.map && typeof window.initializeMap === 'function') try { window.initializeMap(); } catch (e) {}
				if (window.map) {
					if (window.marker) window.marker.setLatLng([lat,lng]); else window.marker = L.marker([lat,lng]).addTo(window.map).bindPopup('You are here');
					try { window.map.setView([lat,lng], 16); } catch (e) {}
				}
				if (info) info.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5}, Accuracy: ${Math.round(acc)}m`;
			} catch (err) {
				if (info) info.textContent = 'Error getting location: ' + (err && err.message ? err.message : 'unknown');
			}
		});
		*/

// -----------------------------------------------------------------------------
// Replacements / improvements for multi-mobile tracking & diagnostics
// - Adds fetchJsonSafe, normalizeRowsFromCandidates
// - Replaces updateAllBusLocations and updateSharedUsersMarkers logic
// -----------------------------------------------------------------------------

// --- Utility algorithms: haversine, smoothing, clustering toggle, geofences, local TSP ---
function haversineDistance(aLat, aLng, bLat, bLng) {
	const toRad = v => v * Math.PI / 180;
	const R = 6371e3; // meters
	const phi1 = toRad(aLat), phi2 = toRad(bLat);
	const dphi = toRad(bLat - aLat), dlambda = toRad(bLng - aLng);
	const sa = Math.sin(dphi/2) * Math.sin(dphi/2) + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda/2) * Math.sin(dlambda/2);
	const c = 2 * Math.atan2(Math.sqrt(sa), Math.sqrt(1-sa));
	return R * c;
}

// find nearest N permanent stops (frontend)
function findNearestStops(lat, lng, n = 1) {
	const arr = (window.PERMANENT_STOPS && Array.isArray(window.PERMANENT_STOPS)) ? window.PERMANENT_STOPS : [];
	const scored = arr.map(s => ({ name: s.name, lat: s.lat, lng: s.lng, d: haversineDistance(lat, lng, s.lat, s.lng) }));
	scored.sort((a,b) => a.d - b.d);
	return scored.slice(0, n);
}

// KD-Tree implementation (2D) for fast nearest neighbor searches
class KDNode {
	constructor(point, axis, left=null, right=null) {
		this.point = point; this.axis = axis; this.left = left; this.right = right;
	}
}

function buildKDTree(points, depth = 0) {
	if (!points || !points.length) return null;
	const k = 2;
	const axis = depth % k;
	points.sort((a,b) => (axis === 0 ? a.lat - b.lat : a.lng - b.lng));
	const mid = Math.floor(points.length / 2);
	const node = new KDNode(points[mid], axis,
		buildKDTree(points.slice(0, mid), depth+1),
		buildKDTree(points.slice(mid+1), depth+1));
	return node;
}

function kdNearest(root, target, best = {node:null, dist:Infinity}) {
	if (!root) return best;
	const p = root.point;
	const d = haversineDistance(target.lat, target.lng, p.lat, p.lng);
	if (d < best.dist) best = { node: root, dist: d };
	const axis = root.axis === 0 ? 'lat' : 'lng';
	const diff = target[axis] - p[axis];
	const first = diff < 0 ? root.left : root.right;
	const second = diff < 0 ? root.right : root.left;
	best = kdNearest(first, target, best);
	// check if we need to explore other side: compare in degrees roughly via small heuristic
	const approxGap = Math.abs(diff) * 111000; // degrees to meters approx
	if (approxGap < best.dist) best = kdNearest(second, target, best);
	return best;
}

function buildStopsKDTree() {
	try {
		const arr = (window.PERMANENT_STOPS && Array.isArray(window.PERMANENT_STOPS)) ? window.PERMANENT_STOPS.map(s=>({lat:s.lat,lng:s.lng,name:s.name})) : [];
		window._stopsKD = buildKDTree(arr);
		return window._stopsKD;
	} catch(e) { window._stopsKD = null; return null; }
}

function findNearestStopsFast(lat, lng, n = 1) {
	if (!window._stopsKD) buildStopsKDTree();
	const res = [];
	if (!window._stopsKD) return findNearestStops(lat,lng,n);
	// naive repeated nearest removal (k times) — acceptable for small n
	const tmpPoints = (window.PERMANENT_STOPS||[]).map(s=>({lat:s.lat,lng:s.lng,name:s.name}));
	for (let i=0;i<n;i++) {
		const target = {lat, lng};
		let best = {node:null, dist:Infinity};
		// rebuild small kd from current tmpPoints each iteration for correctness
		const kd = buildKDTree(tmpPoints);
		best = kdNearest(kd, target, best);
		if (best && best.node && best.node.point) {
			res.push(Object.assign({}, best.node.point, { d: best.dist }));
			// remove that point
			const idx = tmpPoints.findIndex(p=>p.lat===best.node.point.lat && p.lng===best.node.point.lng);
			if (idx>=0) tmpPoints.splice(idx,1);
		} else break;
	}
	return res;
}

// Find nearest active buses via server endpoint `/nearest-buses` with local fallback
async function findNearestBuses(lat, lng, n = 1) {
	const origin = (window.location && window.location.origin) ? window.location.origin : '';
	try {
		const resp = await fetch(origin + `/nearest-buses?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&n=${encodeURIComponent(n)}`);
		if (resp && resp.ok) {
			const j = await resp.json().catch(()=>null);
			if (j && Array.isArray(j.buses)) return j.buses;
		}
	} catch (e) {
		// ignore and fallback
	}
	// fallback: fetch /locations and compute nearest locally
	try {
		const r = await fetch('/locations', { cache: 'no-store' });
		if (!r.ok) return [];
		const j = await r.json().catch(()=>null);
		const rows = (j && Array.isArray(j.locations)) ? j.locations : (Array.isArray(j) ? j : []);
		const scored = (rows||[]).map(row => {
			const rl = Number(row.lat || row.latitude || 0);
			const rln = Number(row.lng || row.longitude || 0);
			return { mobile: row.mobile || row.mob || row.id || '', name: row.name || '', lat: rl, lng: rln, d: haversineDistance(lat, lng, rl, rln) };
		}).filter(x => isFinite(x.lat) && isFinite(x.lng));
		scored.sort((a,b) => a.d - b.d);
		return scored.slice(0, n);
	} catch (e) {
		return [];
	}
}

// Geohash helpers (basic, for partitioning)
function encodeGeohash(lat, lng, precision=6) {
	const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
	let idx = 0, bit = 0, even = true; let geohash = '';
	let latInterval = [-90,90], lngInterval = [-180,180];
	while (geohash.length < precision) {
		if (even) {
			const mid = (lngInterval[0]+lngInterval[1])/2;
			if (lng > mid) { idx = idx*2 + 1; lngInterval[0] = mid; } else { idx = idx*2; lngInterval[1] = mid; }
		} else {
			const mid = (latInterval[0]+latInterval[1])/2;
			if (lat > mid) { idx = idx*2 + 1; latInterval[0] = mid; } else { idx = idx*2; latInterval[1] = mid; }
		}
		even = !even;
		if (++bit === 5) { geohash += BASE32.charAt(idx); bit = 0; idx = 0; }
	}
	return geohash;
}

// Kalman filter for 2D position smoothing
class Kalman2D {
	constructor(q=0.0001, r=0.01) {
		this.q = q; this.r = r; this.x = null; this.P = [[1,0],[0,1]]; // state [lat, lng]
	}
	update(lat, lng) {
		if (this.x === null) { this.x = [lat, lng]; return this.x; }
		// predict step: simple identity (no motion model)
		this.P[0][0] += this.q; this.P[1][1] += this.q;
		// update step
		const z = [lat, lng];
		const S00 = this.P[0][0] + this.r, S11 = this.P[1][1] + this.r;
		const K00 = this.P[0][0]/S00, K11 = this.P[1][1]/S11;
		this.x[0] = this.x[0] + K00*(z[0]-this.x[0]);
		this.x[1] = this.x[1] + K11*(z[1]-this.x[1]);
		this.P[0][0] = (1-K00)*this.P[0][0]; this.P[1][1] = (1-K11)*this.P[1][1];
		return [this.x[0], this.x[1]];
	}
}

window._kalmanFilters = window._kalmanFilters || {};
function smoothPositionKalman(mobile, lat, lng) {
	if (!mobile) return [lat, lng];
	if (!window._kalmanFilters[mobile]) window._kalmanFilters[mobile] = new Kalman2D(0.00001, 0.0005);
	try { return window._kalmanFilters[mobile].update(lat, lng); } catch(e) { return [lat,lng]; }
}

// Allow toggling smoothing method
window.useKalmanSmoothing = true;
const _origSmooth = smoothPosition;
function smoothPosition(mobile, lat, lng, alpha = 0.4) {
	if (window.useKalmanSmoothing) return smoothPositionKalman(mobile, lat, lng);
	return _origSmooth(mobile, lat, lng, alpha);
}

// simple exponential smoothing store per-mobile
window._positionSmooth = window._positionSmooth || {};
function smoothPosition(mobile, lat, lng, alpha = 0.4) {
	if (!mobile) return [lat, lng];
	const prev = window._positionSmooth[mobile];
	if (!prev) {
		window._positionSmooth[mobile] = { lat, lng };
		return [lat, lng];
	}
	const nlat = prev.lat + alpha * (lat - prev.lat);
	const nlng = prev.lng + alpha * (lng - prev.lng);
	window._positionSmooth[mobile] = { lat: nlat, lng: nlng };
	return [nlat, nlng];
}

// Marker clustering: lazy-load Leaflet.markercluster if available and toggle clusters
window._markerCluster = { enabled: false, group: null };
function enableMarkerClustering() {
	if (!window.map || window._markerCluster.enabled) return;
	// try to load library if not present
	if (typeof L.markerClusterGroup !== 'function') {
		const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css'; document.head.appendChild(css);
		const css2 = document.createElement('link'); css2.rel = 'stylesheet'; css2.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css'; document.head.appendChild(css2);
		const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js';
		document.body.appendChild(s);
		s.onload = () => { try { _createClusterGroup(); } catch(e){} };
	} else {
		_createClusterGroup();
	}
	function _createClusterGroup() {
		try {
			window._markerCluster.group = L.markerClusterGroup();
			// move existing live markers into cluster group
			Object.values(window.allLiveBusMarkers || {}).forEach(m => { try { window.map.removeLayer(m); window._markerCluster.group.addLayer(m); } catch(e){} });
			Object.values(window.sharedUserMarkers || {}).forEach(m => { try { window.map.removeLayer(m); window._markerCluster.group.addLayer(m); } catch(e){} });
			window._markerCluster.group.addTo(window.map);
			window._markerCluster.enabled = true;
		} catch (e) { console.warn('cluster create failed', e); }
	}
}
function disableMarkerClustering() {
	if (!window.map || !window._markerCluster.enabled) return;
	try {
		// remove group and re-add markers to map
		const grp = window._markerCluster.group;
		if (grp) {
			grp.eachLayer(layer => { try { window.map.addLayer(layer); } catch(e){} });
			window.map.removeLayer(grp);
		}
	} catch(e){}
	window._markerCluster.group = null; window._markerCluster.enabled = false;
}

// Geofence helpers
window.geofences = window.geofences || {};
function addGeofence(id, lat, lng, radiusMeters) {
	window.geofences[id] = { id, lat: Number(lat), lng: Number(lng), radius: Number(radiusMeters), inside: false };
}
function removeGeofence(id) { delete window.geofences[id]; }
function checkGeofencesForPosition(pos) {
	if (!pos) return [];
	const lat = pos.coords.latitude, lng = pos.coords.longitude;
	const events = [];
	Object.values(window.geofences || {}).forEach(g => {
		const d = haversineDistance(lat, lng, g.lat, g.lng);
		const nowInside = d <= (g.radius || 0);
		if (nowInside && !g.inside) { events.push({ id: g.id, type: 'enter', fence: g }); }
		if (!nowInside && g.inside) { events.push({ id: g.id, type: 'exit', fence: g }); }
		g.inside = nowInside;
	});
	return events;
}
function startGeofenceMonitor(onEvent) {
	if (!navigator.geolocation) return;
	if (window._geofenceWatcher) return;
	window._geofenceWatcher = navigator.geolocation.watchPosition(pos => {
		const evs = checkGeofencesForPosition(pos);
		evs.forEach(e => { try { if (typeof onEvent === 'function') onEvent(e); } catch(ex){} });
	}, () => {}, { enableHighAccuracy: true, maximumAge: 1000, timeout: 5000 });
}

// Simple nearest-neighbor TSP heuristic (frontend). Accepts array of {lat,lng, id?}
function tspNearestNeighbor(points, startIndex = 0) {
	if (!Array.isArray(points) || points.length <= 1) return points || [];
	const used = new Array(points.length).fill(false);
	const route = [];
	let cur = Math.max(0, Math.min(startIndex, points.length-1));
	for (let i=0;i<points.length;i++) {
		route.push(points[cur]); used[cur] = true;
		// find nearest unused
		let best = -1, bd = Infinity;
		for (let j=0;j<points.length;j++) if (!used[j]) {
			const d = haversineDistance(points[cur].lat, points[cur].lng, points[j].lat, points[j].lng);
			if (d < bd) { bd = d; best = j; }
		}
		if (best === -1) break; cur = best;
	}
	return route;
}

// call backend to optimize route (POST /optimize-route)
async function optimizeRouteBackend(points) {
	try {
		const resp = await fetch('/optimize-route', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ points }) });
		if (!resp.ok) throw new Error('Optimize failed');
		return await resp.json();
	} catch (e) { console.warn('optimizeRouteBackend failed', e); return null; }
}
// 2-opt improvement for TSP route (in-place, returns improved route)
function twoOpt(route, maxIter = 1000) {
	if (!Array.isArray(route) || route.length < 3) return route;
	const n = route.length;
	let improved = true;
	let iter = 0;
	function dist(a,b) { return haversineDistance(a.lat,a.lng,b.lat,b.lng); }
	let bestRoute = route.slice();
	let bestDist = totalRouteDistance(bestRoute);
	while (improved && iter < maxIter) {
		improved = false;
		for (let i = 1; i < n - 1; i++) {
			for (let k = i + 1; k < n; k++) {
				const newRoute = twoOptSwap(bestRoute, i, k);
				const newDist = totalRouteDistance(newRoute);
				if (newDist + 1e-6 < bestDist) {
					bestRoute = newRoute;
					bestDist = newDist;
					improved = true;
				}
			}
		}
		iter++;
	}
	return bestRoute;
}

function twoOptSwap(route, i, k) {
	const newRoute = route.slice(0, i);
	const rev = route.slice(i, k + 1).reverse();
	return newRoute.concat(rev).concat(route.slice(k + 1));
}

function totalRouteDistance(route) {
	if (!route || route.length < 2) return 0;
	let d = 0;
	for (let i = 0; i < route.length - 1; i++) d += haversineDistance(route[i].lat, route[i].lng, route[i+1].lat, route[i+1].lng);
	return d;
}

// UI helpers: attach simple controls if container exists
function attachAlgorithmControls() {
	try {
		const container = document.getElementById('alg-controls');
		if (!container) return;
		if (container.dataset.inited) return; container.dataset.inited = '1';
		const btnCluster = document.createElement('button'); btnCluster.textContent = 'Toggle Clustering';
		btnCluster.style.marginRight = '8px';
		btnCluster.addEventListener('click', function(){ if (window._markerCluster.enabled) disableMarkerClustering(); else enableMarkerClustering(); });
		const btnOptimize = document.createElement('button'); btnOptimize.textContent = 'Optimize Route (2-opt)'; btnOptimize.style.marginRight='8px';
		btnOptimize.addEventListener('click', async function(){
			// collect visible stops or use permanent stops
			const pts = (window.PERMANENT_STOPS||[]).slice(0,20).map(s=>({lat:s.lat,lng:s.lng,name:s.name}));
			if (!pts.length) { alert('No stops available'); return; }
			const route = tspNearestNeighbor(pts);
			const improved = twoOpt(route);
			// draw polyline
			if (window.__optLine) try{ window.map.removeLayer(window.__optLine);}catch(e){}
			const coords = improved.map(p=>[p.lat,p.lng]);
			window.__optLine = L.polyline(coords, { color: 'orange', weight: 4, dashArray: '6,6' }).addTo(window.map);
			window.map.fitBounds(window.__optLine.getBounds(), { padding: [20,20] });
		});

		const btnNearest = document.createElement('button'); btnNearest.textContent = 'Find Nearest Stop'; btnNearest.style.marginRight='8px';
		btnNearest.addEventListener('click', async function(){
			if (!navigator.geolocation) return alert('Geolocation not supported');
			navigator.geolocation.getCurrentPosition(function(pos){
				const lat = pos.coords.latitude, lng = pos.coords.longitude;
				const nearest = findNearestStopsFast(lat,lng,3);
				let msg = 'Nearest stops:\n';
				nearest.forEach(s=> msg += `${s.name} — ${(s.d/1000).toFixed(2)} km\n`);
				alert(msg);
			}, function(){ alert('Could not get location'); }, { enableHighAccuracy:true });
		});

		const btnNearestBus = document.createElement('button'); btnNearestBus.textContent = 'Find Nearest Bus'; btnNearestBus.style.marginRight='8px';
		btnNearestBus.addEventListener('click', async function(){
			if (!navigator.geolocation) return alert('Geolocation not supported');
			navigator.geolocation.getCurrentPosition(async function(pos){
				const lat = pos.coords.latitude, lng = pos.coords.longitude;
				let nearest = [];
				try { nearest = await findNearestBuses(lat, lng, 1); } catch(e) { nearest = []; }
				if (!nearest || !nearest.length) { return alert('No active buses found nearby'); }
				const b = nearest[0];
				let distText = b.d ? ((b.d/1000).toFixed(2)+' km') : '';
				alert(`Nearest bus: ${b.name||b.mobile} ${distText}`);
				if (b.lat != null && b.lng != null) {
					try { if (window._nearestStopMarker) { window.map.removeLayer(window._nearestStopMarker); } } catch(e){}
					window._nearestStopMarker = L.marker([b.lat, b.lng]).addTo(window.map).bindPopup(`<b>${b.name||b.mobile}</b><br>Distance: ${(b.d/1000).toFixed(2)} km`).openPopup();
					// draw blue route (follow roads) from user to bus using OSRM; fallback to straight line
					try { if (window._nearestLine) { window.map.removeLayer(window._nearestLine); } } catch(e){}
					try {
						const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${lng},${lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
						const r = await fetch(osrmUrl);
						if (r && r.ok) {
							const j = await r.json().catch(()=>null);
							if (j && j.routes && j.routes.length) {
								const coords = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
								window._nearestLine = L.polyline(coords, { color: 'blue', weight: 4, dashArray: '6,6' }).addTo(window.map);
								try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([b.lat, b.lng], 16); }
							} else {
								window._nearestLine = L.polyline([[lat, lng], [b.lat, b.lng]], { color: 'blue', weight: 4 }).addTo(window.map);
								try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([b.lat, b.lng], 16); }
							}
						} else {
							window._nearestLine = L.polyline([[lat, lng], [b.lat, b.lng]], { color: 'blue', weight: 4 }).addTo(window.map);
							try { window.map.fitBounds(window._nearestLine.getBounds(), { padding: [40,40] }); } catch(e) { window.map.setView([b.lat, b.lng], 16); }
						}
					} catch(e) { try { window.map.setView([b.lat, b.lng], 16); } catch(e){} }
				}
			}, function(){ alert('Could not get location'); }, { enableHighAccuracy:true });
		});

		container.appendChild(btnCluster); container.appendChild(btnOptimize); container.appendChild(btnNearest); container.appendChild(btnNearestBus);
	} catch(e) { console.warn('attachAlgorithmControls failed', e); }
}

// auto-attach after DOM content loaded
document.addEventListener('DOMContentLoaded', function(){ attachAlgorithmControls(); });


async function fetchJsonSafe(url, opts = {}) {
	// respect overridden window.fetch (apiBase) if present
	try {
		const res = await fetch(url, Object.assign({ cache: 'no-store' }, opts));
		const txt = await res.text().catch(()=>null);
		if (!txt) return null;
		try { return JSON.parse(txt); } catch(e) {
			// some endpoints may return plain arrays/objects without JSON header — try text->eval not allowed; return null
			console.debug('fetchJsonSafe: non-json response from', url, txt.slice? txt.slice(0,200): txt);
			return null;
		}
	} catch (err) {
		console.warn('fetchJsonSafe error', url, err);
		return null;
	}
}

// normalize various endpoint shapes into an array of rows { mobile, lat?, lng?, name? }
function normalizeRowsFromCandidates(raw) {
	if (!raw) return [];
	if (Array.isArray(raw)) return raw;
	if (raw.locations && Array.isArray(raw.locations)) return raw.locations;
	// some servers return object keyed by id
	if (typeof raw === 'object' && raw !== null) {
		// try to collect arrays on root properties
		for (const k of ['data','rows','items','users']) {
			if (Array.isArray(raw[k])) return raw[k];
		}
		// if object looks like map of mobiles -> props, convert
		const keys = Object.keys(raw);
		if (keys.length && raw[keys[0]] && typeof raw[keys[0]] === 'object') {
			return keys.map(k => Object.assign({ id:k }, raw[k]));
		}
	}
	return [];
}

// --- stronger all-mobile updater ---
let allBusTrackingInterval = null;
window.allLiveBusMarkers = window.allLiveBusMarkers || {};

function startAllLiveBusTracking() {
	if (allBusTrackingInterval) clearInterval(allBusTrackingInterval);

	async function updateAllBusLocations() {
		// gather candidate rows from multiple endpoints
		const endpoints = ['/buses','/view-db','/locations'];
		let allRows = [];
		for (const ep of endpoints) {
			try {
				const data = await fetchJsonSafe(ep);
				const rows = normalizeRowsFromCandidates(data);
				if (rows && rows.length) {
					allRows = allRows.concat(rows);
				}
			} catch (e) { /* ignore */ }
		}

		// also include shared-users endpoint as a source of mobiles (if present)
		try {

			const s = await fetchJsonSafe('/shared-users');
			const shared = normalizeRowsFromCandidates(s);
			if (shared && shared.length) allRows = allRows.concat(shared);
		} catch(e){}

		// dedupe mobiles and keep original row as fallback
		const byMobile = {};
		allRows.forEach(r => {
			const mobile = (r.mobile || r.mob || r.id || (r.mobile_no || '')).toString().trim();
			if (!mobile) return;
			if (!byMobile[mobile]) byMobile[mobile] = r;
		});
		const mobiles = Object.keys(byMobile);

		// Diagnostics: surface count to info element and console
		try { if (typeof info !== 'undefined' && info) info.textContent = `Detected ${mobiles.length} mobiles from backend`; } catch(e) {}
		console.debug('startAllLiveBusTracking: mobiles found', mobiles);

		// (Removed: special-case warning for only 9789580986)
		// if (mobiles.length === 1 && mobiles[0] === '9789580986') {
		// 	console.warn('Only mobile 9789580986 present in backend responses — verify server/database returns all mobiles.');
		// }
		

		// For each mobile, try /get-location (live) and fallback to stored lat/lng from rows
		for (const mobile of mobiles) {
			try {
				const resp = await fetchJsonSafe('/get-location', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ mobile })
				});
				let lat = null, lng = null, name = null;
				if (resp && typeof resp.lat === 'number' && typeof resp.lng === 'number') {
					lat = resp.lat; lng = resp.lng; name = resp.name || resp.title || null;
				} else {
					// fallback to stored row
					const row = byMobile[mobile];
					if (row) {
						const rlat = Number(row.lat || row.latitude || row.y || row.lat_dd || 0);
						const rlng = Number(row.lng || row.longitude || row.x || row.lon || 0);
						if (isFinite(rlat) && isFinite(rlng) && (rlat !== 0 || rlng !== 0)) { lat = rlat; lng = rlng; name = row.name || row.busname || row.title || name; }
					}
				}

				if (lat !== null && lng !== null) {
					// derive route from live resp or stored row
					const routeVal = (resp && (resp.route || resp.routes)) || (byMobile[mobile] && (byMobile[mobile].route || byMobile[mobile].route_name || byMobile[mobile].routeNo)) || '';
					const popupHtml = `<b>${name || 'Bus'}</b><br>${mobile}${routeVal?'<br>Route: '+routeVal:''}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`;
					// apply smoothing if available
					let [sLat, sLng] = [lat, lng];
					try { [sLat, sLng] = smoothPosition(mobile, lat, lng); } catch(e){}
					if (!window.allLiveBusMarkers[mobile]) {
						window.allLiveBusMarkers[mobile] = L.marker([sLat, sLng], { title: (name || mobile) }).addTo(window.map)
							.bindPopup(popupHtml);
					} else {
						window.allLiveBusMarkers[mobile].setLatLng([sLat,sLng]);
						const p = window.allLiveBusMarkers[mobile].getPopup();
						if (p) p.setContent(popupHtml);
					}
				} else {
					// remove stale marker if no data available
					if (window.allLiveBusMarkers[mobile] && window.map) {
						try { window.map.removeLayer(window.allLiveBusMarkers[mobile]); } catch(e){}
						delete window.allLiveBusMarkers[mobile];
					}
				}
			} catch (e) {
				console.warn('updateAllBusLocations error for mobile', mobile, e);
			}
		}

		// cleanup markers for mobiles no longer returned
		const currentSet = new Set(mobiles);
		Object.keys(window.allLiveBusMarkers).forEach(m => {
			if (!currentSet.has(m)) {
				try { window.map.removeLayer(window.allLiveBusMarkers[m]); } catch(e) {}
				delete window.allLiveBusMarkers[m];
			}
		});
	}
 
	// run now and every 2s
	updateAllBusLocations();
	allBusTrackingInterval = setInterval(updateAllBusLocations, 2000);
}

// Apply a single location row (from socket or REST) to map markers
function applyLocationRow(row) {
	try {
		if (!row) return;
		const mobile = (row.mobile || row.mob || row.id || '').toString().trim();
		if (!mobile) return;
		let lat = Number(row.lat || row.latitude || row.y || 0);
		let lng = Number(row.lng || row.longitude || row.x || 0);
		const name = row.name || row.busname || '';
		const routeVal = row.route || '';
		if (!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0)) {
			// remove stale marker
			if (window.allLiveBusMarkers[mobile] && window.map) {
				try { window.map.removeLayer(window.allLiveBusMarkers[mobile]); } catch(e){}
				delete window.allLiveBusMarkers[mobile];
			}
			return;
		}
		let [sLat, sLng] = [lat, lng];
		try { [sLat, sLng] = smoothPosition(mobile, lat, lng); } catch(e){}
		const popupHtml = `<b>${name || 'Bus'}</b><br>${mobile}${routeVal?'<br>Route: '+routeVal:''}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`;
		if (!window.allLiveBusMarkers[mobile]) {
			window.allLiveBusMarkers[mobile] = L.marker([sLat, sLng], { title: (name || mobile) }).addTo(window.map).bindPopup(popupHtml);
		} else {
			try { window.allLiveBusMarkers[mobile].setLatLng([sLat, sLng]); } catch(e){}
			const p = window.allLiveBusMarkers[mobile].getPopup();
			if (p) p.setContent(popupHtml);
		}
	} catch (e) { console.warn('applyLocationRow error', e); }
}

// Initialize Socket.IO client to receive live updates (falls back gracefully)
function initSocketIO() {
	try {
		const origin = (window.location && window.location.origin) ? window.location.origin : '';
		const scriptUrl = origin + '/socket.io/socket.io.js';
		const s = document.createElement('script'); s.src = scriptUrl; s.async = true;
		s.onload = function () {
			try {
				if (typeof io === 'undefined') return;
				const socket = io();
				window.__socket = socket;
				socket.on('connect', () => {
					console.log('Socket.IO connected');
					// stop polling intervals when socket is active
					try { if (allBusTrackingInterval) { clearInterval(allBusTrackingInterval); allBusTrackingInterval = null; } } catch(e){}
					try { if (sharedUsersIntervalLocal) { clearInterval(sharedUsersIntervalLocal); sharedUsersIntervalLocal = null; } } catch(e){}
				});
				socket.on('initial_locations', (payload) => {
					try {
						const rows = (payload && payload.locations) ? payload.locations : [];
						rows.forEach(r => applyLocationRow(r));
					} catch(e) { console.warn('initial_locations handler error', e); }
				});
				socket.on('location_update', (row) => {
					try { applyLocationRow(row); } catch(e) { console.warn('location_update handler error', e); }
				});
				socket.on('disconnect', () => { console.log('Socket.IO disconnected'); });
			} catch (e) { console.warn('Socket.IO init failed', e); }
		};
		scriptUrl && document.head.appendChild(s);
	} catch (e) { console.warn('initSocketIO failed', e); }
}

// start socket client immediately (will load script and connect)
initSocketIO();

// --- stronger shared-users updater (merge sources) ---
let sharedUsersIntervalLocal = null;
window.sharedUserMarkers = window.sharedUserMarkers || {};

function showAllSharedUserMarkersAlways() {
	if (sharedUsersIntervalLocal) clearInterval(sharedUsersIntervalLocal);

	async function updateSharedUsersMarkers() {
		try {

			// primary: /shared-users
			const resp = await fetchJsonSafe('/shared-users');
			let users = normalizeRowsFromCandidates(resp);

			// also merge mobiles present in /buses /view-db /locations if they include lat/lng
			const r1 = await fetchJsonSafe('/buses');
			const r2 = await fetchJsonSafe('/view-db');
			const r3 = await fetchJsonSafe('/locations');
			(users = users.concat(normalizeRowsFromCandidates(r1) || []).concat(normalizeRowsFromCandidates(r2) || []).concat(normalizeRowsFromCandidates(r3) || []));

			// dedupe by mobile
			const seen = {};
			const active = [];
			(users || []).forEach(u => {
				const mobile = (u.mobile || u.mob || u.id || '').toString().trim();
				if (!mobile) return;
				if (seen[mobile]) {
					// merge missing lat/lng
					if ((!seen[mobile].lat || !seen[mobile].lng) && (u.lat || u.lng)) {

						seen[mobile].lat = Number(u.lat || u.latitude || u.y || 0);
						seen[mobile].lng = Number(u.lng || u.longitude || u.x || 0);
					}
					return;
				}
				seen[mobile] = Object.assign({}, u);
				active.push(seen[mobile]);
			});

			// show/update markers
			const activeMobiles = [];
			for (const u of active) {
				const mobile = (u.mobile || u.mob || u.id || '').toString().trim();
				if (!mobile) continue;
				const lat = Number(u.lat || u.latitude || u.y || 0);
				const lng = Number(u.lng || u.longitude || u.x || 0);
				if (!isFinite(lat) || !isFinite(lng)) continue;
				activeMobiles.push(mobile);
				const routeVal = (u.route || u.routes || u.route_name || u.routeName || '').toString().trim();
				const popupHtml = `<b>${u.name || 'Shared User'}</b><br>${mobile}${routeVal?'<br>Route: '+routeVal:''}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`;
				if (!window.sharedUserMarkers[mobile]) {
					window.sharedUserMarkers[mobile] = L.marker([lat, lng], { title: u.name || mobile }).addTo(window.map)
						.bindPopup(popupHtml);
				} else {
					window.sharedUserMarkers[mobile].setLatLng([lat, lng]);
					const p = window.sharedUserMarkers[mobile].getPopup();
					if (p) p.setContent(popupHtml);
				}
			}

			// cleanup
			Object.keys(window.sharedUserMarkers).forEach(m => {
				if (!activeMobiles.includes(m)) {
					try { window.map.removeLayer(window.sharedUserMarkers[m]); } catch(e) {}
					delete window.sharedUserMarkers[m];
				}
			});
		} catch (e) {
			console.warn('updateSharedUsersMarkers failed', e);
		}
	}

	updateSharedUsersMarkers();
	sharedUsersIntervalLocal = setInterval(updateSharedUsersMarkers, 2000);
} 

// // Inject small OpenSSL /
// 	 		(function injectOpenSSLHelp() {
// 			if (document.getElementById('openssl-help-btn')) return;
// 			const btn = document.createElement('button');
// 			btn.id = 'openssl-help-btn';
// 			btn.textContent = 'OpenSSL Help';
// 			Object.assign(btn.style, { position:'fixed', right:'12px', bottom:'12px', zIndex:10000, padding:'8px 10px', background:'#007acc', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer' });
// 			document.body.appendChild(btn);

// 			const overlay = document.createElement('div');
// 			overlay.id = 'openssl-help-overlay';
// 			Object.assign(overlay.style, { position:'fixed', left:'50%', top:'50%', transform:'translate(-50%,-50%)', zIndex:10001, background:'#fff', padding:'16px', boxShadow:'0 6px 20px rgba(0,0,0,0.2)', borderRadius:'8px', maxWidth:'720px', width:'min(92vw,720px)', display:'none' });

// 			overlay.innerHTML = `
// 				<div style="font-weight:600;margin-bottom:8px">Local HTTPS / OpenSSL Quick Help</div>
// 				<div style="font-size:13px;color:#333;line-height:1.4">
// 					<b>Verify OpenSSL:</b><br><code>openssl version</code><br><br>
// 				 					<b>Generate cert + key (example for localhost):</b><br>
// 					<code>openssl req -nodes -new -x509 -days 365 -keyout server.key -out server.cert -subj "/CN=localhost"</code><br><br>
// 					<b>Tip:</b> For browser-trusted local certs use <code>mkcert</code> to avoid manual accept prompts.
// 				</div>
// 				<div style="margin-top:12px;text-align:right">
// 					<button id="openssl-help-copy" style="margin-right:8px;padding:6px 10px">Copy generate cmd</button>
// 					<button id="openssl-help-close" style="padding:6px 10px">Close</button>
// 				</div>
// 			`;
// 			document.body.appendChild(overlay);

// 			btn.addEventListener('click', function () { overlay.style.display = (overlay.style.display === 'none' ? 'block' : 'none'); });
// 			overlay.querySelector('#openssl-help-close').addEventListener('click', () => overlay.style.display = 'none');

// 			const copyBtn = overlay.querySelector('#openssl-help-copy');
// 			copyBtn.addEventListener('click', function () {
// 				const txt = 'openssl req  -nodes -new -x509 -days 365 -keyout server.key -out server.cert -subj "/CN=localhost"';
// 				if (navigator.clipboard && navigator.clipboard.writeText) {
// 					navigator.clipboard.writeText(txt).then(() => { copyBtn.textContent = 'Copied'; setTimeout(()=> copyBtn.textContent = 'Copy generate cmd', 1500); });
// 				} else {
// 					const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
// 					try { document.execCommand('copy'); copyBtn.textContent = 'Copied'; setTimeout(()=> copyBtn.textContent = 'Copy generate cmd',1500); } catch(e) {}
// 					ta.remove(); 
// 				}
// 			});
// 		})();




		// --- API base resolution & fetch override (probe multiple candidates, show prompt) ---
		(function apiConnectionHelper() {
			window.apiBase = (function(){ try { return localStorage.getItem('apiBase') || ''; } catch(e){ return ''; } })();

			const _nativeFetch = window.fetch.bind(window);

			async function probeBase(base, timeoutMs = 1500) {
				try {
					const url = new URL('/ping', base).toString();
					const controller = new AbortController();
					const timer = setTimeout(() => controller.abort(), timeoutMs);
					const resp = await _nativeFetch(url, { method:'GET', cache:'no-store', mode:'cors', signal: controller.signal });
					clearTimeout(timer);
					return !!(resp && resp.ok);
				} catch (e) { return false; }
			}

			// override fetch for relative paths to use apiBase
			window.fetch = function(resource, init) {
				if (typeof resource === 'string' && resource.startsWith('/')) {
					try {
						const base = window.apiBase || window.location.origin || '';
						const url = new URL(resource, base).toString();
						return _nativeFetch(url, init);
					} catch (e) { return _nativeFetch(resource, init); }
				}
				return _nativeFetch(resource, init);
			};

			function showBackendPrompt(currentValue) {
				if (document.getElementById('api-base-overlay')) return;
				const overlay = document.createElement('div');
				overlay.id = 'api-base-overlay';
				Object.assign(overlay.style, { position:'fixed', left:'50%', top:'12%', transform:'translateX(-50%)', zIndex:99999, background:'#fff', padding:'12px', borderRadius:'8px', boxShadow:'0 6px 20px rgba(0,0,0,0.2)', width:'min(720px,94vw)', fontFamily:'sans-serif' });
				overlay.innerHTML = `
					<div style="font-weight:600;margin-bottom:8px">Connect to backend server</div>
					<div style="font-size:13px;color:#333;margin-bottom:8px">
						Enter a reachable server URL (examples):
						<ul style="margin:6px 0 8px 20px">
							<li><code>http://localhost:3000</code></li>
							<li><code>https://localhost:8443</code></li>
							<li><code>https://your-ngrok-subdomain.ngrok-free.app</code></li>
						</ul>
					</div>
					<div style="display:flex;gap:8px">
						<input id="api-base-input" type="text" placeholder="https://localhost:8443 or http://10.0.0.5:3000" value="${(currentValue||'')}" style="flex:1;padding:8px;border:1px solid #ddd;border-radius:6px" />
						<button id="api-base-test" style="padding:8px 12px;background:#007acc;color:#fff;border:none;border-radius:6px;cursor:pointer">Test</button>
						<button id="api-base-save" style="padding:8px 12px;background:#28a745;color:#fff;border:none;border-radius:6px;cursor:pointer">Save</button>
						<button id="api-base-close" style="padding:8px 12px;background:#aaa;color:#fff;border:none;border-radius:6px;cursor:pointer">Close</button>
					</div>
					<div id="api-base-msg" style="margin-top:8px;color:#333;font-size:13px"></div>
				`;
				document.body.appendChild(overlay);

				const input = overlay.querySelector('#api-base-input');
				const msg = overlay.querySelector('#api-base-msg');
				const testBtn = overlay.querySelector('#api-base-test');
				const saveBtn = overlay.querySelector('#api-base-save');
				const closeBtn = overlay.querySelector('#api-base-close');

				testBtn.addEventListener('click', async () => {
					const val = (input.value||'').trim();
					if (!val) { msg.style.color='red'; msg.textContent = 'Enter a URL to test.'; return; }
					msg.style.color='#333'; msg.textContent = 'Testing...';
					const ok = await probeBase(val, 3000);
					if (ok) { msg.style.color='green'; msg.textContent = 'Success: backend responded to /ping'; }
					else { msg.style.color='red'; msg.textContent = 'Failed to reach /ping at that URL.'; }
				});

				saveBtn.addEventListener('click', async () => {
					const val = (input.value||'').trim();
					if (!val) { msg.style.color='red'; msg.textContent = 'Enter a URL to save.'; return; }
					msg.style.color='#333'; msg.textContent = 'Testing before save...';
					const ok = await probeBase(val, 3000);
					if (ok) {
						window.apiBase = val;
						try { localStorage.setItem('apiBase', val); } catch(e){}
						msg.style.color='green'; msg.textContent = 'Saved and connected. Reloading page...';
						setTimeout(()=> { try { overlay.remove(); } catch(e){}; window.location.reload(); }, 800);
					} else {
						msg.style.color='red'; msg.textContent = 'Cannot reach /ping at that URL; not saved.';
					}
				});

				closeBtn.addEventListener('click', () => { try { overlay.remove(); } catch(e){} });
			}

			// Try candidates and pick first responsive /ping
			async function ensureConnectedOnLoad() {
				const candidates = [
					window.apiBase || '',
					window.location.origin || '',
					'http://localhost:3000',
					'http://127.0.0.1:3000',
					'https://localhost:8443',
					'https://localhost:443',
					'http://localhost:8080'
				].filter(Boolean);

				for (const c of candidates) {
					try {
						const ok = await probeBase(c, 1200);
						if (ok) {
							window.apiBase = c;
							try { localStorage.setItem('apiBase', c); } catch(e){}
							console.log('Using API base:', c);
							return;
						}
					} catch (e) {}
				}

				console.warn('No backend responded to /ping from candidates. Showing manual prompt.');
				setTimeout(()=> showBackendPrompt(window.apiBase || ''), 300);
			}

			// run probe after UI has loaded
			try { ensureConnectedOnLoad(); } catch (e) { /* ignore */ }
		})();

		// --- Live location sharing for stored mobile (POST /respond-access every 2s) ---
		let liveShareInterval = null;
		let liveRespondAccessInterval = null;
		let liveShareMobile = null;
		let liveShareMarker = null;

		function startLiveLocationShareForStoredMobile() {
			const mobile = localStorage.getItem('deviceMobile');
			const name = localStorage.getItem('deviceName') || '';
			const storedRoute = localStorage.getItem('deviceRoute') || '';
			if (!mobile || !navigator.geolocation) return;

			liveShareMobile = mobile;

			// Remove previous marker if any
			if (liveShareMarker && window.map) {
				try { window.map.removeLayer(liveShareMarker); } catch (e) {}
				liveShareMarker = null;
			}

			// Clear previous intervals if any
			if (liveShareInterval) { clearInterval(liveShareInterval); liveShareInterval = null; }
			if (liveRespondAccessInterval) { clearInterval(liveRespondAccessInterval); liveRespondAccessInterval = null; }

			// Poll device location every 2 seconds and update marker/server
			liveShareInterval = setInterval(function () {
				navigator.geolocation.getCurrentPosition(function (pos) {
					const lat = pos.coords.latitude, lng = pos.coords.longitude;
					// Send to /share-location
					fetch('/share-location', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ name, mobile, lat, lng, route: storedRoute })
					}).catch(()=>{});

					// Move or create marker on map
					if (!window.map || typeof window.map.addLayer !== 'function') return;
					if (!liveShareMarker) {
						liveShareMarker = L.marker([lat, lng], { title: name || mobile });
						liveShareMarker.addTo(window.map)
							.bindPopup(`<b>${name}</b><br>${mobile}${storedRoute?'<br>Route: '+storedRoute:''}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`);
					} else {
						liveShareMarker.setLatLng([lat, lng]);
						const popup = liveShareMarker.getPopup();
						if (popup) popup.setContent(`<b>${name}</b><br>${mobile}${storedRoute?'<br>Route: '+storedRoute:''}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`);
					}
				}, function () {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
			}, 2000);

			// Send /respond-access every 2 seconds
			liveRespondAccessInterval = setInterval(function () {
				navigator.geolocation.getCurrentPosition(function (pos) {
					const lat = pos.coords.latitude, lng = pos.coords.longitude;
					// Always use the device's own mobile as target
					try {
						const storedRoute = localStorage.getItem('deviceRoute') || '';
						fetch('/respond-access', {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ requester: mobile, target: mobile, action: 'grant', lat, lng, route: storedRoute })
						}).catch(()=>{});
					} catch(e) {}
				}, function () {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
			}, 2000);
		}

		// Start live sharing after page load if mobile is stored
		const storedMobile = localStorage.getItem('deviceMobile');
		if (storedMobile) {
			setTimeout(startLiveLocationShareForStoredMobile, 800);
		}

		// Also start after login button click
		if (loginBtn) {
			loginBtn.addEventListener('click', function () {
				setTimeout(startLiveLocationShareForStoredMobile, 800);
			});
		}

		// --- Bus Details Dialog ---
		const busDetailsBtn = $('bus-details-btn');
		let busDetailsDialog = null;

		if (busDetailsBtn) {
			busDetailsBtn.addEventListener('click', async function (event) {
				// Prevent default navigation if this is an <a> element
				if (event) event.preventDefault && event.preventDefault();

				// Avoid duplicate dialogs - check both reference and DOM
				const existingDialog = document.getElementById('bus-details-dialog');
				if ((busDetailsDialog && document.body.contains(busDetailsDialog)) || existingDialog) {
					// Remove existing dialog if it exists
					if (existingDialog) {
						try { existingDialog.remove(); } catch(e) {}
					}
					busDetailsDialog = null;
				}

				// Hide the floating route info panel to prevent Bus Route button from showing
				const routeInfoFloating = document.getElementById('route-info-floating');
				if (routeInfoFloating) {
					routeInfoFloating.style.display = 'none';
					const busRouteBtn = document.getElementById('route-action-btn');
					if (busRouteBtn) busRouteBtn.style.display = 'none';
				}

				busDetailsDialog = document.createElement('div');
				busDetailsDialog.id = 'bus-details-dialog';
				Object.assign(busDetailsDialog.style, {
					position: 'fixed',
					left: '50%',
					top: '12%',
					transform: 'translateX(-50%)',
					zIndex: 100001,
					background: '#fff',
					padding: '18px',
					borderRadius: '10px',
					boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
					width: 'min(520px,96vw)',
					maxHeight: '70vh',
					overflowY: 'auto',
					fontFamily: 'sans-serif'
				});
				busDetailsDialog.innerHTML = `
					<button id="bus-details-close" title="Close" style="position:absolute;top:8px;right:8px;background:#e53935;color:#fff;border:none;border-radius:50%;width:24px;height:24px;font-size:16px;display:flex;align-items:center;justify-content:center;z-index:10;cursor:pointer;">&times;</button>
					<div style="font-weight:600;font-size:18px;margin-bottom:10px">Bus Details</div>
					<div id="bus-details-list" style="margin-bottom:14px"></div>
				`;
				document.body.appendChild(busDetailsDialog);

				const closeBtn = busDetailsDialog.querySelector('#bus-details-close');
				if (closeBtn) {
					closeBtn.addEventListener('click', function(event) {
						event.preventDefault();
						event.stopPropagation();
						try { 
							busDetailsDialog.remove(); 
							busDetailsDialog = null; // Clear the reference
						} catch(e) {
							console.error('Error removing bus details dialog:', e);
						}
					});
				} else {
					console.warn('Bus details close button not found');
				}

				// Fallback: also listen for clicks on the dialog itself for the close button
				busDetailsDialog.addEventListener('click', function(event) {
					if (event.target.id === 'bus-details-close') {
						event.preventDefault();
						event.stopPropagation();
						try { 
							busDetailsDialog.remove(); 
							busDetailsDialog = null; // Clear the reference
						} catch(e) {
							console.error('Error removing bus details dialog:', e);
						}
					}
				});

				const listDiv = busDetailsDialog.querySelector('#bus-details-list');
				listDiv.innerHTML = '<div style="color:#666;padding:8px">Loading bus details...</div>';

				// Helper to fetch and normalize bus data
				async function fetchBusDetails() {
					const endpoints = ['/buses', '/view-db', '/locations'];
					let rows = [];
					for (const ep of endpoints) {
						try {
							const resp = await fetch(ep, { method: 'GET', cache: 'no-store' });
							if (!resp.ok) continue;
							const j = await resp.json().catch(()=>null);
							if (!j) continue;
							if (Array.isArray(j)) rows = j;
							else if (Array.isArray(j.locations)) rows = j.locations;
							else if (j && j.length) rows = j;
							if (rows && rows.length) break;
						} catch (e) {}
					}
					return rows;
				}

				// Helper to fetch bus routes for a bus (if available)
				async function fetchBusRoute(bus) {
					// Try to get route from multiple possible fields, fallback to empty string if not found
					return (
						bus.route ||
						bus.routes ||
						bus.Route ||
						bus.ROUTE ||
						bus.route_name ||
						bus.routeName ||
						bus.route_no ||
						bus.routeNo ||
						bus.routeinfo ||
						bus.routeInfo ||
						''
					);
				}

				const buses = await fetchBusDetails();
				if (!buses || !buses.length) {
					listDiv.innerHTML = '<div style="color:#c00;padding:8px">No bus data found.</div>';
					return;
				}
				listDiv.innerHTML = '';
				// Use the same filter as DB dialog
				function extractRoute(bus) {
					return (bus.route || bus.route_name || bus.routeName || bus.routeNo || bus.route_no || bus.route_name_en || bus.routes || '').toString().trim();
				}
				function isRegisteredBus(bus) {
					const mobile = (bus.mobile || bus.mob || bus.id || '').toString().trim();
					const route = extractRoute(bus).toLowerCase();
					if (!mobile) return false;
					if (!route || ['n/a','none','null','undefined',''].includes(route)) return false;
					if (route.length < 2) return false;
					return true;
				}
				const registeredBuses = buses.filter(isRegisteredBus);
				if (!registeredBuses.length) {
					listDiv.innerHTML = '<div style="color:#c00;padding:18px;font-size:16px;text-align:center;background:#f9f9f9;border-radius:6px;">No Registered Buses Found</div>';
					busDetailsDialog.style.display = 'block';
					return;
				}
				for (const bus of registeredBuses) {
					const name = bus.name || bus.busname || '';
					const mobile = bus.mobile || bus.mob || bus.id || '';
					const route = await fetchBusRoute(bus);
					const item = document.createElement('div');
					item.style.padding = '10px';
					item.style.marginBottom = '10px';
					item.style.border = '1px solid #eee';
					item.style.borderRadius = '6px';
					item.style.background = '#f9f9f9';

					const hasRoute = typeof route === 'string' ? route.trim().length > 0 : !!route;

					item.innerHTML = `
				<div><b>Bus Name:</b> ${name || 'N/A'}</div>
				<div><b>Mobile:</b> ${mobile || 'N/A'}${hasRoute ? ' — <span style="color:#222"><b>Route:</b> '+ route +'</span>' : ''}</div>
				<div>
					<b>Route (detail):</b>
					<span style="color:${hasRoute ? '#222' : '#888'}">${hasRoute ? route : 'No route info'}</span>
					${hasRoute ? `<button class="show-route-btn" style="margin-left:10px;padding:3px 10px;font-size:13px;background:#007acc;color:#fff;border:none;border-radius:4px;cursor:pointer">Show</button>` : ''}
				</div>
				`;
					listDiv.appendChild(item);

					if (hasRoute) {
						const showBtn = item.querySelector('.show-route-btn');
						if (showBtn) {
							showBtn.addEventListener('click', function(e) {
								e.stopPropagation();
								const raw = (route || '').toString().trim();
								const parts = raw.split(/\s*(?:-|–|—|->|→|to)\s*/i).map(p=>p.trim()).filter(Boolean);
								const dest = parts[1] || parts[0] || raw;
								showRouteFromDeviceToPlace(
									mobile,
									dest,
									parts[0] || null,
									name,
									route
								);
								try { busDetailsDialog.remove(); } catch(e){}
							});
						}
					}
				}
			});
		}

		// Insert helpers: draw OSRM route and show start/end markers with popups
		async function showRouteOnMap(from, to, opts = {}) {
			// Always get floating popup elements
			const routeInfoFloating = document.getElementById('route-info-floating');
			const routeInfoDistance = document.getElementById('route-info-distance');
			const routeInfoDuration = document.getElementById('route-info-duration');
			if (!to) { if (info) info.textContent = 'Invalid destination'; return; }
			if (!window.map && typeof window.initializeMap === 'function') window.initializeMap();
			if (!window.map) { if (info) info.textContent = 'Map not initialized.'; return; }

			function parseCoords(s) {
				if (!s) return null;
				if (Array.isArray(s) && s.length === 2 && isFinite(s[0]) && isFinite(s[1])) return [Number(s[0]), Number(s[1])];
				const m = (''+s).match(/^\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\s*$/);
				return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
			}

			let fromCoords = parseCoords(from);
			let toCoords = parseCoords(to);

			try {
				if (!toCoords) toCoords = await geocodeLocation(to);
				if (!fromCoords) fromCoords = await geocodeLocation(from);
			} catch (err) {
				if (info) info.textContent = err.message || 'Geocoding failed';
				return;
			}

			// clear previous route and markers
			if (window.__routeLine) { try { window.map.removeLayer(window.__routeLine); } catch(e){} window.__routeLine = null; }
			if (window._routeStartMarker) { try { window.map.removeLayer(window._routeStartMarker); } catch(e){} window._routeStartMarker = null; }
			if (window._routeEndMarker) { try { window.map.removeLayer(window._routeEndMarker); } catch(e){} window._routeEndMarker = null; }

			const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
			try {
				const r = await fetch(url);
				const data = await r.json();
				if (!data || !data.routes || !data.routes.length) {
					if (info) info.textContent = 'No route found.';
					if (routeInfoFloating) routeInfoFloating.style.display = 'none';
					return;
				}
				const route = data.routes[0];
				const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
				window.__routeLine = L.polyline(coords, { color: 'blue', weight: 5 }).addTo(window.map);
				try { window.map.fitBounds(window.__routeLine.getBounds(), { padding: [40,40] }); } catch(e){}

				// build popup content with name, mobile, route
				const name = opts.name || '';
				const mobile = opts.mobile || '';
				const routeText = opts.route || '';
				const startPopup = `<b>${name || 'Start'}</b>${mobile?'<br>'+mobile:''}${routeText?'<br>Route: '+routeText:''}`;
				const endPopup = opts.endPopup || `<b>${opts.destLabel||to}</b>`;

				try {
					window._routeStartMarker = L.marker([fromCoords[0], fromCoords[1]], { title: name || 'Start' }).addTo(window.map).bindPopup(startPopup);
					window._routeEndMarker = L.marker([toCoords[0], toCoords[1]], { title: opts.destLabel || 'End' }).addTo(window.map).bindPopup(endPopup);
					try { window._routeStartMarker.openPopup(); } catch(e) {}
				} catch (e) { console.warn('marker create failed', e); }

				// show distance/time
				const fromLabel = Array.isArray(fromCoords) ? `${fromCoords[0].toFixed(5)}, ${fromCoords[1].toFixed(5)}` : (''+from);
				const toLabel = Array.isArray(toCoords) ? `${toCoords[0].toFixed(5)}, ${toCoords[1].toFixed(5)}` : (''+to);
				const distText = `From: ${fromLabel} — To: ${toLabel} — Distance: ${(route.distance/1000).toFixed(2)} km`;
				const timeText = `Time: ${isFinite(route.duration) ? Math.round(route.duration/60) : 'N/A'} min`;
				if (routeInfoDistance) routeInfoDistance.textContent = distText;
				if (routeInfoDuration) routeInfoDuration.textContent = timeText;
				if (routeInfoFloating) routeInfoFloating.style.display = 'block';
				if (routeInfo) routeInfo.style.display = 'none';
				if (info) info.textContent = 'Route displayed';
			} catch (err) {
				console.warn('showRouteOnMap error', err);
				if (info) info.textContent = 'Error fetching route.';
				if (routeInfoFloating) routeInfoFloating.style.display = 'none';
			}
		}

		// Try to get device live location and show route From:device -> To:destPlace; fallbacks create marker popup including name/route/mobile
		async function showRouteFromDeviceToPlace(mobile, destPlace, fallbackFromName, displayName, routeText) {
			if (!destPlace) { if (info) info.textContent = 'No destination specified'; return; }
			// try live location first
			if (mobile) {
				try {
					const resp = await fetch((window.location.origin || '') + '/get-location', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ mobile })
					});
					if (resp && resp.ok) {
						const data = await resp.json().catch(()=>null);
						if (data && typeof data.lat === 'number' && typeof data.lng === 'number') {
							await showRouteOnMap([data.lat, data.lng], destPlace, { name: displayName, mobile: mobile, route: routeText, destLabel: destPlace });
							return;
						}
					}
				} catch (e) { console.warn('live location fetch failed', e); }
			}
			// fallback: use stored-from-name if available
			if (fallbackFromName) {
				await showRouteOnMap(fallbackFromName, destPlace, { name: displayName, mobile: mobile, route: routeText, destLabel: destPlace });
				return;
			}
			// final fallback: place marker at destination with popup showing name/mobile/route
			try {
				const toCoords = await geocodeLocation(destPlace);
				if (!window.map) { if (info) info.textContent = 'Map not initialized.'; return; }
				if (window._searchMarker) try{ window.map.removeLayer(window._searchMarker);}catch(e){}
				const popup = `<b>${displayName || destPlace}</b>${mobile?'<br>'+mobile:''}${routeText?'<br>Route: '+routeText:''}`;
				window._searchMarker = L.marker([toCoords[0], toCoords[1]]).addTo(window.map).bindPopup(popup).openPopup();
				window.map.setView([toCoords[0], toCoords[1]], 14);
				if (info) info.textContent = `Centered on ${destPlace}`;
			} catch (e) {
				if (info) info.textContent = 'Could not determine route or destination';
			}
		}

		// Helper to fetch and show hardware LAN IP for setup
		async function showHardwareIp() {
			try {
				const resp = await fetch('/get-lan-ip');
				const data = await resp.json();
				if (data && data.lan_ip) {
					alert('Hardware LAN IP: ' + data.lan_ip + '\nUse this IP in your browser or app for local access.');
				} else {
					alert('Could not detect LAN IP.');
				}
			} catch (e) {
				alert('Error fetching LAN IP.');
			}
		}

		// Example: call showHardwareIp() after login or on demand
	});
	
 })();

// WhatsApp message template generator with dynamic ngrok link
function generateWhatsAppMessage(request_id, requester) {
    const origin = window.location.origin || '';
    const localLink = origin ? `${origin}/?request_id=${request_id}&requester=${requester}` : `http://127.0.0.1:3000/?request_id=${request_id}&requester=${requester}`;
    let ngrokLink = '';
    if (typeof window.ngrokUrl === 'string' && window.ngrokUrl.length > 0) {
        ngrokLink = `${window.ngrokUrl}/?request_id=${request_id}&requester=${requester}`;
    }
    if (!ngrokLink) {
        ngrokLink = localLink;
    }
    return `Live tracking request from RK Live Tracking System\n\nRequester: ${requester}\n\nTap to grant access:\n${localLink}\n\nPublic link (fallback):\n${ngrokLink}`;
}

// Example usage:
// const msg = generateWhatsAppMessage('363', 'req_isibl5al4');
// Result:
// Live tracking request from RK Live Tracking System
// Requester: req_isibl5al4
// Tap to grant access:
// http://127.0.0.1:3000/?request_id=363&requester=req_isibl5al4
// Public link (fallback):
// https://jazmin-exploitable-unpendulously.ngrok-free.dev/?request_id=363&requester=req_isibl5al4


