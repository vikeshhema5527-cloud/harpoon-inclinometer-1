(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const angleSlider = document.getElementById("angleSlider");
  const powerSlider = document.getElementById("powerSlider");
  const angleLabel = document.getElementById("angleLabel");
  const powerLabel = document.getElementById("powerLabel");
  const angleValue = document.getElementById("angleValue");
  const powerValue = document.getElementById("powerValue");
  const tensionValue = document.getElementById("tensionValue");
  const scoreValue = document.getElementById("scoreValue");
  const shotsValue = document.getElementById("shotsValue");
  const statusText = document.getElementById("statusText");
  const fireBtn = document.getElementById("fireBtn");
  const resetBtn = document.getElementById("resetBtn");

  // Canvas configuration with crisp HiDPI scaling
  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = CANVAS_WIDTH * dpr;
  canvas.height = CANVAS_HEIGHT * dpr;
  ctx.scale(dpr, dpr);

  // Game constants
  const GRAVITY = 420;
  const WATER_Y = CANVAS_HEIGHT - 90;
  const LAUNCHER = { x: 110, y: WATER_Y - 18 };
  const MAX_SPEED = 780;
  const MIN_ANGLE = -100;
  const MAX_ANGLE = 100;
  const TENSION_LIMIT = 59;

  const state = {
    angleDeg: Number(angleSlider.value),
    powerPct: Number(powerSlider.value),
    tension: 0,
    score: 0,
    shots: 0,
    projectile: null,
    target: null,
    waveOffset: 0,
    lastTime: 0,
  };

  function roundedRectPath(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function spawnTarget() {
    const minX = 430;
    const maxX = CANVAS_WIDTH - 90;
    state.target = {
      x: minX + Math.random() * (maxX - minX),
      y: 120 + Math.random() * (WATER_Y - 180),
      radius: 24,
      hit: false,
    };
  }

  function updateHUD() {
    angleLabel.textContent = state.angleDeg;
    powerLabel.textContent = state.powerPct;
    angleValue.textContent = `${state.angleDeg > 0 ? "+" : ""}${state.angleDeg}°`;
    powerValue.textContent = `${state.powerPct}%`;
    tensionValue.textContent = `${Math.round(state.tension)}%`;
    scoreValue.textContent = state.score;
    shotsValue.textContent = state.shots;
    fireBtn.disabled = Boolean(state.projectile);
    fireBtn.textContent = state.projectile ? "In Flight..." : "Fire Harpoon";
  }

  function setStatus(message) {
    statusText.textContent = message;
  }

  function fireHarpoon() {
    if (state.projectile) return;

    const rad = (state.angleDeg * Math.PI) / 180;
    const speed = (state.powerPct / 100) * MAX_SPEED;

    state.projectile = {
      x: LAUNCHER.x + Math.cos(rad) * 52,
      y: LAUNCHER.y - Math.sin(rad) * 52,
      vx: Math.cos(rad) * speed,
      vy: -Math.sin(rad) * speed,
      trail: [],
    };
    state.shots += 1;
    state.tension = Math.min(TENSION_LIMIT, Math.max(state.tension, state.powerPct * 0.55));
    updateHUD();
    setStatus("Harpoon launched!");
  }

  function resetGame() {
    state.score = 0;
    state.shots = 0;
    state.tension = 0;
    state.projectile = null;
    spawnTarget();
    updateHUD();
    setStatus("Game reset. Adjust angle & power, then fire.");
  }

  function update(dt) {
    state.waveOffset += dt * 45;

    const p = state.projectile;
    if (!p) {
      const baseline = Math.min(TENSION_LIMIT, state.powerPct * 0.15);
      state.tension += (baseline - state.tension) * Math.min(1, dt * 3.5);
      tensionValue.textContent = `${Math.round(state.tension)}%`;
      return;
    }

    const speed = Math.hypot(p.vx, p.vy);
    const targetTension = Math.min(TENSION_LIMIT, (speed / MAX_SPEED) * TENSION_LIMIT);
    state.tension += (targetTension - state.tension) * Math.min(1, dt * 5);
    tensionValue.textContent = `${Math.round(state.tension)}%`;

    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 26) p.trail.shift();

    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Collision detection matching target bobbing offset
    if (state.target && !state.target.hit) {
      const targetBob = Math.sin(state.waveOffset * 0.045) * 4;
      const dx = p.x - state.target.x;
      const dy = p.y - (state.target.y + targetBob);
      if (Math.hypot(dx, dy) <= state.target.radius + 8) {
        state.target.hit = true;
        state.score += 100;
        state.tension = TENSION_LIMIT;
        state.projectile = null;
        updateHUD();
        setStatus("Direct hit! +100 points. New target spawned.");
        spawnTarget();
        return;
      }
    }

    // Out of bounds / water splash
    if (p.x > CANVAS_WIDTH + 50 || p.x < -50 || p.y > WATER_Y + 25) {
      state.projectile = null;
      updateHUD();
      setStatus("Missed! Adjust the inclinometer angle or power.");
    }
  }

  function drawSkyAndWater() {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    sky.addColorStop(0, "#0b2238");
    sky.addColorStop(0.55, "#19486b");
    sky.addColorStop(0.88, "#3e7894");
    sky.addColorStop(1, "#e8b67b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, WATER_Y);

    // Sun glow
    const sunX = CANVAS_WIDTH * 0.72;
    const sunY = WATER_Y - 18;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    sunGlow.addColorStop(0, "rgba(255, 226, 158, 0.85)");
    sunGlow.addColorStop(0.3, "rgba(240, 180, 76, 0.35)");
    sunGlow.addColorStop(1, "rgba(240, 180, 76, 0)");
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
    ctx.fill();

    // Horizon
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.lineTo(CANVAS_WIDTH, WATER_Y);
    ctx.strokeStyle = "rgba(255, 214, 140, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Deep water
    const water = ctx.createLinearGradient(0, WATER_Y, 0, CANVAS_HEIGHT);
    water.addColorStop(0, "#124c6e");
    water.addColorStop(0.45, "#0b2f4a");
    water.addColorStop(1, "#061929");
    ctx.fillStyle = water;
    ctx.fillRect(0, WATER_Y, CANVAS_WIDTH, CANVAS_HEIGHT - WATER_Y);

    // Sun reflection
    const reflection = ctx.createRadialGradient(sunX, WATER_Y + 8, 6, sunX, WATER_Y + 24, 110);
    reflection.addColorStop(0, "rgba(255, 218, 138, 0.35)");
    reflection.addColorStop(1, "rgba(255, 218, 138, 0)");
    ctx.fillStyle = reflection;
    ctx.fillRect(sunX - 110, WATER_Y, 220, CANVAS_HEIGHT - WATER_Y);

    // Background wave
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT);
    for (let x = 0; x <= CANVAS_WIDTH; x += 24) {
      const y = WATER_Y + 14 + Math.sin((x - state.waveOffset * 0.6) * 0.025) * 4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fillStyle = "rgba(8, 36, 58, 0.55)";
    ctx.fill();

    // Foreground wave crest
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= CANVAS_WIDTH; x += 24) {
      const y = WATER_Y + Math.sin((x + state.waveOffset) * 0.03) * 5;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#5cc3e0";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function drawInclinometerArc() {
    const radius = 85;
    const minRad = (MIN_ANGLE * Math.PI) / 180;
    const maxRad = (MAX_ANGLE * Math.PI) / 180;

    ctx.save();
    ctx.translate(LAUNCHER.x, LAUNCHER.y);

    ctx.beginPath();
    ctx.arc(0, 0, radius, -maxRad, -minRad);
    ctx.strokeStyle = "rgba(240, 180, 76, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let deg = MIN_ANGLE; deg <= MAX_ANGLE; deg += 20) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg === 0 || deg === MIN_ANGLE || deg === MAX_ANGLE || deg % 40 === 0;
      const inner = radius - (isMajor ? 12 : 6);
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, -Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * radius, -Math.sin(rad) * radius);
      ctx.strokeStyle = deg === 0 ? "rgba(78, 205, 196, 0.8)" : "rgba(237, 243, 248, 0.55)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(237, 243, 248, 0.7)";
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    [
      { deg: -100, label: "-100°" },
      { deg: 0, label: "0°" },
      { deg: 100, label: "+100°" },
    ].forEach(({ deg, label }) => {
      const rad = (deg * Math.PI) / 180;
      const lr = radius + 16;
      ctx.fillText(label, Math.cos(rad) * lr, -Math.sin(rad) * lr);
    });

    const currentRad = (state.angleDeg * Math.PI) / 180;
    ctx.beginPath();
    ctx.setLineDash([6, 6]);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(currentRad) * (radius + 25), -Math.sin(currentRad) * (radius + 25));
    ctx.strokeStyle = "rgba(240, 180, 76, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawLauncher() {
    const bob = Math.sin(state.waveOffset * 0.03) * 1.5;

    ctx.save();
    ctx.translate(0, bob);

    // Hull shadow
    ctx.fillStyle = "rgba(4, 15, 25, 0.45)";
    ctx.beginPath();
    ctx.ellipse(108, WATER_Y + 18, 72, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boat hull
    const hullGrad = ctx.createLinearGradient(0, WATER_Y - 14, 0, WATER_Y + 20);
    hullGrad.addColorStop(0, "#754c30");
    hullGrad.addColorStop(1, "#3d2515");
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(26, WATER_Y - 12);
    ctx.lineTo(192, WATER_Y - 12);
    ctx.lineTo(168, WATER_Y + 20);
    ctx.lineTo(44, WATER_Y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#26160c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Trim stripe
    ctx.beginPath();
    ctx.moveTo(31, WATER_Y - 3);
    ctx.lineTo(185, WATER_Y - 3);
    ctx.strokeStyle = "#d9a44a";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Deck planking lip
    ctx.fillStyle = "#8c5f3d";
    ctx.fillRect(24, WATER_Y - 16, 170, 6);
    ctx.strokeStyle = "#3a2415";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, WATER_Y - 16, 170, 6);

    // Steel tripod pedestal
    ctx.strokeStyle = "#3b4d5c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(LAUNCHER.x - 22, WATER_Y - 16);
    ctx.lineTo(LAUNCHER.x - 4, LAUNCHER.y);
    ctx.moveTo(LAUNCHER.x + 22, WATER_Y - 16);
    ctx.lineTo(LAUNCHER.x + 4, LAUNCHER.y);
    ctx.stroke();

    ctx.fillStyle = "#2a3945";
    ctx.fillRect(LAUNCHER.x - 28, WATER_Y - 21, 56, 6);
    ctx.strokeStyle = "#5c7285";
    ctx.lineWidth = 1;
    ctx.strokeRect(LAUNCHER.x - 28, WATER_Y - 21, 56, 6);

    // Harpoon barrel
    const rad = (state.angleDeg * Math.PI) / 180;
    ctx.save();
    ctx.translate(LAUNCHER.x, LAUNCHER.y);
    ctx.rotate(-rad);

    ctx.fillStyle = "#364654";
    ctx.fillRect(-16, -6, 18, 12);
    ctx.strokeStyle = "#1c262e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-16, -6, 18, 12);

    const barrelGrad = ctx.createLinearGradient(0, -6, 0, 6);
    barrelGrad.addColorStop(0, "#dbe5ed");
    barrelGrad.addColorStop(0.5, "#9bb0c2");
    barrelGrad.addColorStop(1, "#526678");
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -5, 50, 10);
    ctx.strokeStyle = "#263340";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0, -5, 50, 10);

    ctx.fillStyle = "#f0b44c";
    ctx.fillRect(14, -6, 4, 12);
    ctx.fillRect(34, -6, 4, 12);

    if (!state.projectile) {
      ctx.strokeStyle = "#edf3f8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.lineTo(66, 0);
      ctx.stroke();

      ctx.fillStyle = "#f0b44c";
      ctx.beginPath();
      ctx.moveTo(74, 0);
      ctx.lineTo(62, -5);
      ctx.lineTo(62, 5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#f0b44c";
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a5314";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#263340";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function drawTarget() {
    if (!state.target) return;
    const bob = Math.sin(state.waveOffset * 0.045) * 4;
    const x = state.target.x;
    const y = state.target.y + bob;
    const radius = state.target.radius;

    ctx.save();
    ctx.translate(x, y);

    const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius + 14);
    glow.addColorStop(0, "rgba(255, 208, 117, 0.25)");
    glow.addColorStop(1, "rgba(255, 208, 117, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 14, 0, Math.PI * 2);
    ctx.fill();

    // Tether line
    ctx.beginPath();
    ctx.moveTo(0, radius);
    ctx.lineTo(0, Math.max(radius, WATER_Y - y + 10));
    ctx.strokeStyle = "rgba(180, 200, 215, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bullseye rings
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e05d5d";
    ctx.fill();
    ctx.strokeStyle = "#5c1b1b";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.66, 0, Math.PI * 2);
    ctx.fillStyle = "#edf3f8";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = "#e05d5d";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd075";
    ctx.fill();

    ctx.restore();
  }

  function drawProjectile() {
    const p = state.projectile;
    if (!p) return;

    if (p.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(p.trail[0].x, p.trail[0].y);
      for (let i = 1; i < p.trail.length; i += 1) {
        ctx.lineTo(p.trail[i].x, p.trail[i].y);
      }
      ctx.strokeStyle = "rgba(240, 180, 76, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const angle = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#edf3f8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    ctx.fillStyle = "#f0b44c";
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(4, -5);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawInclinometerGauge() {
    const cx = 86;
    const cy = 84;
    const r = 56;

    ctx.save();
    ctx.translate(cx, cy);

    const bezel = ctx.createRadialGradient(-10, -10, r - 10, 0, 0, r + 6);
    bezel.addColorStop(0, "#ffd075");
    bezel.addColorStop(0.65, "#c9922e");
    bezel.addColorStop(1, "#6e4b10");
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = bezel;
    ctx.fill();

    const face = ctx.createRadialGradient(0, -10, 4, 0, 0, r);
    face.addColorStop(0, "#17344d");
    face.addColorStop(1, "#071522");
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = face;
    ctx.fill();

    for (let deg = MIN_ANGLE; deg <= MAX_ANGLE; deg += 20) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg === 0 || deg === MIN_ANGLE || deg === MAX_ANGLE;
      const inner = r - (isMajor ? 11 : 6);
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, -Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (r - 2), -Math.sin(rad) * (r - 2));
      ctx.strokeStyle = deg === 0 ? "#4ecdc4" : "rgba(237, 243, 248, 0.7)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();
    }

    const needleRad = (state.angleDeg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleRad) * (r - 12), -Math.sin(needleRad) * (r - 12));
    ctx.strokeStyle = "#f0b44c";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd075";
    ctx.fill();

    const formatted = state.angleDeg > 0 ? `+${state.angleDeg}°` : `${state.angleDeg}°`;
    ctx.fillStyle = "#8fb0c7";
    ctx.font = "600 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("INCLINOMETER", 0, -24);

    ctx.fillStyle = "#eef5fa";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(formatted, 0, 26);

    ctx.restore();
  }

  function drawTensionGauge() {
    const x = CANVAS_WIDTH - 220;
    const y = 28;
    const w = 190;
    const h = 16;
    const clamped = Math.max(0, Math.min(TENSION_LIMIT, state.tension));
    const pct = clamped / 100;
    const limitX = x + (TENSION_LIMIT / 100) * w;

    ctx.save();
    ctx.fillStyle = "rgba(7, 21, 34, 0.82)";
    ctx.strokeStyle = clamped >= TENSION_LIMIT ? "rgba(224, 93, 93, 0.85)" : "rgba(115, 179, 214, 0.35)";
    ctx.lineWidth = 1.5;
    roundedRectPath(x - 10, y - 22, w + 20, h + 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8fb0c7";
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TENSION", x, y - 8);

    ctx.fillStyle = clamped >= TENSION_LIMIT ? "#ff8a8a" : "#eef5fa";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(clamped)}% / ${TENSION_LIMIT}% MAX`, x + w, y - 8);

    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    roundedRectPath(x, y, w, h, 8);
    ctx.fill();

    let fillColor = "#4ecdc4";
    if (clamped >= TENSION_LIMIT * 0.9) {
      fillColor = "#e05d5d";
    } else if (clamped >= TENSION_LIMIT * 0.6) {
      fillColor = "#f0b44c";
    }

    if (pct > 0.005) {
      ctx.fillStyle = fillColor;
      roundedRectPath(x, y, w * pct, h, 8);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(limitX, y - 2);
    ctx.lineTo(limitX, y + h + 2);
    ctx.strokeStyle = "#ffd075";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    drawSkyAndWater();
    drawInclinometerArc();
    drawTarget();
    drawLauncher();
    drawProjectile();
    drawInclinometerGauge();
    drawTensionGauge();
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event Listeners
  angleSlider.addEventListener("input", () => {
    state.angleDeg = Number(angleSlider.value);
    updateHUD();
  });

  powerSlider.addEventListener("input", () => {
    state.powerPct = Number(powerSlider.value);
    updateHUD();
  });

  fireBtn.addEventListener("click", fireHarpoon);
  resetBtn.addEventListener("click", resetGame);

  window.addEventListener("keydown", (event) => {
    if (event.code === "ArrowUp") {
      event.preventDefault();
      state.angleDeg = Math.min(MAX_ANGLE, state.angleDeg + 1);
      angleSlider.value = state.angleDeg;
      updateHUD();
    } else if (event.code === "ArrowDown") {
      event.preventDefault();
      state.angleDeg = Math.max(MIN_ANGLE, state.angleDeg - 1);
      angleSlider.value = state.angleDeg;
      updateHUD();
    } else if (event.code === "ArrowRight") {
      event.preventDefault();
      state.powerPct = Math.min(100, state.powerPct + 1);
      powerSlider.value = state.powerPct;
      updateHUD();
    } else if (event.code === "ArrowLeft") {
      event.preventDefault();
      state.powerPct = Math.max(20, state.powerPct - 1);
      powerSlider.value = state.powerPct;
      updateHUD();
    } else if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      fireHarpoon();
    }
  });

  spawnTarget();
  updateHUD();
  requestAnimationFrame(loop);
})();
