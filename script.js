document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('converter-form');
    const urlInput = document.getElementById('youtube-url');
    const errorMessage = document.getElementById('error-message');
    
    const statusContainer = document.getElementById('status-container');
    const videoInfo = document.getElementById('video-info');
    const videoTitle = document.getElementById('video-title');
    const videoDuration = document.getElementById('video-duration');
    const thumbnailPreview = document.getElementById('thumbnail-preview');
    
    const progressArea = document.getElementById('progress-area');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const progressPercentage = document.getElementById('progress-percentage');
    
    const resultActions = document.getElementById('result-actions');
    const downloadBtn = document.getElementById('download-btn');
    const convertAnotherBtn = document.getElementById('convert-another-btn');

    let currentVideoUrl = '';

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        currentVideoUrl = urlInput.value.trim();
        hideError();
        startConversionUI();
        
        try {
            // 1. Fetch Video Info from Backend
            progressText.textContent = "Fetching video details from server...";
            progressBar.style.width = "20%";
            progressPercentage.textContent = "20%";
            
            const response = await fetch(`/api/info?url=${encodeURIComponent(currentVideoUrl)}`);
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Failed to fetch video details.');
            }
            
            const data = await response.json();
            
            // 2. Update UI with real data
            progressBar.style.width = "60%";
            progressPercentage.textContent = "60%";
            progressText.textContent = "Preparing audio stream...";
            
            videoTitle.textContent = data.title;
            const minutes = Math.floor(data.durationSeconds / 60);
            const seconds = data.durationSeconds % 60;
            videoDuration.textContent = `${minutes}:${seconds.toString().padStart(2, '0')} • ${data.author}`;
            
            if (data.thumbnail) {
                thumbnailPreview.style.backgroundImage = `url(${data.thumbnail})`;
                thumbnailPreview.innerHTML = ''; 
            }
            
            videoInfo.classList.remove('hidden');

            // 3. Finish Preparing
            setTimeout(() => {
                progressBar.style.width = "100%";
                progressPercentage.textContent = "100%";
                progressText.textContent = "Ready!";
                
                setTimeout(() => {
                    progressArea.classList.add('hidden');
                    resultActions.classList.remove('hidden');
                }, 500);
            }, 800);

        } catch (error) {
            console.error(error);
            resetUI();
            showError(error.message);
        }
    });

    convertAnotherBtn.addEventListener('click', () => {
        resetUI();
    });

    downloadBtn.addEventListener('click', () => {
        // Trigger actual download via the backend
        if (currentVideoUrl) {
            window.location.href = `/api/download?url=${encodeURIComponent(currentVideoUrl)}`;
        }
    });

    function showError(msg) {
        errorMessage.textContent = msg;
        errorMessage.classList.remove('hidden');
        urlInput.style.borderColor = 'var(--error)';
    }

    function hideError() {
        errorMessage.classList.add('hidden');
        urlInput.style.borderColor = 'var(--glass-border)';
    }

    function resetUI() {
        form.classList.remove('hidden');
        urlInput.value = '';
        currentVideoUrl = '';
        statusContainer.classList.add('hidden');
        videoInfo.classList.add('hidden');
        resultActions.classList.add('hidden');
        progressArea.classList.remove('hidden');
        progressBar.style.width = '0%';
        progressPercentage.textContent = '0%';
        progressText.textContent = 'Starting up...';
        
        // Reset placeholder
        thumbnailPreview.style.backgroundImage = 'none';
        thumbnailPreview.innerHTML = '<i class="fa-solid fa-music"></i>';
        videoTitle.textContent = "Analyzing Video...";
        videoDuration.textContent = "--:--";
    }

    function startConversionUI() {
        form.classList.add('hidden');
        statusContainer.classList.remove('hidden');
        progressArea.classList.remove('hidden');
        resultActions.classList.add('hidden');
        progressBar.style.width = '5%';
        progressPercentage.textContent = '5%';
        progressText.textContent = 'Connecting to server...';
    }
});
