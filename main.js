// Application State Management
const state = {
  currentView: 'landing',
  user: null, // { name, stageName, email }
  uploadedTrack: {
    title: '',
    artist: '',
    genre: '',
    description: '',
    fileName: '',
    fileSize: '',
    trackId: '',
    trackLink: ''
  },
  audioPlaying: false,
  audioDuration: 194, // fallback duration in seconds (3:14)
  currentTime: 0,
  audioMuted: false,
  audioVolume: 0.8
};

// Simulated URLs for views
const pathMapping = {
  landing: '/ar-listening-room',
  auth: '/ar-listening-room/auth',
  upload: '/ar-listening-room/upload',
  success: '/ar-listening-room/success',
  reviewer: '/track/'
};

// DOM Elements
const views = {
  landing: document.getElementById('view-landing'),
  auth: document.getElementById('view-auth'),
  upload: document.getElementById('view-upload'),
  success: document.getElementById('view-success'),
  reviewer: document.getElementById('view-reviewer')
};

const simulatedUrlPath = document.getElementById('simulated-url-path');
const localAudio = document.getElementById('local-audio-node');

let simulatedIntervalId = null;

function simulatePlaybackState() {
  if (state.audioPlaying) return;
  state.audioPlaying = true;
  
  const playBtn = document.getElementById('player-btn-play');
  const vinylDisc = document.getElementById('vinyl-disc')?.parentElement;
  const revPlayBtn = document.getElementById('rev-play-btn');
  
  if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
  if (vinylDisc) vinylDisc.classList.add('playing');
  if (revPlayBtn) revPlayBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
  
  simulatedIntervalId = setInterval(() => {
    state.currentTime += 1;
    if (state.currentTime >= state.audioDuration) {
      state.currentTime = 0;
      clearInterval(simulatedIntervalId);
      simulatedIntervalId = null;
      stopAllPlayback();
      return;
    }
    
    if (state.currentView === 'success') {
      updatePlaybackProgress(state.currentTime, state.audioDuration);
    } else if (state.currentView === 'reviewer') {
      updateReviewerPlaybackProgress(state.currentTime, state.audioDuration);
    }
  }, 1000);
}

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initDragAndDrop();
  initAudioPlayer();
  
  // Set default initial state from localStorage if available
  const savedUser = localStorage.getItem('hp_ar_user');
  if (savedUser) {
    state.user = JSON.parse(savedUser);
    document.getElementById('artist-name').value = state.user.stageName;
  }
});

// View Navigation Router
function navigateTo(viewName) {
  if (!views[viewName]) return;
  
  // Stop playback if switching views
  stopAllPlayback();
  
  // Hide all views
  Object.keys(views).forEach(key => {
    views[key].classList.remove('active');
  });
  
  // Show target view
  views[viewName].classList.add('active');
  state.currentView = viewName;
  
  // Update simulated URL bar
  if (viewName === 'reviewer') {
    simulatedUrlPath.textContent = `${pathMapping.reviewer}${state.uploadedTrack.trackId || 'AR-PREVIEW'}`;
  } else {
    simulatedUrlPath.textContent = pathMapping[viewName];
  }
  
  // Update Journey Steps indicator in Landing view
  updateJourneyIndicator(viewName);
  
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateJourneyIndicator(viewName) {
  const steps = document.querySelectorAll('.journey-step');
  if (steps.length === 0) return;
  
  // Clear states
  steps.forEach(step => {
    step.classList.remove('active', 'done');
  });
  
  if (viewName === 'landing') {
    steps[0].classList.add('done');
    steps[1].classList.add('active');
  } else if (viewName === 'auth') {
    steps[0].classList.add('done');
    steps[1].classList.add('active');
  } else if (viewName === 'upload') {
    steps[0].classList.add('done');
    steps[1].classList.add('done');
    steps[2].classList.add('active');
  } else if (viewName === 'success') {
    steps[0].classList.add('done');
    steps[1].classList.add('done');
    steps[2].classList.add('done');
    steps[3].classList.add('active');
  }
}

// Navigation Event Listeners
function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = btn.getAttribute('data-target');
      navigateTo(target);
    });
  });
  
  // Start Button Navigation Guard
  const startBtn = document.getElementById('start-journey-btn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (state.user) {
        navigateTo('upload');
      } else {
        navigateTo('auth');
      }
    });
  }
}

// 2. Authentication Flow
window.switchAuthTab = function(tabName) {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  
  if (tabName === 'login') {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    formLogin.classList.add('active');
    formRegister.classList.remove('active');
  } else {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    formRegister.classList.add('active');
    formLogin.classList.remove('active');
  }
};

window.handleAuth = function(event, type) {
  event.preventDefault();
  
  if (type === 'register') {
    const name = document.getElementById('register-name').value;
    const stageName = document.getElementById('register-stage').value;
    const email = document.getElementById('register-email').value;
    
    state.user = { name, stageName, email };
    localStorage.setItem('hp_ar_user', JSON.stringify(state.user));
    
    // Auto fill artist name in upload form
    document.getElementById('artist-name').value = stageName;
    
    showNotification(`Welcome, ${stageName}! Account created successfully.`);
  } else {
    const email = document.getElementById('login-email').value;
    // Simulate login retrieval
    state.user = {
      name: email.split('@')[0],
      stageName: email.split('@')[0].toUpperCase(),
      email: email
    };
    document.getElementById('artist-name').value = state.user.stageName;
    showNotification('Signed in successfully.');
  }
  
  navigateTo('upload');
};

// 3. File Upload Flow & Drag and Drop
let selectedFile = null;

function initDragAndDrop() {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const changeFileBtn = document.getElementById('change-file-btn');
  
  if (!dropZone) return;
  
  // Drag events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('dragover');
    }, false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('dragover');
    }, false);
  });
  
  // Drop event
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles(files);
  });
  
  // File input change
  fileInput.addEventListener('change', (e) => {
    handleFiles(fileInput.files);
  });
  
  // Browse click
  dropZone.addEventListener('click', (e) => {
    if (e.target !== changeFileBtn && !changeFileBtn.contains(e.target)) {
      fileInput.click();
    }
  });
  
  // Change file button
  changeFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });
}

function handleFiles(files) {
  if (files.length === 0) return;
  
  const file = files[0];
  
  // Validate file type
  const validTypes = ['audio/mp3', 'audio/wav', 'audio/mpeg', 'audio/x-m4a', 'audio/m4a'];
  const extension = file.name.split('.').pop().toLowerCase();
  const isValidExtension = ['mp3', 'wav', 'm4a'].includes(extension);
  
  if (!validTypes.includes(file.type) && !isValidExtension) {
    showErrorModal('Invalid File Type', 'Please upload a valid audio file in MP3, WAV, or M4A format.');
    return;
  }
  
  // Validate size (50MB)
  const maxSize = 50 * 1024 * 1024; // 50MB
  if (file.size > maxSize) {
    showErrorModal('File Too Large', 'Your file exceeds the 50MB limit. Please compress your track and try again.');
    return;
  }
  
  // Save file reference
  selectedFile = file;
  
  // Update Drop Zone UI
  document.getElementById('drop-zone-prompt').classList.add('hidden');
  document.getElementById('drop-zone-file').classList.remove('hidden');
  document.getElementById('selected-file-name').textContent = file.name;
  document.getElementById('selected-file-size').textContent = formatBytes(file.size);
  
  // Enable submit button
  document.getElementById('upload-submit-btn').removeAttribute('disabled');
  
  // Pre-fill track title if empty
  const trackTitleField = document.getElementById('track-title');
  if (!trackTitleField.value) {
    // Remove extension and make pretty
    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.'));
    trackTitleField.value = nameWithoutExt.replace(/[-_]/g, ' ');
  }
}

// Simulated upload procedure
window.startUploadSimulation = function(event) {
  event.preventDefault();
  
  if (!selectedFile) return;
  
  const progressOverlay = document.getElementById('upload-progress-overlay');
  const progressFill = document.getElementById('progress-fill');
  const progressPercent = document.getElementById('progress-percent');
  const statusTitle = document.getElementById('progress-status-title');
  const statusDesc = document.getElementById('progress-status-desc');
  const logsContainer = document.getElementById('progress-logs');
  
  // Capture Form Values
  state.uploadedTrack.title = document.getElementById('track-title').value;
  state.uploadedTrack.artist = document.getElementById('artist-name').value;
  state.uploadedTrack.genre = document.getElementById('track-genre').value;
  state.uploadedTrack.description = document.getElementById('track-desc').value;
  state.uploadedTrack.fileName = selectedFile.name;
  state.uploadedTrack.fileSize = formatBytes(selectedFile.size);
  
  // Clear and open modal
  progressOverlay.classList.remove('hidden');
  progressFill.style.width = '0%';
  progressPercent.textContent = '0%';
  logsContainer.innerHTML = '<div>[SYSTEM] Preparing secure transmission channel...</div>';
  
  const logs = [
    { percent: 10, msg: '[SYSTEM] Parsing audio frequency headers...' },
    { percent: 20, msg: '[SYSTEM] Stream optimizing encoding layers...' },
    { percent: 35, msg: '[NETWORK] Connecting to Hafrikplay A&R CDN node...' },
    { percent: 45, msg: '[NETWORK] Transmitting binary audio chunks...' },
    { percent: 60, msg: '[NETWORK] Uplink stable. 5.4MB/s transmission speed.' },
    { percent: 75, msg: '[SERVER] File fully received. Saving cache logs...' },
    { percent: 85, msg: '[SERVER] Validating track licensing encryption keys...' },
    { percent: 92, msg: '[DATABASE] Generating permanent shareable shortlink...' },
    { percent: 98, msg: '[SECURITY] Injecting verified reviewer session token...' }
  ];
  
  let currentPercent = 0;
  let logIndex = 0;
  
  const interval = setInterval(() => {
    currentPercent += Math.floor(Math.random() * 4) + 1;
    if (currentPercent >= 100) {
      currentPercent = 100;
      clearInterval(interval);
      
      // End simulation
      setTimeout(() => {
        progressOverlay.classList.add('hidden');
        completeUpload();
      }, 800);
    }
    
    // Update progress bar
    progressFill.style.width = `${currentPercent}%`;
    progressPercent.textContent = `${currentPercent}%`;
    
    // Status titles based on percent
    if (currentPercent < 30) {
      statusTitle.textContent = 'Encoding Audio Track...';
      statusDesc.textContent = 'Optimizing format parameters for digital streaming.';
    } else if (currentPercent < 75) {
      statusTitle.textContent = 'Uploading to Server...';
      statusDesc.textContent = 'Uploading files securely under artist-owner protection.';
    } else {
      statusTitle.textContent = 'Generating Track Link...';
      statusDesc.textContent = 'Creating authorized evaluation page for reviewers.';
    }
    
    // Add logs dynamically
    if (logIndex < logs.length && currentPercent >= logs[logIndex].percent) {
      const logDiv = document.createElement('div');
      logDiv.textContent = logs[logIndex].msg;
      logsContainer.appendChild(logDiv);
      logsContainer.scrollTop = logsContainer.scrollHeight;
      logIndex++;
    }
  }, 100);
};

function completeUpload() {
  // Generate random track code
  const randomId = Math.random().toString(36).substring(2, 8).toUpperCase();
  state.uploadedTrack.trackId = `AR-${randomId}`;
  state.uploadedTrack.trackLink = `https://hafrikplay.com/track/AR-${randomId}`;
  
  // Fill values in Success view
  document.getElementById('generated-link-text').textContent = state.uploadedTrack.trackLink;
  document.getElementById('preview-song-title').textContent = state.uploadedTrack.title;
  document.getElementById('preview-artist-name').textContent = state.uploadedTrack.artist;
  
  // Fill values in Reviewer view
  document.getElementById('rev-track-title').textContent = state.uploadedTrack.title;
  document.getElementById('rev-artist-name').textContent = state.uploadedTrack.artist;
  document.getElementById('rev-meta-genre').textContent = state.uploadedTrack.genre;
  document.getElementById('rev-meta-desc').textContent = state.uploadedTrack.description || 'No description provided by the artist.';
  
  const today = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('rev-meta-date').textContent = today.toLocaleDateString('en-US', options);
  
  // Set up visualizer waveform for reviewer view
  generateReviewerWaveform();
  
  // Navigate to success
  navigateTo('success');
  
  showNotification('Music upload successfully registered!');
}

// 4. Success View & Interactive Audio Player
function initAudioPlayer() {
  const scrubSlider = document.getElementById('player-scrub');
  const volumeSlider = document.getElementById('player-volume');
  
  // Listen to audio node events
  localAudio.addEventListener('timeupdate', () => {
    if (state.currentView === 'success') {
      updatePlaybackProgress(localAudio.currentTime, localAudio.duration);
    } else if (state.currentView === 'reviewer') {
      updateReviewerPlaybackProgress(localAudio.currentTime, localAudio.duration);
    }
  });
  
  localAudio.addEventListener('loadedmetadata', () => {
    state.audioDuration = localAudio.duration;
    document.getElementById('player-time-duration').textContent = formatTime(localAudio.duration);
    document.getElementById('rev-time-duration').textContent = formatTime(localAudio.duration);
  });
}

function stopAllPlayback() {
  localAudio.pause();
  state.audioPlaying = false;
  
  if (simulatedIntervalId) {
    clearInterval(simulatedIntervalId);
    simulatedIntervalId = null;
  }
  
  // Reset buttons
  const playBtn = document.getElementById('player-btn-play');
  const vinylDisc = document.getElementById('vinyl-disc')?.parentElement;
  const revPlayBtn = document.getElementById('rev-play-btn');
  
  if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
  if (vinylDisc) vinylDisc.classList.remove('playing');
  if (revPlayBtn) revPlayBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
}

window.togglePreviewPlayback = function() {
  const playBtn = document.getElementById('player-btn-play');
  const vinylDisc = document.getElementById('vinyl-disc').parentElement;
  
  if (state.audioPlaying) {
    // Pause
    stopAllPlayback();
  } else {
    // Play audio
    localAudio.volume = state.audioVolume;
    localAudio.play()
      .then(() => {
        state.audioPlaying = true;
        playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        vinylDisc.classList.add('playing');
      })
      .catch(err => {
        // Fallback simulation if browser blocks autoplay
        console.warn('Audio play blocked, entering simulated playback: ', err);
        simulatePlaybackState();
      });
  }
};

function updatePlaybackProgress(currentTime, duration) {
  const scrubSlider = document.getElementById('player-scrub');
  const timeCurrentLabel = document.getElementById('player-time-current');
  const timeDurationLabel = document.getElementById('player-time-duration');
  
  if (!duration) duration = state.audioDuration;
  
  const percentage = (currentTime / duration) * 100;
  scrubSlider.value = percentage;
  
  timeCurrentLabel.textContent = formatTime(currentTime);
  timeDurationLabel.textContent = formatTime(duration);
}

window.handleScrub = function(value) {
  const duration = localAudio.duration || state.audioDuration;
  const newTime = (value / 100) * duration;
  if (simulatedIntervalId) {
    state.currentTime = newTime;
    updatePlaybackProgress(newTime, duration);
  } else {
    localAudio.currentTime = newTime;
  }
};

window.mutePlayback = function() {
  const volIcon = document.querySelector('.volume-icon');
  
  if (localAudio.muted) {
    localAudio.muted = false;
    volIcon.className = 'fa-solid fa-volume-high volume-icon';
    document.getElementById('player-volume').value = state.audioVolume * 100;
  } else {
    localAudio.muted = true;
    volIcon.className = 'fa-solid fa-volume-xmark volume-icon';
    document.getElementById('player-volume').value = 0;
  }
};

window.changeVolume = function(value) {
  const volIcon = document.querySelector('.volume-icon');
  const volPercent = value / 100;
  localAudio.volume = volPercent;
  state.audioVolume = volPercent;
  
  if (volPercent === 0) {
    volIcon.className = 'fa-solid fa-volume-xmark volume-icon';
  } else if (volPercent < 0.4) {
    volIcon.className = 'fa-solid fa-volume-low volume-icon';
  } else {
    volIcon.className = 'fa-solid fa-volume-high volume-icon';
  }
};

window.copyTrackLink = function() {
  const linkText = document.getElementById('generated-link-text').textContent;
  const copyBtn = document.getElementById('btn-copy-link');
  
  navigator.clipboard.writeText(linkText).then(() => {
    // Visual Feedback
    copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> <span>Copied!</span>';
    copyBtn.classList.add('copied');
    
    showNotification('Link copied to clipboard! Paste it into the A&R form.');
    
    setTimeout(() => {
      copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> <span>Copy Link</span>';
      copyBtn.classList.remove('copied');
    }, 2500);
  }).catch(err => {
    console.error('Failed to copy text: ', err);
    showNotification('Error copying link. Please select and copy manually.');
  });
};

// 5. Reviewer View & Waveform visualization
function generateReviewerWaveform() {
  const container = document.getElementById('rev-visualizer-wave');
  if (!container) return;
  
  container.innerHTML = '';
  const numBars = 45;
  
  for (let i = 0; i < numBars; i++) {
    const bar = document.createElement('div');
    bar.className = 'wave-bar';
    
    // Generate height from 20% to 90%
    const height = Math.floor(Math.random() * 70) + 20;
    bar.style.height = `${height}%`;
    
    container.appendChild(bar);
  }
  
  // Set up container-level click handler for smooth, touch-friendly scrubbing
  container.onclick = (e) => {
    const rect = container.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const scrubPercent = Math.min(100, Math.max(0, (clickX / rect.width) * 100));
    handleReviewerScrub(scrubPercent);
  };
}

window.simulateReviewerNavigation = function() {
  navigateTo('reviewer');
};

window.toggleReviewerPlayback = function() {
  const playBtn = document.getElementById('rev-play-btn');
  
  if (state.audioPlaying) {
    // Pause
    stopAllPlayback();
  } else {
    localAudio.volume = state.audioVolume;
    localAudio.play()
      .then(() => {
        state.audioPlaying = true;
        playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
      })
      .catch(err => {
        console.warn('Audio play blocked: ', err);
        simulatePlaybackState();
      });
  }
};

function updateReviewerPlaybackProgress(currentTime, duration) {
  const scrubSlider = document.getElementById('rev-scrub');
  const timeCurrentLabel = document.getElementById('rev-time-current');
  const timeDurationLabel = document.getElementById('rev-time-duration');
  
  if (!duration) duration = state.audioDuration;
  
  const percentage = (currentTime / duration) * 100;
  scrubSlider.value = percentage;
  
  timeCurrentLabel.textContent = formatTime(currentTime);
  timeDurationLabel.textContent = formatTime(duration);
  
  // Highlight wave bars based on playback percentage
  const bars = document.querySelectorAll('.wave-bar');
  const playedCount = Math.floor((percentage / 100) * bars.length);
  
  bars.forEach((bar, index) => {
    if (index < playedCount) {
      bar.classList.add('played');
      bar.classList.remove('active');
    } else if (index === playedCount && state.audioPlaying) {
      bar.classList.add('active');
      bar.classList.remove('played');
      
      // Mini dancing effect for the active bar
      const baseHeight = parseFloat(bar.style.height);
      const wiggle = (Math.sin(Date.now() / 100) * 10) + baseHeight;
      bar.style.height = `${Math.min(95, Math.max(15, wiggle))}%`;
    } else {
      bar.classList.remove('played', 'active');
    }
  });
}

window.handleReviewerScrub = function(value) {
  const duration = localAudio.duration || state.audioDuration;
  const newTime = (value / 100) * duration;
  if (simulatedIntervalId) {
    state.currentTime = newTime;
    updateReviewerPlaybackProgress(newTime, duration);
  } else {
    localAudio.currentTime = newTime;
    updateReviewerPlaybackProgress(newTime, duration);
  }
};

window.changeReviewerVolume = function(value) {
  const volIcon = document.getElementById('rev-vol-icon');
  const volPercent = value / 100;
  localAudio.volume = volPercent;
  state.audioVolume = volPercent;
  
  if (volPercent === 0) {
    volIcon.className = 'fa-solid fa-volume-xmark volume-icon';
  } else if (volPercent < 0.4) {
    volIcon.className = 'fa-solid fa-volume-low volume-icon';
  } else {
    volIcon.className = 'fa-solid fa-volume-high volume-icon';
  }
};

// Utilities & Helpers
function formatBytes(bytes, decimals = 1) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function formatTime(secs) {
  if (isNaN(secs)) return '0:00';
  const minutes = Math.floor(secs / 60);
  const seconds = Math.floor(secs % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function showNotification(message) {
  const notif = document.createElement('div');
  notif.style.position = 'fixed';
  notif.style.bottom = '2rem';
  notif.style.right = '2rem';
  notif.style.backgroundColor = 'rgba(139, 92, 246, 0.95)';
  notif.style.border = '1px solid rgba(255, 255, 255, 0.15)';
  notif.style.color = '#fff';
  notif.style.padding = '0.9rem 1.8rem';
  notif.style.borderRadius = '8px';
  notif.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.4)';
  notif.style.zIndex = '300';
  notif.style.fontFamily = 'Outfit, sans-serif';
  notif.style.fontWeight = '600';
  notif.style.fontSize = '0.9rem';
  notif.style.display = 'flex';
  notif.style.alignItems = 'center';
  notif.style.gap = '0.5rem';
  notif.innerHTML = `<i class="fa-solid fa-circle-info"></i> ${message}`;
  
  document.body.appendChild(notif);
  
  // Slide in effect
  notif.style.opacity = '0';
  notif.style.transform = 'translateY(20px)';
  notif.style.transition = 'all 0.3s ease';
  
  setTimeout(() => {
    notif.style.opacity = '1';
    notif.style.transform = 'translateY(0)';
  }, 50);
  
  setTimeout(() => {
    notif.style.opacity = '0';
    notif.style.transform = 'translateY(20px)';
    setTimeout(() => {
      document.body.removeChild(notif);
    }, 300);
  }, 4000);
}

function showErrorModal(title, msg) {
  const modal = document.createElement('div');
  modal.className = 'upload-overlay';
  modal.innerHTML = `
    <div class="progress-card glass-panel" style="max-width: 420px; border-color: rgba(239, 68, 68, 0.3);">
      <div class="file-icon-circle" style="color: #ef4444; background-color: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.2);">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 style="color: #f87171;">${title}</h3>
      <p style="font-size: 0.9rem; color: var(--text-muted); line-height: 1.5;">${msg}</p>
      <button class="btn btn-secondary" style="margin-top: 1rem; width: 100%;" onclick="this.closest('.upload-overlay').remove()">Dismiss</button>
    </div>
  `;
  document.body.appendChild(modal);
}

window.showSupportModal = function(e) {
  if (e) e.preventDefault();
  const modal = document.createElement('div');
  modal.className = 'upload-overlay';
  modal.innerHTML = `
    <div class="progress-card glass-panel" style="max-width: 500px; text-align: left; align-items: flex-start; gap: 1rem; position: relative;">
      <h3 style="font-size: 1.4rem; color: var(--accent-cyan); display: flex; align-items: center; gap: 0.5rem; font-family: 'Outfit', sans-serif;">
        <i class="fa-solid fa-circle-question"></i> Support & FAQ
      </h3>
      <div style="font-size: 0.85rem; line-height: 1.5; color: var(--text-muted); display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-height: 320px; overflow-y: auto; padding-right: 0.5rem;">
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.15rem;">Q: How do I sign in or create an account?</strong>
          <p>Register with your full artist name and email on the "Create Account" tab. If you already have a Hafrikplay account, use "Sign In".</p>
        </div>
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.15rem;">Q: What file formats are supported?</strong>
          <p>We support high-quality MP3, WAV, and M4A audio files up to a maximum file size of 50MB.</p>
        </div>
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.15rem;">Q: What should I do if my upload fails?</strong>
          <p>Check your internet connection, ensure your file fits size guidelines, and try again. For system issues, contact support below.</p>
        </div>
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.15rem;">Q: How long are submission links active?</strong>
          <p>All track links remain active for exactly 90 days. After this duration, tracks are purged to protect copyright.</p>
        </div>
        <hr style="border: none; border-top: 1px solid var(--border-color); margin: 0.5rem 0;">
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.25rem;">Need Escalation Support?</strong>
          <p>• A&R Selection Queries: <a href="mailto:hello@anrlisteningroom.com" style="color: var(--accent-purple-hover); text-decoration: none;">hello@anrlisteningroom.com</a></p>
          <p>• Technical Upload Issues: <a href="mailto:support@hafrikplay.com" style="color: var(--accent-cyan-hover); text-decoration: none;">support@hafrikplay.com</a></p>
        </div>
      </div>
      <button class="btn btn-secondary" style="margin-top: 0.5rem; width: 100%;" onclick="this.closest('.upload-overlay').remove()">Close</button>
    </div>
  `;
  document.body.appendChild(modal);
};

window.showTermsModal = function(e) {
  if (e) e.preventDefault();
  const modal = document.createElement('div');
  modal.className = 'upload-overlay';
  modal.innerHTML = `
    <div class="progress-card glass-panel" style="max-width: 480px; text-align: left; align-items: flex-start; gap: 1.25rem; position: relative;">
      <h3 style="font-size: 1.4rem; color: var(--accent-purple-hover); display: flex; align-items: center; gap: 0.5rem; font-family: 'Outfit', sans-serif;">
        <i class="fa-solid fa-scale-balanced"></i> Terms of Use & Privacy
      </h3>
      <div style="font-size: 0.85rem; line-height: 1.6; color: var(--text-muted); display: flex; flex-direction: column; gap: 1rem; width: 100%;">
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.25rem;">© Music Ownership Clarification</strong>
          <p>Uploading or submitting a song for programme consideration does not transfer ownership of the song to A&R Listening Room or Hafrikplay. Artists retain full, undivided copyright ownership of all submitted files.</p>
        </div>
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.25rem;">Authorized Reviewer License</strong>
          <p>By submitting your music, you grant authorized A&R Listening Room representatives a limited license to stream and evaluate your track for Selection Season Two. Tracks are hidden from public indexing.</p>
        </div>
        <div>
          <strong style="color: var(--text-main); display: block; margin-bottom: 0.25rem;">90-Day Data Retention Policy</strong>
          <p>To conclude the evaluation cycles, audio files and access links remain accessible on Hafrikplay servers for 90 days post-upload. Upon expiry, files are permanently purged to protect artist intellectual property.</p>
        </div>
      </div>
      <button class="btn btn-secondary" style="margin-top: 0.5rem; width: 100%;" onclick="this.closest('.upload-overlay').remove()">Close</button>
    </div>
  `;
  document.body.appendChild(modal);
};
