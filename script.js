/* 
  AERO-GUARD Security & UAV Surveillance Platform
  Vanilla JavaScript Enterprise Application Engine
*/

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initHeroRadar();
  initAiFeedCanvas();
  initSosModal();
  initTelemetryLoop();
  initTerminalLogStream();
});

/* ----------------------------------------------------
   1. NAVBAR CONTROLLER & SCROLL SPY
---------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const mobileToggle = document.getElementById('mobileToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    let current = '';
    const sections = document.querySelectorAll('section[id]');
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 120;
      const sectionHeight = section.offsetHeight;
      if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });

  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
      const icon = mobileToggle.querySelector('i');
      if (navMenu.classList.contains('active')) {
        icon.classList.remove('fa-bars');
        icon.classList.add('fa-xmark');
      } else {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
      }
    });
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (navMenu) navMenu.classList.remove('active');
      if (mobileToggle) {
        const icon = mobileToggle.querySelector('i');
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
      }
    });
  });
}

/* ----------------------------------------------------
   2. RADAR HUD CANVAS ANIMATION
---------------------------------------------------- */
function initHeroRadar() {
  const canvas = document.getElementById('heroRadarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  let angle = 0;
  const blips = [
    { r: 0.35, a: 0.8, label: 'UAV-01 (ACTIVE)' },
    { r: 0.65, a: 2.1, label: 'SOS TARGET' },
    { r: 0.50, a: 4.2, label: 'PATROL BASE' }
  ];

  function animate() {
    const width = canvas.width;
    const height = canvas.height;
    const cX = width / 2;
    const cY = height / 2;
    const maxR = Math.min(width, height) * 0.42;

    ctx.clearRect(0, 0, width, height);

    // Rings
    ctx.strokeStyle = 'rgba(255, 107, 0, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cX, cY, (maxR / 4) * i, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cX - maxR, cY);
    ctx.lineTo(cX + maxR, cY);
    ctx.moveTo(cX, cY - maxR);
    ctx.lineTo(cX, cY + maxR);
    ctx.stroke();

    // Radar Sweep
    angle += 0.025;
    if (angle > Math.PI * 2) angle = 0;

    const sweepX = cX + Math.cos(angle) * maxR;
    const sweepY = cY + Math.sin(angle) * maxR;

    const grad = ctx.createConicGradient(angle - Math.PI / 3, cX, cY);
    grad.addColorStop(0, 'rgba(255, 107, 0, 0.4)');
    grad.addColorStop(0.2, 'rgba(255, 107, 0, 0.05)');
    grad.addColorStop(1, 'transparent');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cX, cY);
    ctx.arc(cX, cY, maxR, angle - Math.PI / 3, angle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cX, cY);
    ctx.lineTo(sweepX, sweepY);
    ctx.stroke();

    // Blips
    blips.forEach(b => {
      const bx = cX + Math.cos(b.a) * (maxR * b.r);
      const by = cY + Math.sin(b.a) * (maxR * b.r);

      ctx.fillStyle = b.label === 'SOS TARGET' ? '#FF5722' : '#10B981';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = b.label === 'SOS TARGET' ? 'rgba(255, 87, 34, 0.6)' : 'rgba(16, 185, 129, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 8 + Math.sin(Date.now() / 200) * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '10px "JetBrains Mono"';
      ctx.fillText(b.label, bx + 10, by + 3);
    });

    requestAnimationFrame(animate);
  }

  animate();
}

/* ----------------------------------------------------
   3. AI FEED CANVAS & BOUNDING BOX DETECTOR
---------------------------------------------------- */
function initAiFeedCanvas() {
  const canvas = document.getElementById('aiFeedCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  let step = 0;

  function renderFeed() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    step += 0.5;

    ctx.fillStyle = '#030406';
    ctx.fillRect(0, 0, w, h);

    // Scanning Grid
    ctx.strokeStyle = 'rgba(255, 107, 0, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 35) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Scan Line
    const scanY = (step * 2.5) % h;
    const scanGrad = ctx.createLinearGradient(0, scanY - 20, 0, scanY);
    scanGrad.addColorStop(0, 'transparent');
    scanGrad.addColorStop(1, 'rgba(255, 107, 0, 0.3)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 20, w, 20);

    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, scanY);
    ctx.lineTo(w, scanY);
    ctx.stroke();

    // Bounding Box 1: Person Detected
    const pX = w * 0.28 + Math.sin(step / 25) * 20;
    const pY = h * 0.35;
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.strokeRect(pX, pY, 50, 80);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(pX, pY - 20, 150, 20);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 10px "JetBrains Mono"';
    ctx.fillText('PERSON DETECTED - 98%', pX + 5, pY - 6);

    // Bounding Box 2: Vehicle Tracked
    const vX = w * 0.62;
    const vY = h * 0.52;
    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 2;
    ctx.strokeRect(vX, vY, 110, 60);
    ctx.fillStyle = '#FF6B00';
    ctx.fillRect(vX, vY - 20, 140, 20);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 10px "JetBrains Mono"';
    ctx.fillText('VEHICLE TRACKED - YOLO v8', vX + 5, vY - 6);

    requestAnimationFrame(renderFeed);
  }

  renderFeed();
}

/* ----------------------------------------------------
   4. EMERGENCY SOS MODAL & SOUND SYNTHESIZER
---------------------------------------------------- */
function initSosModal() {
  const modal = document.getElementById('sosModal');
  const navSosBtn = document.getElementById('navSosBtn');
  const cardSosBtn = document.getElementById('cardSosTriggerBtn');
  const closeBtn = document.getElementById('closeSosModal');

  function openModal() {
    if (modal) {
      modal.classList.add('active');
      playBeepSound();
      const incidentCodeEl = document.getElementById('modalIncidentCode');
      if (incidentCodeEl) {
        incidentCodeEl.innerText = `SOS-${Math.floor(1000 + Math.random() * 9000)}-AG`;
      }
    }
  }

  function closeModal() {
    if (modal) modal.classList.remove('active');
  }

  if (navSosBtn) navSosBtn.addEventListener('click', openModal);
  if (cardSosBtn) cardSosBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  function playBeepSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      console.log('Audio Synthesizer disabled or muted.');
    }
  }
}

/* ----------------------------------------------------
   5. TELEMETRY FLUCTUATION LOOP
---------------------------------------------------- */
function initTelemetryLoop() {
  const batteryVal = document.getElementById('telemetryBatteryVal');
  const batteryBar = document.getElementById('telemetryBatteryBar');
  const altitudeVal = document.getElementById('telemetryAltitudeVal');
  const speedVal = document.getElementById('telemetrySpeedVal');
  const latVal = document.getElementById('telemetryLatVal');
  const lngVal = document.getElementById('telemetryLngVal');

  let bat = 84;

  setInterval(() => {
    const alt = (120 + (Math.random() * 2 - 1)).toFixed(1);
    const speed = (14.2 + (Math.random() * 1.5 - 0.75)).toFixed(1);
    const lat = (28.9192 + (Math.random() * 0.0004 - 0.0002)).toFixed(4);
    const lng = (79.9724 + (Math.random() * 0.0004 - 0.0002)).toFixed(4);

    if (altitudeVal) altitudeVal.innerText = `${alt} m`;
    if (speedVal) speedVal.innerText = `${speed} km/h`;
    if (latVal) latVal.innerText = `${lat}° N`;
    if (lngVal) lngVal.innerText = `${lng}° E`;

    if (Math.random() < 0.12 && bat > 15) {
      bat -= 1;
      if (batteryVal) batteryVal.innerText = `${bat}%`;
      if (batteryBar) batteryBar.style.width = `${bat}%`;
    }
  }, 2000);
}

/* ----------------------------------------------------
   6. TERMINAL LOG STREAM FEED
---------------------------------------------------- */
function initTerminalLogStream() {
  const logFeed = document.getElementById('terminalLogFeed');
  if (!logFeed) return;

  const sampleEvents = [
    { action: 'TELEMETRY', msg: 'UAV-01 Battery Capacity at 84% (Voltage Nominal)' },
    { action: 'AI_VISION', msg: 'Person Detected in Sector 4 (Confidence 98.2%)' },
    { action: 'GPS_LOCK', msg: 'Mappls & DIGIPIN Location Encoded: 262-308-KHT' },
    { action: 'WEBSOCKET', msg: 'Socket.IO Channel Broadcast: Incident Status ACKNOWLEDGED' },
    { action: 'AI_VISION', msg: 'Vehicle Tracked via YOLOv8 (Speed: 18 km/h)' },
    { action: 'SYSTEM', msg: 'Local Storage & SMS Sync Queue Status: 0 Pending' }
  ];

  setInterval(() => {
    const now = new Date();
    const timeStr = `[${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}]`;
    const randEvent = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];

    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `<span class="log-timestamp">${timeStr}</span> <span class="log-action">${randEvent.action}</span> - ${randEvent.msg}`;

    logFeed.appendChild(entry);
    logFeed.scrollTop = logFeed.scrollHeight;

    // Limit log stack
    if (logFeed.children.length > 25) {
      logFeed.removeChild(logFeed.firstChild);
    }
  }, 3500);
}
