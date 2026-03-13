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
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

const STORAGE_DIR = path.join(__dirname, 'vfs');
const SETTINGS_FILE = path.join(__dirname, 'settings.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR);
    // Add a welcome file
    fs.writeFileSync(path.join(STORAGE_DIR, 'welcome.txt'), 'Welcome to Antigravity OS!\nThis is your virtual file system.');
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

const BUCKET_NAME = 'antigravity-vfs';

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

pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(500) NOT NULL,
    storage_path VARCHAR(1000), -- Explicitly tracking where it is mapped in MinIO
    content TEXT DEFAULT '',
    is_dir BOOLEAN DEFAULT FALSE,
    size INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, name)
  );

  -- Handle updates for existing schemas
  ALTER TABLE files ADD COLUMN IF NOT EXISTS storage_path VARCHAR(1000);
  ALTER TABLE users ADD COLUMN IF NOT EXISTS user_uuid UUID DEFAULT gen_random_uuid();
`).catch(err => console.error('Error ensuring tables/columns exist:', err));

const JWT_SECRET = process.env.JWT_SECRET || 'antigravity_super_secret_jwt';

// Routes for Authentication
app.post('/api/auth/signup', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ error: 'All fields are required' });
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
            [username, email, hashedPassword]
        );
        const user = result.rows[0];
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user, success: true });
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

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user: { id: user.id, username: user.username, email: user.email }, success: true });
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
    
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, async (err, authData) => {
        if (err) return res.sendStatus(403);
        try {
            const userRes = await pool.query('SELECT username, user_uuid FROM users WHERE id = $1', [authData.userId]);
            if (userRes.rowCount === 0) return res.sendStatus(403);
            req.user = { userId: authData.userId, username: userRes.rows[0].username, uuid: userRes.rows[0].user_uuid };
            next();
        } catch (dbErr) {
            console.error(dbErr);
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

app.get('/api/files/:name', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT is_dir, storage_path FROM files WHERE user_id = $1 AND name = $2', 
            [req.user.userId, req.params.name]
        );
        if (result.rows.length > 0) {
            const fileRow = result.rows[0];
            if (fileRow.is_dir) {
                return res.json({ content: '' });
            }
            
            // Read expressly from the correct documented MinIO path (Fallback to old format just in case)
            const objectPath = fileRow.storage_path || `${req.user.uuid}/${req.params.name}`;
            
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
            await minioClient.putObject(BUCKET_NAME, storagePath, content || '');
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

app.delete('/api/files/:name', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM files WHERE user_id = $1 AND name = $2 RETURNING is_dir, storage_path', 
            [req.user.userId, req.params.name]
        );
        if (result.rowCount > 0) {
            const deletedFile = result.rows[0];
            if (!deletedFile.is_dir) {
                const objectPath = deletedFile.storage_path || `${req.user.uuid}/${req.params.name}`;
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
app.get('/api/settings', (req, res) => {
    try {
        const settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
        res.json(settings);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read settings' });
    }
});

app.post('/api/settings', (req, res) => {
    try {
        fs.writeFileSync(SETTINGS_FILE, JSON.stringify(req.body));
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save settings' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
