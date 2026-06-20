const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Minio = require('minio');

const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
    cors: { origin: "*" }
});
const PORT = 7000;

app.use(cors());
app.use(bodyParser.json());

const STORAGE_DIR = path.join(__dirname, 'vfs');
const SETTINGS_FILE = path.join(__dirname, 'settings.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR);
    // Add a welcome file
    fs.writeFileSync(path.join(STORAGE_DIR, 'welcome.txt'), 'Welcome to F15 OS!\nThis is your virtual file system.');
}

// Ensure settings file exists
if (!fs.existsSync(SETTINGS_FILE)) {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify({
        wallpaper: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2070',
        theme: 'dark'
    }));
}

// Database Connection
const pool = new Pool({
  user: process.env.DB_USER || 'antigravity',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'antigravity_db',
  password: process.env.DB_PASSWORD || 'secretpassword',
  port: process.env.DB_PORT || 5432,
});

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT) || 9000,
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadminpassword'
});

const BUCKET_NAME = 'f15vfs';

// Initialize minio bucket
minioClient.bucketExists(BUCKET_NAME, function(err, exists) {
  if (err) return console.log('MinIO Error:', err);
  if (!exists) {
    minioClient.makeBucket(BUCKET_NAME, 'us-east-1', function(err) {
      if (err) return console.log('Error creating MinIO bucket.', err);
      console.log('MinIO Bucket created successfully.');
    });
  } else {
    console.log('MinIO Connected: Bucket exists.');
  }
});

const initDB = async () => {
    let retries = 5;
    while (retries > 0) {
        try {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    username VARCHAR(100) UNIQUE NOT NULL,
                    email VARCHAR(255) UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    user_uuid UUID DEFAULT gen_random_uuid()
                );

                CREATE TABLE IF NOT EXISTS files (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                    name VARCHAR(500) NOT NULL,
                    storage_path VARCHAR(1000),
                    content TEXT DEFAULT '',
                    is_dir BOOLEAN DEFAULT FALSE,
                    size INTEGER DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, name)
                );

                CREATE TABLE IF NOT EXISTS user_settings (
                    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    settings JSONB DEFAULT '{}'::jsonb,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS notifications (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                    message TEXT NOT NULL,
                    type VARCHAR(50) DEFAULT 'info',
                    is_read BOOLEAN DEFAULT FALSE,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );

                -- Handle updates for existing schemas
                ALTER TABLE files ADD COLUMN IF NOT EXISTS storage_path VARCHAR(1000);
                ALTER TABLE users ADD COLUMN IF NOT EXISTS user_uuid UUID DEFAULT gen_random_uuid();
            `);
            console.log('Database initialized successfully.');
            break;
        } catch (err) {
            console.error(`Database initialization failed. Retrying... (${retries} attempts left)`);
            console.error(err.message);
            retries -= 1;
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
};

initDB();

const JWT_SECRET = process.env.JWT_SECRET || 'f15_super_secret_jwt';

// Routes for Authentication
app.post('/api/auth/signup', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ error: 'All fields are required' });
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, user_uuid',
            [username, email, hashedPassword]
        );
        const user = result.rows[0];
        const token = jwt.sign({ userId: user.id, uuid: user.user_uuid }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user: { id: user.id, username: user.username, email: user.email, uuid: user.user_uuid }, success: true });
    } catch (err) {
        if (err.code === '23505') {
            res.status(400).json({ error: 'Username or email already exists' });
        } else {
            res.status(500).json({ error: 'Failed to create user' });
        }
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'All fields are required' });

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ userId: user.id, uuid: user.user_uuid }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user: { id: user.id, username: user.username, email: user.email, uuid: user.user_uuid }, success: true });
    } catch (err) {
        res.status(500).json({ error: 'Login failed' });
    }
});

app.post('/api/auth/forgot', async (req, res) => {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ error: 'Email and new password are required' });

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        const result = await pool.query(
            'UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id',
            [hashedPassword, email]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ success: true, message: 'Password reset successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

// Protected Route Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    console.log(`[Auth Debug] Request to ${req.method} ${req.path}`);
    if (token == null) {
        console.log('[Auth Debug] No token provided in headers');
        return res.sendStatus(401);
    }

    jwt.verify(token, JWT_SECRET, async (err, authData) => {
        if (err) {
            console.log('[Auth Debug] JWT verification failed:', err.message);
            return res.sendStatus(403);
        }
        try {
            console.log('[Auth Debug] JWT payload:', authData);
            const userRes = await pool.query('SELECT username, user_uuid FROM users WHERE id = $1', [authData.userId]);
            if (userRes.rowCount === 0) {
                console.log('[Auth Debug] User not found in DB for ID:', authData.userId);
                return res.sendStatus(403);
            }
            req.user = { userId: authData.userId, username: userRes.rows[0].username, uuid: userRes.rows[0].user_uuid };
            next();
        } catch (dbErr) {
            console.error('[Auth Debug] Database error in authentication:', dbErr);
            res.sendStatus(500);
        }
    });
};

// Routes for Files
app.get('/api/files', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT name, size, updated_at as modified, is_dir as "isDir" FROM files WHERE user_id = $1 ORDER BY is_dir DESC, name ASC',
            [req.user.userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read files from database' });
    }
});

app.get('/api/files/*name', authenticateToken, async (req, res) => {
    const name = Array.isArray(req.params.name) ? req.params.name.join('/') : req.params.name;
    try {
        const result = await pool.query(
            'SELECT is_dir, storage_path FROM files WHERE user_id = $1 AND name = $2', 
            [req.user.userId, name]
        );
        if (result.rows.length > 0) {
            const fileRow = result.rows[0];
            if (fileRow.is_dir) {
                return res.json({ content: '' });
            }
            
            // Read expressly from the correct documented MinIO path (Fallback to old format just in case)
            const objectPath = fileRow.storage_path || `${req.user.uuid}/${name}`;
            
            try {
                const stream = await minioClient.getObject(BUCKET_NAME, objectPath);
                let content = '';
                stream.on('data', chunk => content += chunk);
                stream.on('end', () => res.json({ content }));
                stream.on('error', err => {
                    console.error('MinIO read error:', err);
                    res.json({ content: '' });
                });
            } catch (err) {
                res.json({ content: '' });
            }
        } else {
            res.status(404).json({ error: 'File not found' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to read file metadata' });
    }
});

// New Route: List all wallpapers in public/wallpapers
app.get('/api/wallpapers', (req, res) => {
    const wallpapersDir = path.join(__dirname, '..', 'client', 'public', 'wallpapers');
    
    if (!fs.existsSync(wallpapersDir)) {
        return res.json([]);
    }

    try {
        const files = fs.readdirSync(wallpapersDir);
        const wallpapers = files.map(file => {
            const ext = path.extname(file).toLowerCase();
            // Remove extension and common resolution tags like .3840x2160 or -3840x2160
            let cleanTitle = file.replace(/\.[^/.]+$/, "") // Remove last extension
                               .replace(/\.?\d{3,4}x\d{3,4}/g, "") // Remove resolution tags like 3840x2160
                               .replace(/[-_]/g, " ") // Convert dashes and underscores to spaces
                               .trim();
            
            const title = cleanTitle.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
            const type = (ext === '.mp4' || ext === '.webm') ? 'video' : 'image';
            return {
                title,
                url: `/wallpapers/${file}`,
                type
            };
        });
        res.json(wallpapers);
    } catch (err) {
        console.error('Failed to list wallpapers:', err);
        res.status(500).json({ error: 'Failed to list wallpapers' });
    }
});

app.post('/api/files', authenticateToken, async (req, res) => {
    const { name, content, isDir, appFolder } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    
    try {
        const size = content ? Buffer.byteLength(content, 'utf8') : 0;
        let storagePath = null;

        if (!isDir) {
            // Respect the actual VFS folder structure visually internally in MinIO using the user's UUID
            const folderPrefix = appFolder ? `${appFolder}/` : '';
            storagePath = `${req.user.uuid}/${folderPrefix}${name}`;
            const fileBuffer = Buffer.from(content || '', 'utf8');
            await minioClient.putObject(BUCKET_NAME, storagePath, fileBuffer);
        }

        await pool.query(`
            INSERT INTO files (user_id, name, is_dir, size, storage_path, updated_at) 
            VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) 
            ON CONFLICT (user_id, name) 
            DO UPDATE SET size = EXCLUDED.size, storage_path = COALESCE(EXCLUDED.storage_path, files.storage_path), updated_at = CURRENT_TIMESTAMP
        `, [req.user.userId, name, isDir || false, size, storagePath]);

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create file/folder' });
    }
});

app.delete('/api/files/*name', authenticateToken, async (req, res) => {
    const name = Array.isArray(req.params.name) ? req.params.name.join('/') : req.params.name;
    try {
        const result = await pool.query(
            'DELETE FROM files WHERE user_id = $1 AND name = $2 RETURNING is_dir, storage_path', 
            [req.user.userId, name]
        );
        if (result.rowCount > 0) {
            const deletedFile = result.rows[0];
            if (!deletedFile.is_dir) {
                const objectPath = deletedFile.storage_path || `${req.user.uuid}/${name}`;
                try {
                    await minioClient.removeObject(BUCKET_NAME, objectPath);
                } catch(e) { console.error('MinIO delete error:', e); }
            }
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'File not found' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete file' });
    }
});

app.put('/api/files/rename', authenticateToken, async (req, res) => {
    const { oldName, newName } = req.body;
    if (!oldName || !newName) return res.status(400).json({ error: 'oldName and newName are required' });
    
    try {
        const result = await pool.query(
            'SELECT is_dir, storage_path FROM files WHERE user_id = $1 AND name = $2',
            [req.user.userId, oldName]
        );
        if (result.rowCount === 0) return res.status(404).json({ error: 'File not found' });
        
        const file = result.rows[0];
        let newStoragePath = null;
        
        if (!file.is_dir) {
            const oldPath = file.storage_path || `${req.user.uuid}/${oldName}`;
            newStoragePath = `${req.user.uuid}/${newName}`;
            
            try {
                const conds = new Minio.CopyConditions();
                await minioClient.copyObject(BUCKET_NAME, newStoragePath, `/${BUCKET_NAME}/${oldPath}`, conds);
                await minioClient.removeObject(BUCKET_NAME, oldPath);
            } catch(e) { console.error('MinIO rename error:', e); }
        }

        await pool.query(
            'UPDATE files SET name = $3, storage_path = COALESCE($4, storage_path), updated_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND name = $2',
            [req.user.userId, oldName, newName, newStoragePath]
        );
        
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to rename file' });
    }
});

// Routes for Settings
app.get('/api/settings', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query('SELECT settings FROM user_settings WHERE user_id = $1', [req.user.userId]);
        if (result.rows.length > 0) {
            res.json(result.rows[0].settings);
        } else {
            // Return default settings if none found in DB
            res.json({});
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to read settings from database' });
    }
});

app.post('/api/settings', authenticateToken, async (req, res) => {
    try {
        await pool.query(`
            INSERT INTO user_settings (user_id, settings, updated_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id)
            DO UPDATE SET settings = EXCLUDED.settings, updated_at = CURRENT_TIMESTAMP
        `, [req.user.userId, req.body]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save settings to database' });
    }
});

// Routes for Notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM notifications WHERE user_id = $1 ORDER BY timestamp DESC',
            [req.user.userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

app.post('/api/notifications', authenticateToken, async (req, res) => {
    const { message, type } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO notifications (user_id, message, type) VALUES ($1, $2, $3) RETURNING *',
            [req.user.userId, message, type || 'info']
        );
        const notification = result.rows[0];
        io.to(`user_${req.user.userId}`).emit('new_notification', notification);
        res.json(notification);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create notification' });
    }
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
        await pool.query(
            'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
            [req.params.id, req.user.userId]
        );
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to mark notification as read' });
    }
});

app.delete('/api/notifications', authenticateToken, async (req, res) => {
    try {
        await pool.query('DELETE FROM notifications WHERE user_id = $1', [req.user.userId]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to clear notifications' });
    }
});

// Game Rooms State
const rooms = new Map();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_user_room', (userId) => {
        socket.join(`user_${userId}`);
        console.log(`Socket ${socket.id} joined room user_${userId}`);
    });

    socket.on('join_game', ({ roomId, username }) => {
        const room = rooms.get(roomId) || { players: [], state: Array(9).fill(null), isXNext: true };
        
        if (room.players.length >= 2) {
            socket.emit('error', 'Room is full');
            return;
        }

        room.players.push({ id: socket.id, username, symbol: room.players.length === 0 ? 'X' : 'O' });
        rooms.set(roomId, room);
        socket.join(roomId);

        io.to(roomId).emit('game_update', room);
        console.log(`${username} joined room ${roomId}`);
    });

    socket.on('make_move', ({ roomId, index, symbol }) => {
        const room = rooms.get(roomId);
        if (room && room.state[index] === null) {
            room.state[index] = symbol;
            room.isXNext = !room.isXNext;
            rooms.set(roomId, room);
            io.to(roomId).emit('game_update', room);
        }
    });

    socket.on('reset_game', (roomId) => {
        const room = rooms.get(roomId);
        if (room) {
            room.state = Array(9).fill(null);
            room.isXNext = true;
            rooms.set(roomId, room);
            io.to(roomId).emit('game_update', room);
        }
    });

    socket.on('disconnect', () => {
        rooms.forEach((room, roomId) => {
            const playerIndex = room.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                room.players.splice(playerIndex, 1);
                if (room.players.length === 0) {
                    rooms.delete(roomId);
                } else {
                    io.to(roomId).emit('game_update', room);
                }
            }
        });
        console.log('User disconnected:', socket.id);
    });
});

const { exec } = require('child_process');

app.post('/api/terminal/run', (req, res) => {
    const { command, cwd } = req.body;
    if (!command) {
        return res.status(400).json({ error: 'Command is required' });
    }
    
    exec(command, { cwd: cwd || '/home/yashdesai/Documents/project/window' }, (error, stdout, stderr) => {
        res.json({
            stdout: stdout || '',
            stderr: stderr || '',
            error: error ? error.message : null
        });
    });
});

http.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// --- Ludo Game Logic ---
io.on('connection', (socket) => {
    socket.on('ludo_join', ({ roomId, username }) => {
        let room = rooms.get(roomId) || { 
            type: 'ludo',
            players: [], 
            turn: 0,
            dice: 1,
            lastRoll: null,
            pieces: {
                red: [0, 0, 0, 0], 
                blue: [0, 0, 0, 0],
                green: [0, 0, 0, 0],
                yellow: [0, 0, 0, 0]
            }
        };
        
        if (room.players.length < 4) {
            const colors = ['red', 'blue', 'green', 'yellow'];
            const usedColors = room.players.map(p => p.color);
            const myColor = colors.find(c => !usedColors.includes(c));
            
            room.players.push({ id: socket.id, username, color: myColor });
            rooms.set(roomId, room);
            socket.join(roomId);
            io.to(roomId).emit('ludo_update', room);
        }
    });

    socket.on('ludo_roll', (roomId) => {
        const room = rooms.get(roomId);
        if (room && room.players[room.turn].id === socket.id && !room.lastRoll) {
            room.lastRoll = Math.floor(Math.random() * 6) + 1;
            io.to(roomId).emit('ludo_update', room);
            if (room.lastRoll !== 6 && room.pieces[room.players[room.turn].color].every(p => p === 0)) {
                 setTimeout(() => {
                    room.lastRoll = null;
                    room.turn = (room.turn + 1) % room.players.length;
                    io.to(roomId).emit('ludo_update', room);
                 }, 1500);
            }
        }
    });

    socket.on('ludo_move', ({ roomId, pieceIndex }) => {
        const room = rooms.get(roomId);
        if (room && room.players[room.turn].id === socket.id && room.lastRoll) {
            const color = room.players[room.turn].color;
            if (room.pieces[color][pieceIndex] === 0 && room.lastRoll === 6) {
                room.pieces[color][pieceIndex] = 1;
            } else if (room.pieces[color][pieceIndex] > 0) {
                room.pieces[color][pieceIndex] += room.lastRoll;
            }
            
            if (room.lastRoll !== 6) {
                room.turn = (room.turn + 1) % room.players.length;
            }
            room.lastRoll = null;
            io.to(roomId).emit('ludo_update', room);
        }
    });
});
