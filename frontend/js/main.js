// js/main.js - Full Stack Logic with Leaflet

const API_BASE = 'http://localhost:8080/api';

document.addEventListener('DOMContentLoaded', async () => {

  // Auth Check
  const sessionUser = sessionStorage.getItem('triride_user');
  if (!sessionUser) {
    window.location.href = 'login.html';
    return;
  }
  const user = JSON.parse(sessionUser);
  document.getElementById('user-display').textContent = `Hi, ${user.name}`;
  document.getElementById('btn-logout').style.display = 'inline-block';
  document.getElementById('btn-logout').addEventListener('click', () => {
    sessionStorage.removeItem('triride_user');
    window.location.href = 'login.html';
  });

  // --- Leaflet Map Init ---
  // Coordinates for Chennai
  const map = L.map('map-container', { zoomControl: false }).setView([12.9249, 80.1000], 12);
  
  // Custom minimal/grey tile layer (OpenStreetMap based)
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  const locCoords = {
    "Tambaram": [12.9249, 80.1000],
    "Perungalathur": [12.9048, 80.0891],
    "Vandalur": [12.8930, 80.0760],
    "Kilambakkam Bus Stand": [12.8800, 80.0650],
    "Crescent College Vandalur": [12.8752, 80.0827]
  };

  const markers = {};
  
  // Draw points
  for (const [name, coords] of Object.entries(locCoords)) {
    const icon = L.divIcon({
      className: 'custom-leaflet-marker',
      html: `<div style="background:#FFD700; width:16px; height:16px; border-radius:50%; border:3px solid #000; box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>`,
      iconSize: [16, 16]
    });
    markers[name] = L.marker(coords, { icon }).addTo(map).bindPopup(`<b>${name}</b>`);
  }

  // --- Fetch Drivers from Backend ---
  let nearbyDrivers = [];
  try {
    const res = await fetch(`${API_BASE}/drivers/nearby`);
    if(res.ok) {
      nearbyDrivers = await res.json();
    }
  } catch(e) {
    console.error("Could not fetch drivers:", e);
  }

  // UI Elements
  const pickupInput = document.getElementById('pickup-input');
  const dropInput = document.getElementById('drop-input');
  const pickupSuggestions = document.getElementById('pickup-suggestions');
  const dropSuggestions = document.getElementById('drop-suggestions');
  const swapBtn = document.getElementById('swap-btn');
  const rideSelection = document.getElementById('ride-selection');
  const confirmBtn = document.getElementById('confirm-btn');
  
  let state = {
    pickup: null,
    drop: null,
    distanceKm: 0,
    selectedRide: 'Auto',
    routeLine: null
  };

  // Autocomplete Logic
  const locationsList = Object.keys(locCoords);
  function renderSuggestions(val, listElement, inputElement, stateKey) {
    listElement.innerHTML = '';
    const filtered = locationsList.filter(loc => loc.toLowerCase().includes(val.toLowerCase()));
    
    if (filtered.length === 0) {
      listElement.innerHTML = `<div class="suggestion-item">No matches found</div>`;
      return;
    }
    
    filtered.forEach(loc => {
      const div = document.createElement('div');
      div.className = 'suggestion-item';
      div.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${loc}`;
      div.addEventListener('click', () => {
        inputElement.value = loc;
        state[stateKey] = loc;
        listElement.classList.remove('active');
        checkFormReady();
      });
      listElement.appendChild(div);
    });
  }

  pickupInput.addEventListener('input', (e) => renderSuggestions(e.target.value, pickupSuggestions, pickupInput, 'pickup'));
  dropInput.addEventListener('input', (e) => renderSuggestions(e.target.value, dropSuggestions, dropInput, 'drop'));
  pickupInput.addEventListener('focus', () => pickupSuggestions.classList.add('active'));
  dropInput.addEventListener('focus', () => dropSuggestions.classList.add('active'));
  
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#pickup-group')) pickupSuggestions.classList.remove('active');
    if (!e.target.closest('#drop-group')) dropSuggestions.classList.remove('active');
  });

  swapBtn.addEventListener('click', () => {
    const temp = pickupInput.value;
    pickupInput.value = dropInput.value;
    dropInput.value = temp;
    state.pickup = pickupInput.value;
    state.drop = dropInput.value;
    checkFormReady();
  });

  function checkFormReady() {
    if (state.pickup && state.drop && locCoords[state.pickup] && locCoords[state.drop]) {
      rideSelection.style.display = 'block';
      drawRoute();
      calculateDistAndFares();
    } else {
      rideSelection.style.display = 'none';
      if(state.routeLine) map.removeLayer(state.routeLine);
    }
  }

  function drawRoute() {
    if(state.routeLine) map.removeLayer(state.routeLine);
    
    const latlngs = [ locCoords[state.pickup], locCoords[state.drop] ];
    state.routeLine = L.polyline(latlngs, { color: '#1a1a1a', weight: 4, dashArray: '10, 10' }).addTo(map);
    map.fitBounds(state.routeLine.getBounds(), { padding: [100, 100] });
  }

  function calculateDistAndFares() {
    const p1 = L.latLng(locCoords[state.pickup]);
    const p2 = L.latLng(locCoords[state.drop]);
    const dist = (p1.distanceTo(p2) / 1000).toFixed(1); // meters to km
    state.distanceKm = Math.max(parseFloat(dist), 2.5); // Ensure min distance
    
    // Assign fake ETAs based on fetched driver array
    const types = ['Bike', 'Auto', 'Car'];
    types.forEach(t => {
      const exists = nearbyDrivers.some(d => d.vehicleType.toLowerCase() === t.toLowerCase());
      const eta = exists ? Math.floor(Math.random() * 4) + 1 : Math.floor(Math.random() * 8) + 3;
      document.getElementById(`eta-${t}`).textContent = `${eta} min away`;
    });

    document.getElementById('dist-km').textContent = state.distanceKm;

    document.querySelectorAll('.ride-card').forEach(card => {
      const base = parseFloat(card.dataset.base);
      const perKm = parseFloat(card.dataset.perkm);
      const total = Math.round(base + (state.distanceKm * perKm));
      document.getElementById(`price-${card.dataset.type}`).textContent = `₹${total}`;
      
      card.dataset.calcTotal = total;
      card.dataset.calcBase = base;
      card.dataset.calcDistCharge = Math.round(state.distanceKm * perKm);
    });
    
    updateSummary();
  }

  const rideCards = document.querySelectorAll('.ride-card');
  rideCards.forEach(card => {
    card.addEventListener('click', () => {
      rideCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.selectedRide = card.dataset.type;
      document.getElementById('btn-ride-name').textContent = state.selectedRide;
      updateSummary();
    });
  });

  function updateSummary() {
    const sel = document.querySelector('.ride-card.selected');
    if(!sel) return;
    document.getElementById('breakdown-base').textContent = `₹${sel.dataset.calcBase}`;
    document.getElementById('breakdown-dist').textContent = `₹${sel.dataset.calcDistCharge}`;
    document.getElementById('total-fare').textContent = `₹${sel.dataset.calcTotal}`;
  }

  // Submitting to Backend
  confirmBtn.addEventListener('click', async () => {
    confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Booking internally...';
    confirmBtn.disabled = true;

    const sel = document.querySelector('.ride-card.selected');
    
    // Try to find a matching driver id
    let matchedDriver = nearbyDrivers.find(d => d.vehicleType.toLowerCase() === state.selectedRide.toLowerCase());
    const dId = matchedDriver ? matchedDriver.id : 1; // Fallback driver ID

    const payload = {
      userId: user.id || 1,
      driverId: dId,
      pickupLocation: state.pickup,
      dropLocation: state.drop,
      fare: parseFloat(sel.dataset.calcTotal),
      rideType: state.selectedRide
    };

    try {
      const resp = await fetch(`${API_BASE}/bookings/bookRide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(resp.ok){
        const booking = await resp.json();
        // Save to pass to confirmation page securely
        sessionStorage.setItem('triride_booking_ref', JSON.stringify({
          bookingId: booking.id,
          driverId: dId,
          ...payload
        }));
        window.location.href = 'confirmation.html';
      }
    } catch (err) {
      alert("Backend error. Make sure Spring Boot is running on port 8080.");
      confirmBtn.innerHTML = `Book ${state.selectedRide}`;
      confirmBtn.disabled = false;
    }
  });
});
