const express = require('express');
const cors = require('cors');
const youtubedl = require('youtube-dl-exec');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuration for anti-bot measures
const PROXY_URL = process.env.PROXY_URL || ''; 
const COOKIES_FILE = path.join(__dirname, 'cookies.txt');

// Helper to build youtube-dl options dynamically
function getBaseOptions() {
    const options = {
        noWarnings: true,
        noCallHome: true,
        noCheckCertificate: true,
        preferFreeFormats: true,
        youtubeSkipDashManifest: true,
    };

    // Add proxy if configured
    if (PROXY_URL) {
        options.proxy = PROXY_URL;
        console.log("Routing request through proxy.");
    }

    // Add cookies if the file exists
    if (fs.existsSync(COOKIES_FILE)) {
        options.cookies = COOKIES_FILE;
        console.log("Using cookies.txt for authentication.");
    }

    return options;
}

app.use(cors());
app.use(express.static(path.join(__dirname)));

app.get('/api/info', async (req, res) => {
    try {
        const videoURL = req.query.url;
        if (!videoURL) {
            return res.status(400).json({ error: 'Missing YouTube URL' });
        }

        const options = {
            ...getBaseOptions(),
            dumpJson: true,
        };

        const info = await youtubedl(videoURL, options);
        
        const videoDetails = {
            title: info.title,
            thumbnail: info.thumbnail,
            durationSeconds: info.duration,
            author: info.uploader
        };

        res.json(videoDetails);
    } catch (error) {
        console.error("Error fetching video info:", error.message || error);
        res.status(500).json({ error: 'Failed to fetch video information. YouTube might be blocking the request.' });
    }
});

app.get('/api/download', async (req, res) => {
    try {
        const videoURL = req.query.url;
        if (!videoURL) {
            return res.status(400).send('Missing YouTube URL');
        }

        const infoOptions = { ...getBaseOptions(), dumpJson: true };
        const info = await youtubedl(videoURL, infoOptions);
        let title = info.title.replace(/[^\w\s]/gi, ''); 

        res.header('Content-Disposition', `attachment; filename="${title}.mp3"`);

        const streamOptions = {
            ...getBaseOptions(),
            output: '-', // stdout
            format: 'bestaudio',
            quiet: true,
        };

        const subprocess = youtubedl.exec(videoURL, streamOptions);

        subprocess.stdout.pipe(res);
        
        subprocess.on('error', (err) => {
            console.error("Stream error:", err);
            if (!res.headersSent) res.status(500).send('Stream error.');
        });

    } catch (error) {
        console.error("Error downloading video:", error.message || error);
        if (!res.headersSent) res.status(500).send('Failed to download video.');
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    if (PROXY_URL) console.log(`Proxy configured: ${PROXY_URL}`);
    if (fs.existsSync(COOKIES_FILE)) console.log(`Cookies file detected and will be used.`);
});
