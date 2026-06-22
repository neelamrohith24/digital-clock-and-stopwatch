/**
 * CHRONOS - Premium Digital Clock & Stopwatch
 * Main Application Logic
 */
document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  
  // Navigation & Tabs
  const tabClock = document.getElementById('tab-clock');
  const tabStopwatch = document.getElementById('tab-stopwatch');
  const panelClock = document.getElementById('panel-clock');
  const panelStopwatch = document.getElementById('panel-stopwatch');
  
  // Theme Selector
  const themeDots = document.querySelectorAll('.theme-dot');
  
  // Digital Clock
  const clockHours = document.getElementById('clock-hours');
  const clockMinutes = document.getElementById('clock-minutes');
  const clockSeconds = document.getElementById('clock-seconds');
  const clockAmPm = document.getElementById('clock-ampm');
  const clockDay = document.getElementById('clock-day');
  const clockDate = document.getElementById('clock-date');
  const btnFormat12 = document.getElementById('btn-format-12');
  const btnFormat24 = document.getElementById('btn-format-24');
  // Stopwatch
  const stopwatchTime = document.getElementById('stopwatch-time');
  const stopwatchMs = document.getElementById('stopwatch-ms');
  const stopwatchRing = document.getElementById('stopwatch-ring');
  const btnStopwatchStart = document.getElementById('btn-stopwatch-start');
  const btnStopwatchLap = document.getElementById('btn-stopwatch-lap');
  const btnStopwatchReset = document.getElementById('btn-stopwatch-reset');
  const lapsList = document.getElementById('laps-list');
  const iconPlayPause = document.getElementById('icon-play-pause');
  const labelStart = document.getElementById('label-start');
  // --- State Configuration ---
  let activeTab = 'clock';
  let is24HourFormat = false; // Default to 12H
  // Stopwatch Variables
  let stopwatchState = 'idle'; // 'idle', 'running', 'paused'
  let stopwatchStartTime = 0;
  let stopwatchElapsedTime = 0;
  let stopwatchAnimationId = null;
  // Laps Data
  let laps = []; // Array of lap durations
  let lapStartTime = 0;
  // SVG Ring Circumference Calculations
  // r=100 -> circumference = 2 * Math.PI * 100 = ~628.318
  const ringCircumference = 2 * Math.PI * 100;
  stopwatchRing.style.strokeDasharray = ringCircumference;
  stopwatchRing.style.strokeDashoffset = ringCircumference;
  // ==========================================
  // 1. NAVIGATION & TAB SWITCHING
  // ==========================================
  function switchTab(targetTab) {
    if (activeTab === targetTab) return;
    
    // Toggle Active buttons
    if (targetTab === 'clock') {
      tabClock.classList.add('active');
      tabClock.setAttribute('aria-selected', 'true');
      tabStopwatch.classList.remove('active');
      tabStopwatch.setAttribute('aria-selected', 'false');
      
      panelClock.classList.add('active');
      panelStopwatch.classList.remove('active');
    } else {
      tabStopwatch.classList.add('active');
      tabStopwatch.setAttribute('aria-selected', 'true');
      tabClock.classList.remove('active');
      tabClock.setAttribute('aria-selected', 'false');
      
      panelStopwatch.classList.add('active');
      panelClock.classList.remove('active');
    }
    
    activeTab = targetTab;
  }
  tabClock.addEventListener('click', () => switchTab('clock'));
  tabStopwatch.addEventListener('click', () => switchTab('stopwatch'));
  // ==========================================
  // 2. THEME SELECTION & SYSTEM CACHE
  // ==========================================
  function setTheme(themeName) {
    // Remove all theme classes from body
    document.body.className = '';
    
    // Add new theme class
    document.body.classList.add(`theme-${themeName}`);
    
    // Update active dot in picker
    themeDots.forEach(dot => {
      if (dot.dataset.theme === themeName) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
    // Save choice to localStorage
    localStorage.setItem('chronos-theme', themeName);
  }
  themeDots.forEach(dot => {
    dot.addEventListener('click', (e) => {
      const selectedTheme = e.target.dataset.theme;
      setTheme(selectedTheme);
    });
  });
  // Load theme from memory (fallback to 'cyan')
  const savedTheme = localStorage.getItem('chronos-theme') || 'cyan';
  setTheme(savedTheme);
  // ==========================================
  // 3. DIGITAL CLOCK LOGIC
  // ==========================================
  function updateClock() {
    const now = new Date();
    
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    // 12-Hour format details
    if (!is24HourFormat) {
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // The hour '0' should be '12'
      clockAmPm.textContent = ampm;
      clockAmPm.style.display = 'inline-block';
    } else {
      clockAmPm.style.display = 'none';
    }
    
    // Pad hours (with space/zero logic depending on preference, zero padding is cleaner)
    const formattedHours = String(hours).padStart(2, '0');
    // Update time readouts
    clockHours.textContent = formattedHours;
    clockMinutes.textContent = minutes;
    clockSeconds.textContent = seconds;
    // Date formatting (Monday, June 22, 2026)
    const dayOptions = { weekday: 'long' };
    const dateOptions = { month: 'long', day: 'numeric', year: 'numeric' };
    
    clockDay.textContent = now.toLocaleDateString('en-US', dayOptions);
    clockDate.textContent = now.toLocaleDateString('en-US', dateOptions);
  }
  // Hook up 12H/24H format button controls
  btnFormat12.addEventListener('click', () => {
    if (!is24HourFormat) return;
    is24HourFormat = false;
    btnFormat12.classList.add('active');
    btnFormat24.classList.remove('active');
    updateClock();
  });
  btnFormat24.addEventListener('click', () => {
    if (is24HourFormat) return;
    is24HourFormat = true;
    btnFormat24.classList.add('active');
    btnFormat12.classList.remove('active');
    updateClock();
  });
  // Start the clock updates
  setInterval(updateClock, 1000);
  updateClock(); // Initial run immediately
  // ==========================================
  // 4. STOPWATCH LOGIC (HIGH PRECISION)
  // ==========================================
  function formatStopwatchTime(timeInMs) {
    const totalSeconds = Math.floor(timeInMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const ms = Math.floor((timeInMs % 1000) / 10); // Display 2 digits of milliseconds
    const formattedMins = String(minutes).padStart(2, '0');
    const formattedSecs = String(seconds).padStart(2, '0');
    const formattedMs = String(ms).padStart(2, '0');
    return {
      mainTime: `${formattedMins}:${formattedSecs}`,
      msPart: `.${formattedMs}`
    };
  }
  function renderStopwatchFrame(timestamp) {
    if (stopwatchState !== 'running') return;
    // Time elapsed since we hit 'Start' in the current session
    const currentElapsedTime = performance.now() - stopwatchStartTime;
    const totalTime = stopwatchElapsedTime + currentElapsedTime;
    // Update digital displays
    const formatted = formatStopwatchTime(totalTime);
    stopwatchTime.textContent = formatted.mainTime;
    stopwatchMs.textContent = formatted.msPart;
    // Animate radial ring progress: represents the fraction of the current minute (0-60s)
    // to give a smooth mechanical sweep second-hand appearance.
    const elapsedSeconds = totalTime / 1000;
    const progressSeconds = elapsedSeconds % 60;
    const progressFraction = progressSeconds / 60;
    const offset = ringCircumference - (progressFraction * ringCircumference);
    stopwatchRing.style.strokeDashoffset = offset;
    // Schedule next animation frame
    stopwatchAnimationId = requestAnimationFrame(renderStopwatchFrame);
  }
  function startStopwatch() {
    stopwatchState = 'running';
    stopwatchStartTime = performance.now();
    
    // Adjust button styles
    btnStopwatchStart.classList.remove('btn-primary');
    btnStopwatchStart.classList.add('btn-secondary');
    labelStart.textContent = 'Pause';
    
    // Update Play/Pause SVG to Pause
    iconPlayPause.innerHTML = `
      <rect x="6" y="4" width="4" height="16"></rect>
      <rect x="14" y="4" width="4" height="16"></rect>
    `;
    // Enable lap, disable/enable reset (disabled when running)
    btnStopwatchLap.disabled = false;
    btnStopwatchReset.disabled = true;
    // Keep track of current lap starting anchor
    if (laps.length === 0) {
      lapStartTime = 0;
    }
    // Launch high-precision timing cycle
    stopwatchAnimationId = requestAnimationFrame(renderStopwatchFrame);
  }
  function pauseStopwatch() {
    stopwatchState = 'paused';
    
    // Accumulate total run time
    stopwatchElapsedTime += performance.now() - stopwatchStartTime;
    
    // Cancel timing draw loop
    if (stopwatchAnimationId) {
      cancelAnimationFrame(stopwatchAnimationId);
      stopwatchAnimationId = null;
    }
    // Toggle button interface
    btnStopwatchStart.classList.add('btn-primary');
    btnStopwatchStart.classList.remove('btn-secondary');
    labelStart.textContent = 'Resume';
    // Update Play/Pause SVG to Play (Triangle)
    iconPlayPause.innerHTML = `
      <polygon points="5 3 19 12 5 21 5 3"/>
    `;
    // Disable lap, enable reset
    btnStopwatchLap.disabled = true;
    btnStopwatchReset.disabled = false;
  }
  function toggleStopwatch() {
    if (stopwatchState === 'running') {
      pauseStopwatch();
    } else {
      startStopwatch();
    }
  }
  function resetStopwatch() {
    // Force stop
    stopwatchState = 'idle';
    if (stopwatchAnimationId) {
      cancelAnimationFrame(stopwatchAnimationId);
      stopwatchAnimationId = null;
    }
    // Reset counters
    stopwatchElapsedTime = 0;
    stopwatchStartTime = 0;
    lapStartTime = 0;
    laps = [];
    // Reset display
    stopwatchTime.textContent = '00:00';
    stopwatchMs.textContent = '.00';
    stopwatchRing.style.strokeDashoffset = ringCircumference;
    // Reset Lap List UI
    lapsList.innerHTML = '';
    // Reset UI Buttons
    btnStopwatchStart.classList.add('btn-primary');
    btnStopwatchStart.classList.remove('btn-secondary');
    labelStart.textContent = 'Start';
    iconPlayPause.innerHTML = `
      <polygon points="5 3 19 12 5 21 5 3"/>
    `;
    btnStopwatchLap.disabled = true;
    btnStopwatchReset.disabled = true;
  }
  function addLap() {
    if (stopwatchState !== 'running') return;
    // Get current total elapsed time
    const currentElapsedSession = performance.now() - stopwatchStartTime;
    const totalElapsed = stopwatchElapsedTime + currentElapsedSession;
    // Lap duration is: total elapsed minus the start of this specific lap
    const currentLapDuration = totalElapsed - lapStartTime;
    // Push lap to database
    laps.push({
      lapIndex: laps.length + 1,
      duration: currentLapDuration,
      split: totalElapsed
    });
    // Update next lap start baseline
    lapStartTime = totalElapsed;
    // Refresh display
    renderLaps();
  }
  function renderLaps() {
    // Clear list
    lapsList.innerHTML = '';
    if (laps.length === 0) return;
    // Find indices of fastest and slowest laps (only relevant if we have multiple laps)
    let fastestLapIndex = -1;
    let slowestLapIndex = -1;
    if (laps.length > 1) {
      let minDuration = Infinity;
      let maxDuration = -Infinity;
      laps.forEach((lap) => {
        if (lap.duration < minDuration) {
          minDuration = lap.duration;
          fastestLapIndex = lap.lapIndex;
        }
        if (lap.duration > maxDuration) {
          maxDuration = lap.duration;
          slowestLapIndex = lap.lapIndex;
        }
      });
    }
    // Render laps in descending order (newest on top)
    const reversedLaps = [...laps].reverse();
    reversedLaps.forEach((lap) => {
      const li = document.createElement('li');
      li.className = 'lap-item';
      if (lap.lapIndex === fastestLapIndex) {
        li.classList.add('fastest');
      } else if (lap.lapIndex === slowestLapIndex) {
        li.classList.add('slowest');
      }
      // Format times
      const formattedDuration = formatStopwatchTime(lap.duration);
      const formattedSplit = formatStopwatchTime(lap.split);
      li.innerHTML = `
        <span class="lap-number">Lap ${lap.lapIndex}</span>
        <span class="lap-time">${formattedDuration.mainTime}${formattedDuration.msPart}</span>
        <span class="lap-split-time" style="font-size: 0.8rem; color: var(--text-muted);">
          Split: ${formattedSplit.mainTime}${formattedSplit.msPart}
        </span>
      `;
      lapsList.appendChild(li);
    });
    // Smooth scroll laps container to top to reveal new lap
    const lapsContainer = document.querySelector('.laps-container');
    lapsContainer.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // Attach controls listeners
  btnStopwatchStart.addEventListener('click', toggleStopwatch);
  btnStopwatchLap.addEventListener('click', addLap);
  btnStopwatchReset.addEventListener('click', resetStopwatch);
});
