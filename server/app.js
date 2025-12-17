const express = require('express');
const http = require('http');
const cors =require('cors');
const socketio = require('socket.io');

const app = express();

const server = http.createServer(app);
const io = socketio(server, {
    cors: {
        origin: "*"
    }
});

// Track which socket belongs to which user and keep counts to handle multi-tab
const socketUserMap = new Map(); // socket.id -> username
const userCounts = new Map(); // username -> connection count

// Simple token bucket rate limiting per user + FIFO queue for deferred messages
const RATE_CAPACITY = 5;            // burst tokens
const RATE_REFILL_PER_SEC = 2;      // tokens added per second
const MAX_QUEUE = 10;               // max queued messages per user before drop
const rateBuckets = new Map();      // username -> { tokens, last }
const pendingQueues = new Map();    // username -> [{ sender, message }]

const broadcastOnlineUsers = () => {
    io.emit("online-users", Array.from(userCounts.keys()));
};

const nowMs = () => Date.now();

const refillBucket = (username) => {
    const bucket = rateBuckets.get(username) || { tokens: RATE_CAPACITY, last: nowMs() };
    const current = nowMs();
    const elapsed = (current - bucket.last) / 1000;
    const added = elapsed * RATE_REFILL_PER_SEC;
    bucket.tokens = Math.min(RATE_CAPACITY, bucket.tokens + added);
    bucket.last = current;
    rateBuckets.set(username, bucket);
    return bucket.tokens;
};

const enqueuePending = (username, payload, socket) => {
    const queue = pendingQueues.get(username) || [];
    if (queue.length >= MAX_QUEUE) {
        queue.shift(); // drop oldest to make room
        socket.emit('rate-limit', { message: 'Messages throttled; oldest dropped.' });
    }
    queue.push(payload);
    pendingQueues.set(username, queue);
};

const flushQueueForUser = (username) => {
    const queue = pendingQueues.get(username);
    if (!queue || queue.length === 0) return;

    refillBucket(username);
    let bucket = rateBuckets.get(username);

    while (queue.length > 0 && bucket.tokens >= 1) {
        const payload = queue.shift();
        bucket.tokens -= 1;
        io.emit('chat', payload);
    }

    if (queue.length === 0) {
        pendingQueues.delete(username);
    } else {
        pendingQueues.set(username, queue);
    }

    rateBuckets.set(username, bucket);
};

io.on("connection", (socket) => {
    console.log('New client connected');

    socket.on("join", (username) => {
        const name = typeof username === 'string' ? username.trim() : '';
        if (!name) return;

        socketUserMap.set(socket.id, name);
        userCounts.set(name, (userCounts.get(name) || 0) + 1);
        broadcastOnlineUsers();
    });

    socket.on("chat", (data) => {
        const username = socketUserMap.get(socket.id) || (data && data.sender);
        if (!username) return;

        const payload = { sender: username, message: data?.message ?? '' };

        refillBucket(username);
        const bucket = rateBuckets.get(username);

        if (bucket.tokens >= 1) {
            bucket.tokens -= 1;
            rateBuckets.set(username, bucket);
            io.emit("chat", payload);
        } else {
            enqueuePending(username, payload, socket);
        }
    });

    socket.on("voice-note", (data) => {
        const username = socketUserMap.get(socket.id) || (data && data.sender);
        if (!username) return;

        const audioUrl = typeof data?.audioUrl === 'string' ? data.audioUrl : null;
        if (!audioUrl) return;

        const payload = {
            sender: username,
            audioUrl,
            mimeType: data?.mimeType || 'audio/webm',
            duration: data?.duration || null,
            timestamp: data?.timestamp || null,
            type: 'voice'
        };

        io.emit("voice-note", payload);
    });

    socket.on("image", (data) => {
        const username = socketUserMap.get(socket.id) || (data && data.sender);
        if (!username) return;

        const imageUrl = typeof data?.imageUrl === 'string' ? data.imageUrl : null;
        if (!imageUrl) return;

        // Basic guard against oversized payloads (~2.5MB in base64 length)
        if (imageUrl.length > 3_300_000) {
            socket.emit('rate-limit', { message: 'Image too large (max ~2MB).' });
            return;
        }

        const payload = {
            sender: username,
            imageUrl,
            mimeType: data?.mimeType || 'image/png',
            name: data?.name || 'image',
            timestamp: data?.timestamp || null,
            type: 'image'
        };

        io.emit("image", payload);
    });

    socket.on("disconnect", () => {
        const name = socketUserMap.get(socket.id);
        socketUserMap.delete(socket.id);

        if (name) {
            const count = (userCounts.get(name) || 1) - 1;
            if (count <= 0) {
                userCounts.delete(name);
            } else {
                userCounts.set(name, count);
            }
            broadcastOnlineUsers();
        }

        // Clean up queues/buckets if user fully offline
        if (!userCounts.has(name)) {
            pendingQueues.delete(name);
            rateBuckets.delete(name);
        }

        console.log('Client disconnected');
    });
});

// Periodically try to drain pending queues after refills
setInterval(() => {
    for (const username of pendingQueues.keys()) {
        flushQueueForUser(username);
    }
}, 300);

server.listen(5001, () => {
    console.log('Server listening on port 5001');
});