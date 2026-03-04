const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from the public folder
app.use(express.static(path.join(__dirname, 'public')));

// Store active tracking sessions
const sessions = new Set();

// Create a new tracking session
app.get('/create-session', (req, res) => {
    const sessionId = uuidv4();
    sessions.add(sessionId);
    res.json({ sessionId });
});

// Serve the sender page
app.get('/share/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sender.html'));
});

// Serve the receiver page (tracking link)
app.get('/track/:id', (req, res) => {
    // If we wanted to validate session existence here:
    // if (!sessions.has(req.params.id)) return res.status(404).send('Session not found');
    res.sendFile(path.join(__dirname, 'public', 'receiver.html'));
});

// Socket.io for real-time location updates
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Sender joins their specific session room
    socket.on('join-sender', (sessionId) => {
        socket.join(sessionId);
        console.log(`Sender joined session: ${sessionId}`);
    });

    // Receiver joins the specific session room
    socket.on('join-receiver', (sessionId) => {
        socket.join(sessionId);
        console.log(`Receiver joined session: ${sessionId}`);
    });

    // Handle location updates from sender
    socket.on('update-location', (data) => {
        const { sessionId, lat, lng } = data;
        // Broadcast to receivers in the same session
        socket.to(sessionId).emit('location-updated', { lat, lng });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});