const express = require('express');
const cors = require('cors');
const youtubedl = require('youtube-dl-exec');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname)));

app.get('/api/info', async (req, res) => {
    try {
        const videoURL = req.query.url;
        if (!videoURL) {
            return res.status(400).json({ error: 'Missing YouTube URL' });
        }

        const info = await youtubedl(videoURL, {
            dumpJson: true,
            noWarnings: true,
            noCallHome: true,
            noCheckCertificate: true,
            preferFreeFormats: true,
            youtubeSkipDashManifest: true,
        });
        
        const videoDetails = {
            title: info.title,
            thumbnail: info.thumbnail,
            durationSeconds: info.duration,
            author: info.uploader
        };

        res.json(videoDetails);
    } catch (error) {
        console.error("Error fetching video info:", error);
        res.status(500).json({ error: 'Failed to fetch video information.' });
    }
});

app.get('/api/download', async (req, res) => {
    try {
        const videoURL = req.query.url;
        if (!videoURL) {
            return res.status(400).send('Missing YouTube URL');
        }

        // Fetch info to get the title for the filename
        const info = await youtubedl(videoURL, { dumpJson: true });
        let title = info.title.replace(/[^\w\s]/gi, ''); 

        res.header('Content-Disposition', `attachment; filename="${title}.mp3"`);

        // Stream the audio directly to the response
        const subprocess = youtubedl.exec(videoURL, {
            output: '-', // stdout
            format: 'bestaudio',
            noWarnings: true,
            noCallHome: true,
            noCheckCertificate: true,
            quiet: true,
        });

        subprocess.stdout.pipe(res);
        
        subprocess.on('error', (err) => {
            console.error("Stream error:", err);
            if (!res.headersSent) res.status(500).send('Stream error.');
        });

    } catch (error) {
        console.error("Error downloading video:", error);
        if (!res.headersSent) res.status(500).send('Failed to download video.');
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
