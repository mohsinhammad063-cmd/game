const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const uiHUD = document.getElementById('hud');
const uiStartScreen = document.getElementById('start-screen');
const uiGameOverScreen = document.getElementById('game-over-screen');
const uiPauseScreen = document.getElementById('pause-screen');
const uiTopControls = document.getElementById('top-controls');
const uiPlayerHealth = document.getElementById('player-health');
const uiEnemyHealth = document.getElementById('enemy-health');
const uiScore = document.getElementById('score');
const uiFinalScore = document.getElementById('final-score');

const btnPlay = document.getElementById('btn-play');
const btnDemo = document.getElementById('btn-demo');
const btnRestart = document.getElementById('btn-restart');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnPause = document.getElementById('btn-pause');
const btnMute = document.getElementById('btn-mute');

// Game Entities
let playerTank;
let enemyTank;
let projectiles = [];
let rocks = [];
let particles = [];
let powerups = [];
let floatingTexts = [];

class FloatingText {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 1.0;
        this.vy = -30;
    }
    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

// Game State
let gameState = 'START'; // START, PLAYING, DEMO, GAMEOVER, PAUSED
let lastTime = 0;
let score = 0;
let isMuted = false;
let shakeTime = 0;
let shakeMagnitude = 0;
let hitStopTime = 0; // The amount of time remaining in a hit-stop freeze

// Input Handling
const keys = {
    w: false, a: false, s: false, d: false,
    W: false, A: false, S: false, D: false,
    ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false,
    ' ': false
};

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = true;
    if (e.key === ' ') {
        keys[' '] = true;
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

function isKeyPressed(keyNames) {
    return keyNames.some(key => keys[key]);
}

// Virtual Joystick State
const joysticks = {
    move: { active: false, x: 0, y: 0, touchId: null },
    aim: { active: false, x: 0, y: 0, touchId: null }
};

// UI Elements for Touch
const uiMobileControls = document.getElementById('mobile-controls');
const joyMoveContainer = document.getElementById('joy-move-container');
const joyMoveKnob = document.getElementById('joy-move-knob');
const joyAimContainer = document.getElementById('joy-aim-container');
const joyAimKnob = document.getElementById('joy-aim-knob');

// Prevent scrolling while touching the canvas or joysticks
document.addEventListener('touchmove', function(e) {
    if (gameState === 'PLAYING') {
        e.preventDefault();
    }
}, { passive: false });

function handleJoystickEvent(e, isTouchEnd) {
    e.preventDefault();
    const moveRect = joyMoveContainer.getBoundingClientRect();
    const aimRect = joyAimContainer.getBoundingClientRect();

    const maxDist = moveRect.width / 2;

    // Reset states if no touches
    if (e.touches.length === 0) {
        joysticks.move.active = false;
        joysticks.aim.active = false;
        joyMoveKnob.style.transform = `translate(-50%, -50%)`;
        joyAimKnob.style.transform = `translate(-50%, -50%)`;
        return;
    }

    let touchIds = Array.from(e.touches).map(t => t.identifier);
    if (!touchIds.includes(joysticks.move.touchId)) joysticks.move.active = false;
    if (!touchIds.includes(joysticks.aim.touchId)) joysticks.aim.active = false;

    if (!joysticks.move.active) joyMoveKnob.style.transform = `translate(-50%, -50%)`;
    if (!joysticks.aim.active) joyAimKnob.style.transform = `translate(-50%, -50%)`;


    for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];

        // Handle Move Joystick
        if (isTouchEnd && touch.identifier === joysticks.move.touchId) {
            joysticks.move.active = false;
            joyMoveKnob.style.transform = `translate(-50%, -50%)`;
        } else if (!isTouchEnd) {
            const dxMove = touch.clientX - (moveRect.left + moveRect.width / 2);
            const dyMove = touch.clientY - (moveRect.top + moveRect.height / 2);
            const distMove = Math.hypot(dxMove, dyMove);

            // Check if touch is near move joystick or it's the active touch
            if (distMove < maxDist * 2 || touch.identifier === joysticks.move.touchId) {
                joysticks.move.active = true;
                joysticks.move.touchId = touch.identifier;

                let normDistMove = Math.min(distMove, maxDist);
                let angleMove = Math.atan2(dyMove, dxMove);

                joysticks.move.x = Math.cos(angleMove) * (normDistMove / maxDist);
                joysticks.move.y = Math.sin(angleMove) * (normDistMove / maxDist);

                joyMoveKnob.style.transform = `translate(calc(-50% + ${Math.cos(angleMove) * normDistMove}px), calc(-50% + ${Math.sin(angleMove) * normDistMove}px))`;
                continue; // Skip checking aim for this touch
            }
        }

        // Handle Aim Joystick
        if (isTouchEnd && touch.identifier === joysticks.aim.touchId) {
            joysticks.aim.active = false;
            joyAimKnob.style.transform = `translate(-50%, -50%)`;
        } else if (!isTouchEnd) {
            const dxAim = touch.clientX - (aimRect.left + aimRect.width / 2);
            const dyAim = touch.clientY - (aimRect.top + aimRect.height / 2);
            const distAim = Math.hypot(dxAim, dyAim);

            if (distAim < maxDist * 2 || touch.identifier === joysticks.aim.touchId) {
                joysticks.aim.active = true;
                joysticks.aim.touchId = touch.identifier;

                let normDistAim = Math.min(distAim, maxDist);
                let angleAim = Math.atan2(dyAim, dxAim);

                joysticks.aim.x = Math.cos(angleAim) * (normDistAim / maxDist);
                joysticks.aim.y = Math.sin(angleAim) * (normDistAim / maxDist);

                joyAimKnob.style.transform = `translate(calc(-50% + ${Math.cos(angleAim) * normDistAim}px), calc(-50% + ${Math.sin(angleAim) * normDistAim}px))`;
            }
        }
    }
}

uiMobileControls.addEventListener('touchstart', (e) => handleJoystickEvent(e, false), {passive: false});
uiMobileControls.addEventListener('touchmove', (e) => handleJoystickEvent(e, false), {passive: false});
uiMobileControls.addEventListener('touchend', (e) => handleJoystickEvent(e, true), {passive: false});
uiMobileControls.addEventListener('touchcancel', (e) => handleJoystickEvent(e, true), {passive: false});

// Object Pool Helpers
function spawnParticle(particles, x, y, color) {
    for (let i = 0; i < particles.length; i++) {
        if (!particles[i].active) {
            particles[i].reset(x, y, color);
            return particles[i];
        }
    }
    let p = new Particle(x, y, color);
    particles.push(p);
    return p;
}

function spawnProjectile(projectiles, x, y, angle, color, owner) {
    for (let i = 0; i < projectiles.length; i++) {
        if (!projectiles[i].active) {
            projectiles[i].reset(x, y, angle, color, owner);
            return projectiles[i];
        }
    }
    let p = new Projectile(x, y, angle, color, owner);
    projectiles.push(p);
    return p;
}

window.spawnParticle = spawnParticle;
window.spawnProjectile = spawnProjectile;

// Main Loop Structure
function initGame(demoMode = false) {
    initAudio();
    gameState = demoMode ? 'DEMO' : 'PLAYING';
    score = 0;

    playerTank = new Tank(100, canvas.height / 2, '#0c0', true);
    enemyTank = new Tank(canvas.width - 100, canvas.height / 2, '#c00', false);
    projectiles.forEach(p => p.active = false);
    particles.forEach(p => p.active = false);
    powerups = [];
    rocks = [];
    floatingTexts = [];

    // Spawn Rocks
    for(let i=0; i<10; i++) {
        let rx, ry, valid = false;
        while(!valid) {
            rx = Math.random() * (canvas.width - 100) + 50;
            ry = Math.random() * (canvas.height - 100) + 50;
            // Don't spawn on tanks
            if (distance(rx, ry, playerTank.x, playerTank.y) > 100 && distance(rx, ry, enemyTank.x, enemyTank.y) > 100) {
                valid = true;
            }
        }
        rocks.push(new Rock(rx, ry));
    }

    updateHUD(playerTank.health, enemyTank.health);

    uiStartScreen.classList.add('hidden');
    uiGameOverScreen.classList.add('hidden');
    uiPauseScreen.classList.add('hidden');

    if (!demoMode) {
        uiHUD.style.display = 'flex';
        uiTopControls.classList.remove('hidden');
        // Only show mobile controls if touch is supported
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            uiMobileControls.classList.remove('hidden');
        }
    } else {
        uiHUD.style.display = 'none';
        uiTopControls.classList.add('hidden');
        uiMobileControls.classList.add('hidden');
    }

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function togglePause() {
    if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
        uiPauseScreen.classList.remove('hidden');
    } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
        uiPauseScreen.classList.add('hidden');
        lastTime = performance.now();
        requestAnimationFrame(gameLoop);
    }
}

function toggleMute() {
    isMuted = !isMuted;
    btnMute.innerText = isMuted ? '🔇' : '🔊';
}

function gameOver() {
    gameState = 'GAMEOVER';
    uiHUD.style.display = 'none';
    uiGameOverScreen.classList.remove('hidden');
    uiFinalScore.innerText = score;
}

function updateHUD(playerHealth = 100, enemyHealth = 100) {
    uiScore.innerText = score;
    uiPlayerHealth.style.width = Math.max(0, playerHealth) + '%';
    uiEnemyHealth.style.width = Math.max(0, enemyHealth) + '%';
}

function screenShake(magnitude, duration) {
    shakeMagnitude = magnitude;
    shakeTime = duration;
}

function hitStop(duration) {
    hitStopTime = duration;
}

function gameLoop(timestamp) {
    if (gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'PAUSED') return;

    const deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    if (hitStopTime > 0) {
        hitStopTime -= deltaTime;
        // Skip update and draw but keep loop alive
        requestAnimationFrame(gameLoop);
        return;
    }

    update(deltaTime);
    draw();

    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    if (shakeTime > 0) {
        shakeTime -= deltaTime;
        if (shakeTime < 0) shakeTime = 0;
    }

    let isDemo = gameState === 'DEMO';

    if (playerTank.health > 0) {
        // Pass joystick input to tank update if no keyboard input is used
        let usingJoysticks = joysticks.move.active || joysticks.aim.active;
        playerTank.update(deltaTime, isDemo, canvas, rocks, playerTank, enemyTank, isKeyPressed, projectiles, playSound, screenShake, updateHUD, particles, usingJoysticks ? joysticks : null);
    }
    if (enemyTank.health > 0) enemyTank.update(deltaTime, false, canvas, rocks, playerTank, enemyTank, isKeyPressed, projectiles, playSound, screenShake, updateHUD, particles); // AI is always true AI

    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i];
        p.update(deltaTime, canvas);

        if (p.active) {
            // Vs Rocks
            for(let r of rocks) {
                if (r.active && distance(p.x, p.y, r.x, r.y) < r.radius) {
                    r.takeDamage(particles, powerups);
                    playSound('hit');
                    p.active = false;
                    for(let j=0; j<5; j++) spawnParticle(particles, p.x, p.y, '#ff0');
                    break;
                }
            }

            // Vs Tanks
            if (p.active) {
                if (p.owner === 'player' && enemyTank.health > 0 && distance(p.x, p.y, enemyTank.x, enemyTank.y) < enemyTank.width) {
                    if (enemyTank.shieldTimer > 0) {
                        // Blocked
                        playSound('bump');
                    } else {
                        enemyTank.health -= 10;
                        playSound('hit');
                        floatingTexts.push(new FloatingText(enemyTank.x, enemyTank.y - 20, "-10", "#FF3B5C"));
                    }
                    p.active = false;
                    score += 10;
                    updateHUD(playerTank.health, enemyTank.health);
                    for(let j=0; j<10; j++) spawnParticle(particles, p.x, p.y, '#fa0');

                    if (enemyTank.health <= 0) {
                        score += 100;
                        updateHUD(playerTank.health, 0);
                        screenShake(10, 0.5);
                        hitStop(0.1); // Hit stop on death
                        for(let j=0; j<30; j++) spawnParticle(particles, enemyTank.x, enemyTank.y, '#f00');
                        setTimeout(() => { if(gameState !== 'START') initGame(isDemo); }, 2000);
                    } else {
                        hitStop(0.02); // Minor hit stop on hit
                    }
                } else if (p.owner === 'enemy' && playerTank.health > 0 && distance(p.x, p.y, playerTank.x, playerTank.y) < playerTank.width) {
                    if (playerTank.shieldTimer > 0) {
                        // Blocked
                        playSound('bump');
                    } else {
                        playerTank.health -= 10;
                        screenShake(5, 0.2);
                        playSound('hit');
                        floatingTexts.push(new FloatingText(playerTank.x, playerTank.y - 20, "-10", "#FF3B5C"));
                    }
                    p.active = false;
                    updateHUD(playerTank.health, enemyTank.health);
                    for(let j=0; j<10; j++) spawnParticle(particles, p.x, p.y, '#fa0');

                    if (playerTank.health <= 0) {
                        screenShake(15, 0.5);
                        hitStop(0.1); // Hit stop on death
                        for(let j=0; j<30; j++) spawnParticle(particles, playerTank.x, playerTank.y, '#0f0');
                        if (!isDemo) gameOver();
                        else setTimeout(() => { if(gameState !== 'START') initGame(true); }, 2000);
                    } else {
                         hitStop(0.02); // Minor hit stop on hit
                    }
                }
            }
        }
    }

    // Clean up rocks
    rocks = rocks.filter(r => r.active);

    // Powerups
    for(let i = powerups.length - 1; i >= 0; i--) {
        let pu = powerups[i];
        pu.update(deltaTime);
        if (pu.active) {
            let hit = false;
            let target = null;
            if (playerTank.health > 0 && distance(pu.x, pu.y, playerTank.x, playerTank.y) < pu.radius + playerTank.width/2) {
                target = playerTank;
                hit = true;
                if (!isDemo) score += 50;
            } else if (enemyTank.health > 0 && distance(pu.x, pu.y, enemyTank.x, enemyTank.y) < pu.radius + enemyTank.width/2) {
                target = enemyTank;
                hit = true;
            }

            if (hit) {
                if (pu.type === 'shield') target.shieldTimer = 5;
                else if (pu.type === 'speed') target.speedTimer = 5;
                else if (pu.type === 'rapid') target.rapidTimer = 5;
                playSound('powerup');
                pu.active = false;
            }
        }

        if (!pu.active) {
            powerups.splice(i, 1);
        }
    }

    // Particles
    for(let i = 0; i < particles.length; i++) {
        particles[i].update(deltaTime);
    }

    // Floating Texts
    for(let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].update(deltaTime);
        if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
    }
}

function draw() {
    // Apply screen shake
    ctx.save();
    if (shakeTime > 0) {
        const dx = (Math.random() - 0.5) * shakeMagnitude;
        const dy = (Math.random() - 0.5) * shakeMagnitude;
        ctx.translate(dx, dy);
    }

    // Clear canvas
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for(let i=0; i<canvas.width; i+=50) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
    }
    for(let i=0; i<canvas.height; i+=50) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
    }

    rocks.forEach(r => r.draw(ctx));
    powerups.forEach(pu => pu.draw(ctx));
    projectiles.forEach(p => p.draw(ctx));
    if (playerTank.health > 0) playerTank.draw(ctx);
    if (enemyTank.health > 0) enemyTank.draw(ctx);
    particles.forEach(p => p.draw(ctx));
    floatingTexts.forEach(ft => ft.draw(ctx));

    ctx.restore();
}

// Event Listeners for UI
btnPlay.addEventListener('click', () => initGame(false));
btnDemo.addEventListener('click', () => initGame(true));
btnRestart.addEventListener('click', () => initGame(false));
btnResume.addEventListener('click', togglePause);
btnRestartPause.addEventListener('click', () => { togglePause(); initGame(false); });
btnPause.addEventListener('click', togglePause);
btnMute.addEventListener('click', toggleMute);

// Handle canvas resizing
function resizeCanvas() {
    const container = document.getElementById('game-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Use default logical resolution 800x600 for scaling calculations
    const scale = Math.min(containerWidth / 800, containerHeight / 600) * 0.95;

    canvas.style.transform = `scale(${scale})`;
    canvas.style.transformOrigin = 'center center';
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
