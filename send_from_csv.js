const fs = require('fs');
const csv = require('csv-parser');
const { Client, LocalAuth } = require('./index');

const CSV_FILE = 'contacts.csv';
const results = [];

const client = new Client({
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
    }
});

client.on('qr', () => {
    console.log('Authentication required! Please run node example.js or node server.js first to scan the QR code.');
    process.exit(1);
});

client.on('ready', async () => {
    console.log('Client is ready. Reading CSV...');
    
    fs.createReadStream(CSV_FILE)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
            console.log(`Found ${results.length} contacts to message.`);
            
            for (const row of results) {
                let number = row.phone;
                let message = row.message;

                if (!number || !message) {
                    console.log('Skipping row due to missing phone or message:', row);
                    continue;
                }

                // Sanitize number (remove + or spaces)
                number = number.replace(/\D/g, '');
                
                // Add @c.us suffix required by whatsapp-web.js
                const chatId = `${number}@c.us`;

                try {
                    await client.sendMessage(chatId, message);
                    console.log(`✅ Sent message to ${number}`);
                } catch (err) {
                    console.error(`❌ Failed to send to ${number}:`, err.message);
                }

                // Delay between messages (e.g. 3 seconds) to prevent spam bans
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
            
            console.log('Done sending all messages. Closing client...');
            await client.destroy();
            process.exit(0);
        });
});

client.initialize();
