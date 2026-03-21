/**
 * tests/signaling.test.js
 *
 * Integration test suite for the Socket.io signaling module and session REST endpoints.
 *
 * Strategy:
 *  - Mongoose + User/Session models are mocked — no real MongoDB required.
 *  - REST tests use supertest directly against the Express app (no HTTP server needed).
 *  - Socket tests spin up their own isolated HTTP + Socket.io server on port 0.
 *
 * Run: npm test -- --testPathPattern=signaling --forceExit
 */

'use strict';

process.env.NODE_ENV   = 'test';
process.env.MONGO_URI  = 'mongodb://localhost:27017/test_placeholder';
process.env.JWT_SECRET = 'test_jwt_secret_signaling_suite';
process.env.PORT       = '0';

// ── Silence logger ────────────────────────────────────────────────────────────
jest.mock('../utils/logger', () => ({
    info:  jest.fn(),
    warn:  jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
}));

// ── Mock Mongoose connect + db module ─────────────────────────────────────────
jest.mock('../config/db', () => jest.fn().mockResolvedValue(undefined));

// ── Mock Session model ────────────────────────────────────────────────────────
jest.mock('../models/Session');
const Session = require('../models/Session');

// ── Mock User model (protect middleware does User.findById) ───────────────────
jest.mock('../models/User');
const User = require('../models/User');

// ── Imports ───────────────────────────────────────────────────────────────────
const http               = require('http');
const { Server: SIO }    = require('socket.io');
const { io: ioc }        = require('socket.io-client');
const request            = require('supertest');
const jwt                = require('jsonwebtoken');
const mongoose           = require('mongoose');
const app                = require('../src/app');

// =============================================================================
// Shared test data
// =============================================================================
const HOST_USER_ID  = new mongoose.Types.ObjectId().toString();
const OTHER_USER_ID = new mongoose.Types.ObjectId().toString();
const HOST_KEY      = 'ABC123';

function makeToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function makeMockSession(overrides = {}) {
    const base = {
        _id:             new mongoose.Types.ObjectId(),
        hostKey:         HOST_KEY,
        host:            HOST_USER_ID,
        status:          'waiting',
        allowInput:      false,
        allowFileAccess: false,
        expiresAt:       new Date(Date.now() + 4 * 60 * 60 * 1000),
        endedAt:         null,
        save:            jest.fn().mockResolvedValue(true),
    };
    // Allow host to be overridden as a string for toString() checks
    return { ...base, ...overrides };
}

function makeMockUser(id = HOST_USER_ID) {
    return { _id: id, name: 'Test User', email: 'test@example.com', role: 'user', isActive: true };
}

afterEach(() => jest.clearAllMocks());

// =============================================================================
// REST: GET /api/v1/sessions/:key/join
// =============================================================================
describe('GET /api/v1/sessions/:key/join', () => {

    test('1. 200 + safe public fields for a valid, non-expired key', async () => {
        Session.findOne.mockResolvedValueOnce(makeMockSession());

        const res = await request(app).get(`/api/v1/sessions/${HOST_KEY}/join`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toMatchObject({
            hostKey:         HOST_KEY,
            status:          'waiting',
            allowInput:      false,
            allowFileAccess: false,
        });
        // Sensitive fields must be absent
        expect(res.body.data.host).toBeUndefined();
        expect(res.body.data.viewers).toBeUndefined();
    });

    test('2. 404 when key does not exist or session is expired', async () => {
        Session.findOne.mockResolvedValueOnce(null);

        const res = await request(app).get('/api/v1/sessions/BADKEY/join');

        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
    });

    test('3. Key lookup is case-insensitive (lowercase key is normalised)', async () => {
        Session.findOne.mockResolvedValueOnce(makeMockSession());

        const res = await request(app).get(`/api/v1/sessions/${HOST_KEY.toLowerCase()}/join`);

        expect(res.statusCode).toBe(200);
    });
});

// =============================================================================
// REST: PATCH /api/v1/sessions/:key/settings
// =============================================================================
describe('PATCH /api/v1/sessions/:key/settings', () => {

    test('4. Host can toggle allowInput → 200, field is updated', async () => {
        const mockUser    = makeMockUser(HOST_USER_ID);
        const mockSession = makeMockSession({ host: HOST_USER_ID });

        User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(mockUser) });
        Session.findOne.mockResolvedValueOnce(mockSession);

        const res = await request(app)
            .patch(`/api/v1/sessions/${HOST_KEY}/settings`)
            .set('Authorization', `Bearer ${makeToken(HOST_USER_ID)}`)
            .send({ allowInput: true });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(mockSession.save).toHaveBeenCalledTimes(1);
        expect(mockSession.allowInput).toBe(true);
    });

    test('5. Non-host user receives 403 Forbidden', async () => {
        const nonHost     = makeMockUser(OTHER_USER_ID);
        // host field is a different ID → auth check fails
        const mockSession = makeMockSession({ host: HOST_USER_ID });

        User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(nonHost) });
        Session.findOne.mockResolvedValueOnce(mockSession);

        const res = await request(app)
            .patch(`/api/v1/sessions/${HOST_KEY}/settings`)
            .set('Authorization', `Bearer ${makeToken(OTHER_USER_ID)}`)
            .send({ allowInput: true });

        expect(res.statusCode).toBe(403);
        expect(mockSession.save).not.toHaveBeenCalled();
    });

    test('6. Missing JWT → 401 Unauthorized', async () => {
        const res = await request(app)
            .patch(`/api/v1/sessions/${HOST_KEY}/settings`)
            .send({ allowInput: true });

        expect(res.statusCode).toBe(401);
    });

    test('7. Returns 400 when session is already ended', async () => {
        const mockUser    = makeMockUser(HOST_USER_ID);
        const mockSession = makeMockSession({ host: HOST_USER_ID, status: 'ended' });

        User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(mockUser) });
        Session.findOne.mockResolvedValueOnce(mockSession);

        const res = await request(app)
            .patch(`/api/v1/sessions/${HOST_KEY}/settings`)
            .set('Authorization', `Bearer ${makeToken(HOST_USER_ID)}`)
            .send({ allowInput: true });

        expect(res.statusCode).toBe(400);
        expect(mockSession.save).not.toHaveBeenCalled();
    });
});

// =============================================================================
// WebSocket: Socket.io signaling events
// (own isolated server — avoids teardown race conditions)
// =============================================================================
describe('Socket.io Signaling', () => {
    let httpServer, io, addr;

    beforeAll((done) => {
        // Fresh app instance shares the same Express router but separate HTTP server
        httpServer = http.createServer(app);
        io = new SIO(httpServer, { cors: { origin: '*' } });
        app.set('io', io);
        require('../socket/signaling')(io);
        httpServer.listen(0, () => {
            addr = `http://localhost:${httpServer.address().port}`;
            done();
        });
    });

    afterAll((done) => {
        io.close(() => httpServer.close(done));
    });

    // Helper: open socket, join room, resolve once room:users-list received
    function joinRoom(userId, roomId, userName = 'Tester') {
        return new Promise((resolve, reject) => {
            const socket = ioc(addr, { transports: ['websocket'], forceNew: true });
            socket.on('connect', () => {
                socket.emit('user:join-room', { userId, roomId, userName });
            });
            socket.once('room:users-list', () => resolve(socket));
            socket.on('connect_error', (err) => reject(err));
        });
    }

    test('8. user:join-room → room:user-joined broadcast + room:users-list', (done) => {
        const roomId = `room-join-${Date.now()}`;

        joinRoom('peer-A', roomId, 'Peer A').then((sA) => {
            const sB = ioc(addr, { transports: ['websocket'], forceNew: true });

            sA.once('room:user-joined', (data) => {
                expect(data.userId).toBe('peer-B');
                sA.disconnect();
                sB.disconnect();
                done();
            });

            sB.on('connect', () => {
                sB.emit('user:join-room', { userId: 'peer-B', roomId, userName: 'Peer B' });
            });
        }).catch(done);
    });

    test('9. offer:send is relayed to target as offer:receive', (done) => {
        const roomId    = `room-offer-${Date.now()}`;
        const fakeOffer = { type: 'offer', sdp: 'v=0...' };

        joinRoom('offerer', roomId).then((sA) => {
            return joinRoom('answerer', roomId).then((sB) => {
                sB.once('offer:receive', (data) => {
                    expect(data.from).toBe(sA.id);
                    expect(data.offer).toEqual(fakeOffer);
                    sA.disconnect(); sB.disconnect();
                    done();
                });
                sA.emit('offer:send', { to: sB.id, offer: fakeOffer });
            });
        }).catch(done);
    });

    test('10. answer:send is relayed to target as answer:receive', (done) => {
        const roomId     = `room-ans-${Date.now()}`;
        const fakeAnswer = { type: 'answer', sdp: 'v=0...' };

        joinRoom('ans-A', roomId).then((sA) => {
            return joinRoom('ans-B', roomId).then((sB) => {
                sA.once('answer:receive', (data) => {
                    expect(data.from).toBe(sB.id);
                    expect(data.answer).toEqual(fakeAnswer);
                    sA.disconnect(); sB.disconnect();
                    done();
                });
                sB.emit('answer:send', { to: sA.id, answer: fakeAnswer });
            });
        }).catch(done);
    });

    test('11. ice-candidate:send is relayed to target as ice-candidate:receive', (done) => {
        const roomId        = `room-ice-${Date.now()}`;
        const fakeCandidate = { candidate: 'candidate:1234', sdpMid: '0' };

        joinRoom('ice-A', roomId).then((sA) => {
            return joinRoom('ice-B', roomId).then((sB) => {
                sA.once('ice-candidate:receive', (data) => {
                    expect(data.candidate).toEqual(fakeCandidate);
                    sA.disconnect(); sB.disconnect();
                    done();
                });
                sB.emit('ice-candidate:send', { to: sA.id, candidate: fakeCandidate });
            });
        }).catch(done);
    });

    test('12. Disconnect → room:user-left broadcast to remaining peers', (done) => {
        const roomId = `room-dc-${Date.now()}`;

        joinRoom('stayer', roomId, 'Stayer').then((sStay) => {
            return joinRoom('leaver', roomId, 'Leaver').then((sLeave) => {
                sStay.once('room:user-left', (data) => {
                    expect(data.userId).toBe('leaver');
                    sStay.disconnect();
                    done();
                });
                sLeave.disconnect();
            });
        }).catch(done);
    });

    test('13. offer:send to unknown socketId is a silent noop — no crash', (done) => {
        const roomId = `room-noop-${Date.now()}`;

        joinRoom('noop-user', roomId).then((socket) => {
            // No error event expected; server silently drops unknown target
            socket.emit('offer:send', { to: 'socket-that-does-not-exist', offer: { type: 'offer', sdp: '' } });

            setTimeout(() => {
                socket.disconnect();
                done(); // passes if server is still alive after 300 ms
            }, 300);
        }).catch(done);
    });
});
