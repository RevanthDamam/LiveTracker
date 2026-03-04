const socket = io();

// Extract session ID from the URL
const pathParts = window.location.pathname.split('/');
const sessionId = pathParts[pathParts.length - 1];

// Generate tracking link
const trackingUrl = `${window.location.origin}/track/${sessionId}`;
document.getElementById('shareLink').textContent = trackingUrl;

// Copy button functionality
document.getElementById('copyBtn').addEventListener('click', () => {
    navigator.clipboard.writeText(trackingUrl).then(() => {
        alert('Tracking link copied to clipboard!');
    });
});

// Join the socket session
socket.emit('join-sender', sessionId);

// Initialize Map
const map = L.map('map').setView([0, 0], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

let marker = null;

// Setup Geolocation
if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser');
} else {
    // Request initial position
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            map.setView([lat, lng], 16);
            marker = L.marker([lat, lng]).addTo(map);
            marker.bindPopup("You are here").openPopup();
            
            // Send initial location
            socket.emit('update-location', { sessionId, lat, lng });
        },
        (error) => {
            alert('Unable to retrieve your location. Make sure you granted permissions.');
        },
        { enableHighAccuracy: true }
    );

    // Continuously watch position
    navigator.geolocation.watchPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            if (marker) {
                marker.setLatLng([lat, lng]);
            }
            map.setView([lat, lng]);

            // Send updated location to server
            socket.emit('update-location', { sessionId, lat, lng });
        },
        (error) => {
            console.error('Error getting location', error);
        },
        { 
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 5000 
        }
    );
    
    // As requested, also run an interval to send every 3 seconds explicitly
    // watchPosition triggers when movement happens. If we want forced 3s updates:
    setInterval(() => {
        navigator.geolocation.getCurrentPosition((pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            socket.emit('update-location', { sessionId, lat, lng });
        });
    }, 3000);
}
