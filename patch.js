const fs = require('fs');
let content = fs.readFileSync('tank-blitz/index.html', 'utf8');

// Audio logic
let audioLogic = `
        // Audio Context
        let audioCtx;
        function initAudio() {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
        }

        function playSound(type) {
            if (!audioCtx) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            let now = audioCtx.currentTime;
            if (type === 'shoot') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
            } else if (type === 'hit') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(100, now);
                osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
                gainNode.gain.setValueAtTime(0.2, now);
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
                osc.start(now);
                osc.stop(now + 0.2);
            } else if (type === 'bump') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(80, now);
                osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
            } else if (type === 'powerup') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.linearRampToValueAtTime(800, now + 0.1);
                gainNode.gain.setValueAtTime(0.1, now);
                gainNode.gain.linearRampToValueAtTime(0, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
            }
        }
`;

content = content.replace("        // Game State", audioLogic + "\n        // Game State");
content = content.replace("function initGame(demoMode = false) {", "function initGame(demoMode = false) {\n            initAudio();");

// Replace sounds in game loop
content = content.replace("projectiles.push(new Projectile(spawnX, spawnY, this.angle, this.isPlayer ? '#ff0' : '#f80', this.isPlayer ? 'player' : 'enemy'));", "projectiles.push(new Projectile(spawnX, spawnY, this.angle, this.isPlayer ? '#ff0' : '#f80', this.isPlayer ? 'player' : 'enemy'));\n                playSound('shoot');");

content = content.replace(
`                if (bumped) {
                    // Knockback / stop
                    screenShake(3, 0.1);`,
`                if (bumped) {
                    // Knockback / stop
                    if (Math.abs(dx) > 0 || Math.abs(dy) > 0) playSound('bump');
                    screenShake(3, 0.1);`);

content = content.replace(
`                            r.takeDamage();
                            p.active = false;`,
`                            r.takeDamage();
                            playSound('hit');
                            p.active = false;`);

content = content.replace(
`                        if (pu.type === 'shield') target.shieldTimer = 5;
                        else if (pu.type === 'speed') target.speedTimer = 5;
                        else if (pu.type === 'rapid') target.rapidTimer = 5;
                        pu.active = false;`,
`                        if (pu.type === 'shield') target.shieldTimer = 5;
                        else if (pu.type === 'speed') target.speedTimer = 5;
                        else if (pu.type === 'rapid') target.rapidTimer = 5;
                        playSound('powerup');
                        pu.active = false;`);

content = content.replace(
`                            if (enemyTank.shieldTimer > 0) {
                                // Blocked
                            } else {
                                enemyTank.health -= 10;
                            }`,
`                            if (enemyTank.shieldTimer > 0) {
                                // Blocked
                                playSound('bump');
                            } else {
                                enemyTank.health -= 10;
                                playSound('hit');
                            }`);

content = content.replace(
`                            if (playerTank.shieldTimer > 0) {
                                // Blocked
                            } else {
                                playerTank.health -= 10;
                                screenShake(5, 0.2);
                            }`,
`                            if (playerTank.shieldTimer > 0) {
                                // Blocked
                                playSound('bump');
                            } else {
                                playerTank.health -= 10;
                                screenShake(5, 0.2);
                                playSound('hit');
                            }`);

fs.writeFileSync('tank-blitz/index.html', content);
