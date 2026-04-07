// js/confirmation.js - Logic for backend polling & UI manipulation

const API_BASE = 'http://localhost:8080/api';

document.addEventListener('DOMContentLoaded', async () => {

  const dataStr = sessionStorage.getItem('triride_booking_ref');
  if (!dataStr) {
    window.location.href = 'index.html';
    return;
  }

  const tripData = JSON.parse(dataStr);

  // 1. Fetch exact driver data based on saved driverId
  let assignedDriver = null;
  try {
    const res = await fetch(`${API_BASE}/drivers/nearby`);
    const drivers = await res.json();
    assignedDriver = drivers.find(d => d.id === tripData.driverId) || drivers[0];
  } catch (e) {
    console.error(e);
    alert("Backend connection failed.");
  }

  // 2. Simulate "Searching Driver" animation delay
  setTimeout(() => {
    document.getElementById('searching-overlay').style.display = 'none';
    populateUI();
    startEtaTimer();
  }, 2500);

  function populateUI() {
    // Booking Metadata
    document.getElementById('display-id').textContent = tripData.bookingId;
    document.getElementById('display-pickup').textContent = tripData.pickupLocation;
    document.getElementById('display-drop').textContent = tripData.dropLocation;
    document.getElementById('display-type').textContent = tripData.rideType;
    document.getElementById('display-fare').textContent = tripData.fare;

    // Driver Data Binding
    if (assignedDriver) {
      document.getElementById('driver-name').textContent = assignedDriver.name;
      document.getElementById('driver-avatar').style.backgroundImage = `url('${assignedDriver.photoUrl}')`;
      document.getElementById('driver-rating').textContent = assignedDriver.rating;
      document.getElementById('driver-rides').textContent = assignedDriver.totalRides;
      document.getElementById('driver-plate').textContent = assignedDriver.vehicleNumber;
    }
  }

  // 3. ETA Timer Logic
  let totalSeconds = 120; // 2 minutes visual simulation
  const originalDuration = 120;
  let timerInterval;

  function startEtaTimer() {
    const etaElement = document.getElementById('eta-timer');
    const barElement = document.getElementById('eta-progress');

    timerInterval = setInterval(() => {
      if (totalSeconds <= 0) {
        clearInterval(timerInterval);
        etaElement.textContent = "Arrived";
        barElement.style.width = "100%";
        alert("Your driver has arrived! Check outside.");
        updateBackendStatus();
        return;
      }

      const m = Math.floor(totalSeconds / 60);
      const s = totalSeconds % 60;
      etaElement.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

      const pct = ((originalDuration - totalSeconds) / originalDuration) * 100;
      barElement.style.width = `${pct}%`;

      totalSeconds--;
    }, 1000);
  }

  // 4. Update Backend when Ride is Complete/Arrived
  async function updateBackendStatus() {
    // Simulate updating API status
    // fetch(`${API_BASE}/bookings/status/${tripData.bookingId}`, { method: 'PUT' });
    console.log("Notifying backend: Ride arrived.");
  }

  // 5. Cancel Logic
  document.getElementById('btn-cancel').addEventListener('click', async () => {
    if (confirm("Cancel this ride? A fee may apply.")) {
      const cancelBtn = document.getElementById('btn-cancel');
      cancelBtn.disabled = true;
      cancelBtn.textContent = "Cancelling...";

      try {
        // Send cancellation to DB
        await fetch(`${API_BASE}/bookings/cancel/${tripData.bookingId}`, { method: 'PUT' });
      } catch (e) {
        console.error("Local mock cancellation mode triggered.");
      }

      sessionStorage.removeItem('triride_booking_ref');
      clearInterval(timerInterval);

      // Show success message inside the button
      cancelBtn.style.color = "var(--text)";
      cancelBtn.style.borderColor = "var(--text)";
      cancelBtn.innerHTML = '<i class="fa-solid fa-check"></i> Ride Cancelled Successfully';

      // Delay 2 seconds before redirecting
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 2000);
    }
  });

});
