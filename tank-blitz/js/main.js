const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const uiHUD = document.getElementById('hud');
const uiStartScreen = document.getElementById('start-screen');
const uiGameOverScreen = document.getElementById('game-over-screen');
const uiPlayerHealth = document.getElementById('player-health');
const uiEnemyHealth = document.getElementById('enemy-health');
const uiScore = document.getElementById('score');
const uiFinalScore = document.getElementById('final-score');

const btnPlay = document.getElementById('btn-play');
const btnDemo = document.getElementById('btn-demo');
const btnRestart = document.getElementById('btn-restart');

// Game Entities
let playerTank;
let enemyTank;
let projectiles = [];
let rocks = [];
let particles = [];
let powerups = [];

// Game State
let gameState = 'START'; // START, PLAYING, DEMO, GAMEOVER
let lastTime = 0;
let score = 0;
let shakeTime = 0;
let shakeMagnitude = 0;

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

// Main Loop Structure
function initGame(demoMode = false) {
    initAudio();
    gameState = demoMode ? 'DEMO' : 'PLAYING';
    score = 0;

    playerTank = new Tank(100, canvas.height / 2, '#0c0', true);
    enemyTank = new Tank(canvas.width - 100, canvas.height / 2, '#c00', false);
    projectiles = [];
    particles = [];
    powerups = [];
    rocks = [];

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
    if (!demoMode) {
        uiHUD.style.display = 'flex';
    } else {
        uiHUD.style.display = 'none';
    }

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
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

function gameLoop(timestamp) {
    if (gameState === 'START' || gameState === 'GAMEOVER') return;

    const deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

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

    if (playerTank.health > 0) playerTank.update(deltaTime, isDemo, canvas, rocks, playerTank, enemyTank, isKeyPressed, projectiles, playSound, screenShake, updateHUD);
    if (enemyTank.health > 0) enemyTank.update(deltaTime, false, canvas, rocks, playerTank, enemyTank, isKeyPressed, projectiles, playSound, screenShake, updateHUD); // AI is always true AI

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
                    for(let j=0; j<5; j++) particles.push(new Particle(p.x, p.y, '#ff0'));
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
                    }
                    p.active = false;
                    score += 10;
                    updateHUD(playerTank.health, enemyTank.health);
                    for(let j=0; j<10; j++) particles.push(new Particle(p.x, p.y, '#fa0'));

                    if (enemyTank.health <= 0) {
                        score += 100;
                        updateHUD(playerTank.health, 0);
                        screenShake(10, 0.5);
                        for(let j=0; j<30; j++) particles.push(new Particle(enemyTank.x, enemyTank.y, '#f00'));
                        setTimeout(() => { if(gameState !== 'START') initGame(isDemo); }, 2000);
                    }
                } else if (p.owner === 'enemy' && playerTank.health > 0 && distance(p.x, p.y, playerTank.x, playerTank.y) < playerTank.width) {
                    if (playerTank.shieldTimer > 0) {
                        // Blocked
                        playSound('bump');
                    } else {
                        playerTank.health -= 10;
                        screenShake(5, 0.2);
                        playSound('hit');
                    }
                    p.active = false;
                    updateHUD(playerTank.health, enemyTank.health);
                    for(let j=0; j<10; j++) particles.push(new Particle(p.x, p.y, '#fa0'));

                    if (playerTank.health <= 0) {
                        screenShake(15, 0.5);
                        for(let j=0; j<30; j++) particles.push(new Particle(playerTank.x, playerTank.y, '#0f0'));
                        if (!isDemo) gameOver();
                        else setTimeout(() => { if(gameState !== 'START') initGame(true); }, 2000);
                    }
                }
            }
        }

        if (!p.active) {
            projectiles.splice(i, 1);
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
    for(let i = particles.length - 1; i >= 0; i--) {
        particles[i].update(deltaTime);
        if (particles[i].life <= 0) particles.splice(i, 1);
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

    ctx.restore();
}

// Event Listeners for UI
btnPlay.addEventListener('click', () => initGame(false));
btnDemo.addEventListener('click', () => initGame(true));
btnRestart.addEventListener('click', () => initGame(false));
