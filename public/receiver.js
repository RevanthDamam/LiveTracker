const socket = io();

// Extract session ID from URL
const pathParts = window.location.pathname.split('/');
const sessionId = pathParts[pathParts.length - 1];

// Join session as receiver
socket.emit('join-receiver', sessionId);

// Initialize Map
const map = L.map('map').setView([0, 0], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

let marker = null;
const statusPanel = document.getElementById('statusPanel');

// Listen for location updates
socket.on('location-updated', (data) => {
    const { lat, lng } = data;
    
    if (!marker) {
        // First update received
        map.setView([lat, lng], 16);
        marker = L.marker([lat, lng]).addTo(map);
        marker.bindPopup("Sender's Live Location").openPopup();
        statusPanel.textContent = "Receiving live location updates...";
        statusPanel.style.backgroundColor = "#e8f8f5";
        statusPanel.style.color = "#16a085";
    } else {
        // Update existing marker
        marker.setLatLng([lat, lng]);
        map.setView([lat, lng]);
    }
});
