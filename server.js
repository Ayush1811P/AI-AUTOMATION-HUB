const express = require('express');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { Client, LocalAuth } = require('./index');

const app = express();
const port = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'frontend')));

const DATA_FILE = path.join(__dirname, 'data.json');

// Default data
let db = {
    templates: [
        {
            id: "tpl-friendly",
            name: "Friendly Feedback",
            body: "Hi {name},\n\nThank you for choosing us!\n\nWe would love to hear about your experience.\nPlease share your feedback.\n\nThank you!"
        }
    ],
    automations: []
};

if (fs.existsSync(DATA_FILE)) {
    try {
        db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    } catch (e) {
        console.error("Error reading data.json:", e);
    }
}

function saveData() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

// --- WhatsApp Client Initialization ---
let waStatus = {
    connected: false,
    qr: '',
    status: 'Initializing...'
};

let client = null;
let isInitializing = false;

async function initWhatsAppClient() {
    if (isInitializing) return;
    isInitializing = true;

    if (client) {
        try { await client.destroy(); } catch(e) {}
    }
    
    client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--disable-gpu'
            ],
            headless: true,
        },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    client.on('qr', (qr) => {
        waStatus.qr = qr;
        waStatus.status = 'Scan QR Code on the webpage';
        console.log('QR RECEIVED (Please scan on the frontend)');
    });

    client.on('ready', () => {
        waStatus.connected = true;
        waStatus.qr = '';
        waStatus.status = 'Authenticated!';
        isInitializing = false;
        console.log('Client is ready!');
    });

    client.on('authenticated', () => {
        console.log('AUTHENTICATED');
    });

    client.on('auth_failure', msg => {
        console.error('AUTHENTICATION FAILURE', msg);
        waStatus.status = 'Auth Failure';
        isInitializing = false;
    });

    client.on('disconnected', (reason) => {
        console.log('Client was logged out', reason);
        waStatus.connected = false;
        waStatus.status = 'Disconnected';
        isInitializing = false;
    });

    try {
        await client.initialize();
    } catch(err) {
        console.error("Initialization error", err);
        isInitializing = false;
    }
}

initWhatsAppClient();


// --- API ENDPOINTS ---

app.get('/api/status', (req, res) => {
    res.json(waStatus);
});

app.post('/api/connect', (req, res) => {
    if (!waStatus.connected) {
        waStatus.status = 'Initializing WhatsApp Client...';
        initWhatsAppClient();
    }
    res.json(waStatus);
});

app.post('/api/disconnect', async (req, res) => {
    try {
        if (client) {
            try { await client.logout(); } catch(e) { console.error("Logout error", e); }
            try { await client.destroy(); } catch(e) { console.error("Destroy error", e); }
            client = null;
        }
        
        // Force wipe the session cache to ensure a clean slate
        const authPath = path.join(__dirname, '.wwebjs_auth');
        if (fs.existsSync(authPath)) {
            try {
                fs.rmSync(authPath, { recursive: true, force: true });
            } catch(e) {
                console.error("Error deleting .wwebjs_auth", e);
            }
        }
        
        waStatus.connected = false;
        waStatus.status = 'Disconnected';
        waStatus.qr = '';
        isInitializing = false;
        res.json(waStatus);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Templates
app.get('/api/templates', (req, res) => {
    res.json(db.templates);
});

app.post('/api/templates', (req, res) => {
    const { name, body } = req.body;
    const newTpl = {
        id: "tpl-" + Date.now().toString(36),
        name,
        body
    };
    db.templates.unshift(newTpl);
    saveData();
    res.json(newTpl);
});

// Automations
app.get('/api/automations', (req, res) => {
    res.json(db.automations.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
});

app.get('/api/automations/:id', (req, res) => {
    const auto = db.automations.find(a => a.id === req.params.id);
    if (auto) res.json(auto);
    else res.status(404).json({ error: 'Not found' });
});

app.post('/api/automations', (req, res) => {
    const payload = req.body;
    const newAuto = {
        id: "auto-" + Date.now().toString(36),
        name: payload.name || "New Automation",
        type: payload.type || "Feedback Request",
        status: "running",
        total: payload.total || 0,
        sent: 0,
        failed: 0,
        skipped: 0,
        currentIndex: 0,
        currentName: payload.contacts && payload.contacts.length ? payload.contacts[0].name : "",
        createdAt: Date.now(),
        message: payload.message || "",
        contacts: payload.contacts ? payload.contacts.map(c => ({...c, status: 'pending'})) : []
    };
    db.automations.unshift(newAuto);
    saveData();
    res.json(newAuto);
});

app.post('/api/automations/clear', (req, res) => {
    db.automations = [];
    saveData();
    res.json({ success: true });
});

app.post('/api/automations/:id/pause', (req, res) => {
    const auto = db.automations.find(a => a.id === req.params.id);
    if (auto && auto.status === 'running') {
        auto.status = 'paused';
        saveData();
    }
    res.json(auto);
});

app.post('/api/automations/:id/resume', (req, res) => {
    const auto = db.automations.find(a => a.id === req.params.id);
    if (auto && auto.status === 'paused') {
        auto.status = 'running';
        saveData();
    }
    res.json(auto);
});

app.post('/api/automations/:id/stop', (req, res) => {
    const auto = db.automations.find(a => a.id === req.params.id);
    if (auto && (auto.status === 'running' || auto.status === 'paused')) {
        auto.status = 'stopped';
        auto.currentName = "";
        saveData();
    }
    res.json(auto);
});

app.get('/api/automations/:id/logs', (req, res) => {
    const auto = db.automations.find(a => a.id === req.params.id);
    res.json(auto ? auto.contacts : []);
});
// --- EMAIL AUTOMATION API ---

const EMAIL_AGENT_DIR = path.join(__dirname, 'EMAIL-AGENT');
const EMAIL_ENV_PATH = path.join(EMAIL_AGENT_DIR, '.env');
let activeEmailJobs = {};

app.get('/api/email-settings', (req, res) => {
    try {
        if (!fs.existsSync(EMAIL_ENV_PATH)) {
            return res.json({ connected: false });
        }
        const envContent = fs.readFileSync(EMAIL_ENV_PATH, 'utf-8');
        const emailMatch = envContent.match(/^EMAIL=(.*)$/m);
        const passMatch = envContent.match(/^APP_PASSWORD=(.*)$/m);
        const groqMatch = envContent.match(/^GROQ_KEYS=(.*)$/m);

        if (emailMatch && passMatch && groqMatch) {
            res.json({
                connected: true,
                email: emailMatch[1].trim(),
                groq_keys: groqMatch[1].trim() // We don't send back password for security
            });
        } else {
            res.json({ connected: false });
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to read email settings' });
    }
});

app.post('/api/email-settings', (req, res) => {
    try {
        const { email, app_password, groq_keys } = req.body;
        if (!email || !app_password || !groq_keys) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const envContent = `EMAIL=${email}\nAPP_PASSWORD=${app_password}\nGROQ_KEYS=${groq_keys}\n`;
        fs.writeFileSync(EMAIL_ENV_PATH, envContent, 'utf-8');
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to save email settings' });
    }
});

app.post('/api/email-automations', (req, res) => {
    try {
        const { subject, message, contacts } = req.body;
        
        // Generate a unique job ID
        const jobId = 'email_job_' + Date.now();
        const jobDir = path.join(EMAIL_AGENT_DIR, 'jobs', jobId);
        
        if (!fs.existsSync(path.join(EMAIL_AGENT_DIR, 'jobs'))) {
            fs.mkdirSync(path.join(EMAIL_AGENT_DIR, 'jobs'), { recursive: true });
        }
        fs.mkdirSync(jobDir, { recursive: true });

        // Save contacts to CSV
        const csvHeader = 'company,hr_name,email\n';
        const csvRows = contacts.map(c => `"${c.company || 'Company'}","${c.name}","${c.email}"`).join('\n');
        const csvPath = path.join(jobDir, 'data.csv');
        fs.writeFileSync(csvPath, csvHeader + csvRows, 'utf-8');

        // Save config
        const configPath = path.join(jobDir, 'config.json');
        fs.writeFileSync(configPath, JSON.stringify({ template: message }), 'utf-8');

        // Initial progress state
        const progressPath = path.join(jobDir, 'progress.json');
        const initialProgress = { last_index: 0, emails_sent_today: 0, last_run_date: new Date().toISOString().split('T')[0], total: contacts.length, subject: subject };
        fs.writeFileSync(progressPath, JSON.stringify(initialProgress), 'utf-8');

        // Spawn python script
        const { spawn } = require('child_process');
        
        // Use headless_main.py
        const pyProcess = spawn('python', ['headless_main.py', csvPath, jobDir], {
            cwd: EMAIL_AGENT_DIR,
            env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
        });

        activeEmailJobs[jobId] = pyProcess;

        pyProcess.stdout.on('data', (data) => console.log(`[Email Job ${jobId}] ${data}`));
        pyProcess.stderr.on('data', (data) => console.error(`[Email Job ${jobId} ERR] ${data}`));
        pyProcess.on('close', (code) => {
            console.log(`[Email Job ${jobId}] exited with code ${code}`);
            delete activeEmailJobs[jobId];
        });

        res.json({ id: jobId, status: 'running', subject: subject, total: contacts.length });
    } catch (err) {
        console.error("Error creating email automation:", err);
        res.status(500).json({ error: 'Failed to start email automation' });
    }
});

app.get('/api/email-automations/:id', (req, res) => {
    try {
        const jobId = req.params.id;
        const jobDir = path.join(EMAIL_AGENT_DIR, 'jobs', jobId);
        
        if (!fs.existsSync(jobDir)) {
            return res.status(404).json({ error: 'Job not found' });
        }

        const progressPath = path.join(jobDir, 'progress.json');
        const logPath = path.join(jobDir, 'sent_log.csv');
        
        let progress = { last_index: 0, total: 0 };
        if (fs.existsSync(progressPath)) {
            progress = JSON.parse(fs.readFileSync(progressPath, 'utf-8'));
        }

        let sent = 0, failed = 0, skipped = 0;
        if (fs.existsSync(logPath)) {
            const logs = fs.readFileSync(logPath, 'utf-8').split('\n');
            for (let i = 1; i < logs.length; i++) { // skip header
                if (!logs[i].trim()) continue;
                const status = logs[i].split(',')[3]; // name,email,company,status...
                if (status === 'sent') sent++;
                else if (status === 'failed') failed++;
                else skipped++;
            }
        }

        let status = activeEmailJobs[jobId] ? 'running' : 'completed';
        
        // Add stopped logic
        if (status === 'completed' && progress.last_index < progress.total) {
            status = 'stopped';
        }

        res.json({
            id: jobId,
            status: status,
            subject: progress.subject || 'Email Automation',
            total: progress.total || 0,
            processed: progress.last_index,
            sent, failed, skipped
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch job status' });
    }
});

app.post('/api/email-automations/:id/stop', (req, res) => {
    const jobId = req.params.id;
    if (activeEmailJobs[jobId]) {
        activeEmailJobs[jobId].kill(); // Send SIGTERM to python process
        delete activeEmailJobs[jobId];
        res.json({ success: true, status: 'stopped' });
    } else {
        res.json({ success: false, error: 'Job not running' });
    }
});


// --- AUTOMATION RUNNER ---

async function runAutomations() {
    if (!waStatus.connected) {
        // Wait until connected to process automations
        setTimeout(runAutomations, 5000);
        return;
    }

    for (const auto of db.automations) {
        if (auto.status === 'running') {
            if (auto.currentIndex < auto.total) {
                const contact = auto.contacts[auto.currentIndex];
                
                if (contact && contact.status === 'pending') {
                    let number = String(contact.number).replace(/\D/g, '');
                    
                    // CRITICAL FIX: If number is 10 digits, assume India and prepend 91
                    if (number.length === 10) {
                        number = '91' + number;
                    }
                    
                    const chatId = `${number}@c.us`;
                    let msgBody = auto.message.replace(/{name}/g, contact.name);

                    try {
                        console.log(`Sending to ${chatId}...`);
                        await client.sendMessage(chatId, msgBody);
                        console.log(`✅ Sent message to ${number}`);
                        contact.status = 'sent';
                        auto.sent++;
                    } catch (err) {
                        console.error(`❌ Failed to send to ${number}:`, err.message);
                        contact.status = 'failed';
                        auto.failed++;
                    }

                    auto.currentIndex++;
                    if (auto.currentIndex < auto.total) {
                        auto.currentName = auto.contacts[auto.currentIndex].name;
                    } else {
                        auto.currentName = "";
                        auto.status = "completed";
                    }

                    saveData();
                    // Wait between sends to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 3000));
                } else if (contact) {
                    auto.skipped++;
                    auto.currentIndex++;
                    if (auto.currentIndex < auto.total) {
                        auto.currentName = auto.contacts[auto.currentIndex].name;
                    } else {
                        auto.currentName = "";
                        auto.status = "completed";
                    }
                    saveData();
                }
            } else {
                auto.status = "completed";
                auto.currentName = "";
                saveData();
            }
        }
    }
    
    // Loop again
    setTimeout(runAutomations, 2000);
}

runAutomations();

app.listen(port, () => {
    console.log(`Web server running at http://localhost:${port}`);
});
