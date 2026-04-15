const express = require('express');
const { exec } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');
const app = express();

app.set('view engine', 'ejs');
app.set('views', __dirname);
app.use(express.static(__dirname));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
    res.redirect('/user');
});

app.get('/user', (req, res) => {
    res.render('user/user');
});

app.get('/admin', (req, res) => {
    res.render('admin/admin');
});

app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin') {
        res.json({ success: true, token: 'admin-token-' + Date.now() });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

app.get('/api/plans', (req, res) => {
    const priceFile = path.join(__dirname, 'data', 'price.json');
    if (fs.existsSync(priceFile)) {
        const data = fs.readFileSync(priceFile, 'utf8');
        const packages = JSON.parse(data);
        if (packages.length > 0) {
            return res.json(packages);
        }
    }
    res.json([
        { id: 1, time: '30 Minutes', price: 5 },
        { id: 2, time: '1 Hour', price: 10 },
        { id: 3, time: '2 Hours', price: 15 },
        { id: 4, time: '3 Hours', price: 20 },
        { id: 5, time: '24 Hours', price: 30 }
    ]);
});

app.post('/api/packages', (req, res) => {
    let packages = req.body;
    
    console.log('Received packages:', JSON.stringify(packages));
    
    if (!Array.isArray(packages)) {
        packages = packages.packages || [];
    }
    
    const dataDir = path.join(__dirname, 'data');
    const priceFile = path.join(dataDir, 'price.json');
    
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    
    const formattedPackages = packages.map((p, index) => ({
        id: index + 1,
        name: p.name || '',
        ip: p.ip || '',
        phone: p.phone || '',
        time: p.timeLabel || p.time,
        timeMinutes: p.timeMinutes || parseInt(p.time),
        price: p.amount || p.price
    }));
    
    try {
        fs.writeFileSync(priceFile, JSON.stringify(formattedPackages, null, 2));
        console.log('Saved to:', priceFile);
        console.log('Content:', JSON.stringify(formattedPackages));
        res.json({ success: true, packages: formattedPackages });
    } catch (err) {
        console.error('Error saving:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

app.get('/api/packages', (req, res) => {
    const priceFile = path.join(__dirname, 'data', 'price.json');
    if (fs.existsSync(priceFile)) {
        const data = fs.readFileSync(priceFile, 'utf8');
        res.json(JSON.parse(data));
    } else {
        res.json([]);
    }
});

app.get('/api/devices', (req, res) => {
    const platform = os.platform();
    let cmd;
    
    if (platform === 'win32') {
        cmd = 'arp -a';
    } else {
        cmd = 'arp -a';
    }
    
    exec(cmd, { encoding: 'utf8' }, (error, stdout, stderr) => {
        if (error) {
            return res.json([]);
        }
        
        const devices = [];
        const lines = stdout.split('\n');
        const ipPattern = /(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F-]{17})/;
        
        for (const line of lines) {
            const match = line.match(ipPattern);
            if (match) {
                const ip = match[1];
                const mac = match[2].toUpperCase();
                
                if (ip !== '255.255.255.255' && !mac.startsWith('FF-FF-FF-FF-FF-FF')) {
                    let name = 'Unknown Device';
                    if (mac.startsWith('B4-22-C1')) name = 'MacBook Pro';
                    else if (mac.startsWith('A2-4B-F1')) name = 'iPhone';
                    else if (mac.startsWith('00-1A-2B')) name = 'Windows PC';
                    else if (mac.startsWith('DC-A6-32')) name = 'Raspberry Pi';
                    else if (mac.startsWith('00-0C-29')) name = 'VMWare VM';
                    else if (mac.startsWith('08-00-27')) name = 'VirtualBox VM';
                    else if (mac.startsWith('34-80-B3') || mac.startsWith('4C-32-D5') || mac.startsWith('50-01-BB') || mac.startsWith('94-05-71')) name = 'Android Device';
                    else if (mac.startsWith('9C-5C-8E') || mac.startsWith('F4-F5-D8') || mac.startsWith('10-2A-B3')) name = 'Samsung Phone';
                    else if (mac.startsWith('00-1F-3A') || mac.startsWith('00-26-37')) name = 'Nokia Phone';
                    else if (mac.startsWith('34-29-12') || mac.startsWith('9C-99-A0')) name = 'OnePlus';
                    else if (mac.startsWith('00-04-4B') || mac.startsWith('58-48-22')) name = 'Dell Laptop';
                    
                    devices.push({
                        name: name,
                        ip: ip,
                        mac: mac.replace(/-/g, ':')
                    });
                }
            }
        }
        
        res.json(devices);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`WiFi Gateway running at http://localhost:${PORT}`);
    console.log(`User page: http://localhost:${PORT}/user`);
    console.log(`Admin page: http://localhost:${PORT}/admin`);
});