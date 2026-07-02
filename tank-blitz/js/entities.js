// Math Helpers
function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

function circleIntersect(x1, y1, r1, x2, y2, r2) {
    return distance(x1, y1, x2, y2) < (r1 + r2);
}

function rectIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

// Classes
class Particle {
    constructor(x, y, color) {
        this.reset(x, y, color);
    }

    reset(x, y, color) {
        this.x = x;
        this.y = y;
        let angle = Math.random() * Math.PI * 2;
        let speed = Math.random() * 100 + 50;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 1.0;
        this.color = color;
        this.size = Math.random() * 4 + 2;
        this.active = true;
    }

    update(dt) {
        if (!this.active) return;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        if (this.life <= 0) this.active = false;
    }

    draw(ctx) {
        if (!this.active) return;
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
        ctx.globalAlpha = 1.0;
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'shield', 'speed', 'rapid'
        this.radius = 12;
        this.life = 10; // Disappears after 10s
        this.active = true;
    }
    update(dt) {
        this.life -= dt;
        if (this.life <= 0) this.active = false;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ff0';
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = '12px Courier';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let txt = this.type === 'shield' ? 'S' : (this.type === 'speed' ? '>>' : 'F');
        ctx.fillText(txt, 0, 0);
        ctx.restore();
    }
}

class Rock {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.health = 3;
        this.radius = 25;
        this.active = true;

        // Generate irregular polygon
        this.points = [];
        let numPoints = 6 + Math.floor(Math.random() * 4);
        for(let i=0; i<numPoints; i++) {
            let angle = (i / numPoints) * Math.PI * 2;
            let r = this.radius * (0.7 + Math.random() * 0.3);
            this.points.push({x: Math.cos(angle)*r, y: Math.sin(angle)*r});
        }
    }

    takeDamage(particles, powerups) {
        this.health--;
        if(this.health <= 0) {
            this.active = false;
            for(let i=0; i<15; i++) {
                if (window.spawnParticle) {
                    window.spawnParticle(particles, this.x, this.y, '#643');
                } else {
                    particles.push(new Particle(this.x, this.y, '#643'));
                }
            }
            if(Math.random() < 0.2) {
                const types = ['shield', 'speed', 'rapid'];
                powerups.push(new PowerUp(this.x, this.y, types[Math.floor(Math.random()*types.length)]));
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = this.health === 3 ? '#665' : (this.health === 2 ? '#554' : '#443');
        ctx.strokeStyle = '#221';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for(let i=1; i<this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (this.health < 3) {
            ctx.strokeStyle = '#222';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(this.points[0].x * 0.8, this.points[0].y * 0.8);
            if(this.health < 2) {
                ctx.moveTo(0, 0);
                ctx.lineTo(this.points[2].x * 0.8, this.points[2].y * 0.8);
            }
            ctx.stroke();
        }
        ctx.restore();
    }
}

class Projectile {
    constructor(x, y, angle, color, owner) {
        this.reset(x, y, angle, color, owner);
    }

    reset(x, y, angle, color, owner) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 400;
        this.color = color;
        this.radius = 4;
        this.active = true;
        this.owner = owner; // 'player' or 'enemy'
    }

    update(dt, canvas) {
        if (!this.active) return;
        this.x += Math.cos(this.angle) * this.speed * dt;
        this.y += Math.sin(this.angle) * this.speed * dt;

        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Tank {
    constructor(x, y, color, isPlayer) {
        this.x = x;
        this.y = y;
        this.angle = isPlayer ? -Math.PI / 2 : Math.PI / 2;
        this.color = color;
        this.isPlayer = isPlayer;
        this.width = 30;
        this.height = 40;
        this.speed = 150;
        this.rotSpeed = 3;

        // Physics for better game feel
        this.vx = 0;
        this.vy = 0;
        this.acceleration = 600;
        this.friction = 0.90; // 0-1

        this.health = 100;
        this.maxHealth = 100;
        this.cooldown = 0;
        this.maxCooldown = 0.5;

        // Visual effects
        this.recoil = 0;
        this.muzzleFlash = 0;

        // Demo/AI variables
        this.aiTimer = 0;
        this.aiTurn = 0;
        this.aiMove = 0;
        this.aiState = 'PATROL'; // PATROL, ATTACK, RETREAT
        this.aiTargetX = null;
        this.aiTargetY = null;
    }

    update(dt, isDemo, canvas, rocks, playerTank, enemyTank, isKeyPressed, projectiles, playSound, screenShake, updateHUD, particles, joysticks = null) {
        if (this.cooldown > 0) this.cooldown -= dt;

        // Handle powerups
        if (this.shieldTimer > 0) this.shieldTimer -= dt;
        if (this.speedTimer > 0) this.speedTimer -= dt;
        if (this.rapidTimer > 0) this.rapidTimer -= dt;

        let currentSpeed = this.speedTimer > 0 ? this.speed * 1.5 : this.speed;

        let moveForward = false;
        let moveBackward = false;
        let turnLeft = false;
        let turnRight = false;
        let shoot = false;

        let analogMoveX = 0;
        let analogMoveY = 0;

        if (this.isPlayer && !isDemo) {
            if (joysticks) {
                // Joystick input
                if (joysticks.move.active) {
                    analogMoveX = joysticks.move.x;
                    analogMoveY = joysticks.move.y;

                    // Rotate tank towards movement direction visually
                    this.angle = Math.atan2(analogMoveY, analogMoveX);
                    moveForward = true;
                }

                if (joysticks.aim.active) {
                    this.angle = Math.atan2(joysticks.aim.y, joysticks.aim.x);
                    shoot = true;
                }
            } else {
                // Keyboard input
                if (isKeyPressed(['w', 'W', 'ArrowUp'])) moveForward = true;
                if (isKeyPressed(['s', 'S', 'ArrowDown'])) moveBackward = true;
                if (isKeyPressed(['a', 'A', 'ArrowLeft'])) turnLeft = true;
                if (isKeyPressed(['d', 'D', 'ArrowRight'])) turnRight = true;
                if (isKeyPressed([' '])) shoot = true;
            }
        } else {
            // AI / Demo logic

            // Check for obstacles ahead
            let lookAheadDist = 60;
            let checkX = this.x + Math.cos(this.angle) * lookAheadDist;
            let checkY = this.y + Math.sin(this.angle) * lookAheadDist;
            let obstacleAhead = false;

            // Boundary checks ahead
            if (checkX < this.width || checkX > canvas.width - this.width ||
                checkY < this.height || checkY > canvas.height - this.height) {
                obstacleAhead = true;
            }

            // Rock checks ahead
            for(let r of rocks) {
                if (distance(checkX, checkY, r.x, r.y) < r.radius + this.width) {
                    obstacleAhead = true;
                    break;
                }
            }

            this.aiTimer -= dt;
            if (this.aiTimer <= 0) {
                this.aiTimer = 0.5 + Math.random() * 1.5;

                let target = this.isPlayer ? enemyTank : playerTank;
                if (target) {
                    // Decide State
                    if (this.health < 30) {
                        this.aiState = 'RETREAT';
                    } else if (distance(this.x, this.y, target.x, target.y) > 300) {
                        this.aiState = 'PATROL';
                    } else {
                        this.aiState = 'ATTACK';
                    }

                    let angleToTarget = Math.atan2(target.y - this.y, target.x - this.x);

                    if (this.aiState === 'RETREAT') {
                        angleToTarget += Math.PI; // Run away
                    } else if (this.aiState === 'ATTACK' && Math.random() > 0.5) {
                        // Strafing behavior
                        angleToTarget += (Math.random() > 0.5 ? Math.PI/4 : -Math.PI/4);
                    }

                    let angleDiff = angleToTarget - this.angle;

                    // Normalize angle
                    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

                    if (obstacleAhead) {
                        // Avoid obstacle by steering away
                        this.aiTurn = angleDiff > 0 ? -1 : 1;
                        this.aiMove = 1; // Keep moving to clear it
                        this.aiTimer = 0.3; // Check more frequently when avoiding
                    } else {
                        if (angleDiff > 0.1) {
                            this.aiTurn = 1;
                        } else if (angleDiff < -0.1) {
                            this.aiTurn = -1;
                        } else {
                            this.aiTurn = 0;
                        }

                        let dist = distance(this.x, this.y, target.x, target.y);

                        if (this.aiState === 'RETREAT') {
                            this.aiMove = 1; // Always move forward when retreating
                        } else {
                            if (dist > 200) {
                                this.aiMove = 1;
                            } else if (dist < 100) {
                                this.aiMove = -1;
                            } else {
                                this.aiMove = 0;
                            }
                        }
                    }

                    // Re-calculate raw angle diff for shooting so it still aims at player while strafing/retreating
                    let rawAngleDiff = Math.atan2(target.y - this.y, target.x - this.x) - this.angle;
                    while (rawAngleDiff > Math.PI) rawAngleDiff -= Math.PI * 2;
                    while (rawAngleDiff < -Math.PI) rawAngleDiff += Math.PI * 2;

                    if (Math.abs(rawAngleDiff) < 0.3 && distance(this.x, this.y, target.x, target.y) < 400 && Math.random() > 0.3) {
                        shoot = true;
                    }
                }
            }

            if (this.aiMove === 1) moveForward = true;
            if (this.aiMove === -1) moveBackward = true;
            if (this.aiTurn === 1) turnRight = true;
            if (this.aiTurn === -1) turnLeft = true;
        }

        if (turnLeft) this.angle -= this.rotSpeed * dt;
        if (turnRight) this.angle += this.rotSpeed * dt;

        // Apply acceleration
        if (this.isPlayer && joysticks && joysticks.move.active) {
            // Analog acceleration
            this.vx += analogMoveX * this.acceleration * dt;
            this.vy += analogMoveY * this.acceleration * dt;
        } else {
            // Digital acceleration
            if (moveForward) {
                this.vx += Math.cos(this.angle) * this.acceleration * dt;
                this.vy += Math.sin(this.angle) * this.acceleration * dt;
            } else if (moveBackward) {
                this.vx -= Math.cos(this.angle) * this.acceleration * 0.5 * dt;
                this.vy -= Math.sin(this.angle) * this.acceleration * 0.5 * dt;
            }
        }

        // Apply friction (frame-rate independent)
        let frictionFactor = Math.pow(this.friction, dt * 60);
        this.vx *= frictionFactor;
        this.vy *= frictionFactor;

        // Cap speed
        let speedSquared = this.vx * this.vx + this.vy * this.vy;
        if (speedSquared > currentSpeed * currentSpeed) {
            let magnitude = Math.sqrt(speedSquared);
            this.vx = (this.vx / magnitude) * currentSpeed;
            this.vy = (this.vy / magnitude) * currentSpeed;
        }

        // Stop completely if very slow
        if (Math.abs(this.vx) < 1) this.vx = 0;
        if (Math.abs(this.vy) < 1) this.vy = 0;

        let dx = this.vx * dt;
        let dy = this.vy * dt;

        let nextX = this.x + dx;
        let nextY = this.y + dy;

        // Bounds
        if (nextX < this.height/2) nextX = this.height/2;
        if (nextX > canvas.width - this.height/2) nextX = canvas.width - this.height/2;
        if (nextY < this.height/2) nextY = this.height/2;
        if (nextY > canvas.height - this.height/2) nextY = canvas.height - this.height/2;

        // Collision with rocks
        let bumped = false;
        for(let r of rocks) {
            if (distance(nextX, nextY, r.x, r.y) < r.radius + this.width/2) {
                bumped = true;
                break;
            }
        }

        // Collision with other tank
        let otherTank = this.isPlayer ? enemyTank : playerTank;
        if (otherTank && otherTank.health > 0 && distance(nextX, nextY, otherTank.x, otherTank.y) < this.width) {
            bumped = true;
            // Slight damage on ramming
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                this.health -= 0.1;
                otherTank.health -= 0.1;
                screenShake(5, 0.1);
                updateHUD(playerTank.health, enemyTank.health);
            }
        }

        if (bumped) {
            // Knockback / stop
            if (Math.abs(dx) > 0 || Math.abs(dy) > 0) playSound('bump');
            screenShake(3, 0.1);
            this.vx = 0;
            this.vy = 0;
        } else {
            this.x = nextX;
            this.y = nextY;
        }

        // Dust trails when moving fast
        if (particles && speedSquared > (currentSpeed * 0.5) * (currentSpeed * 0.5)) {
            if (Math.random() > 0.6) {
                let backX = this.x - Math.cos(this.angle) * this.width/2;
                let backY = this.y - Math.sin(this.angle) * this.width/2;
                if (window.spawnParticle) {
                    let p = window.spawnParticle(particles, backX, backY, '#554');
                    p.vx *= 0.2; // Slow down the dust
                    p.vy *= 0.2;
                    p.life = 0.5 + Math.random() * 0.5; // Shorter life
                }
            }
        }

        if (shoot && this.cooldown <= 0) {
            this.fire(projectiles, playSound, particles);
        }

        // Recover recoil
        if (this.recoil > 0) {
            this.recoil -= 30 * dt;
            if (this.recoil < 0) this.recoil = 0;
        }

        // Recover muzzle flash
        if (this.muzzleFlash > 0) {
            this.muzzleFlash -= 10 * dt;
            if (this.muzzleFlash < 0) this.muzzleFlash = 0;
        }
    }

    fire(projectiles, playSound, particles) {
        this.cooldown = (this.rapidTimer > 0) ? this.maxCooldown / 2 : this.maxCooldown;
        this.recoil = 8; // Visual recoil amount
        this.muzzleFlash = 1.0; // Flash intensity

        let barrelLength = this.height / 2 + 5;
        let spawnX = this.x + Math.cos(this.angle) * barrelLength;
        let spawnY = this.y + Math.sin(this.angle) * barrelLength;

        if (window.spawnProjectile) {
            window.spawnProjectile(projectiles, spawnX, spawnY, this.angle, this.isPlayer ? '#ff0' : '#f80', this.isPlayer ? 'player' : 'enemy');
        } else {
            projectiles.push(new Projectile(spawnX, spawnY, this.angle, this.isPlayer ? '#ff0' : '#f80', this.isPlayer ? 'player' : 'enemy'));
        }
        playSound('shoot');

        // Fire particles
        if (particles && window.spawnParticle) {
            for(let i=0; i<5; i++) {
                let p = window.spawnParticle(particles, spawnX, spawnY, '#fa0');
                p.vx = Math.cos(this.angle + (Math.random()-0.5)*0.5) * (150 + Math.random()*100);
                p.vy = Math.sin(this.angle + (Math.random()-0.5)*0.5) * (150 + Math.random()*100);
                p.life = 0.2 + Math.random()*0.2;
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Tracks
        ctx.fillStyle = '#444';
        ctx.fillRect(-this.width/2 - 2, -this.height/2 + 2, 4, this.height - 4);
        ctx.fillRect(this.width/2 - 2, -this.height/2 + 2, 4, this.height - 4);

        // Body
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);

        // Shield
        if (this.shieldTimer > 0) {
            ctx.strokeStyle = '#0ff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.height/2 + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Detail
        ctx.fillStyle = '#333';
        ctx.fillRect(-this.width/4, -this.height/4, this.width/2, this.height/2);

        // Barrel
        ctx.fillStyle = '#666';
        ctx.fillRect(-this.recoil, -3, this.height/2 + 10, 6);

        // Muzzle Flash
        if (this.muzzleFlash > 0) {
            ctx.globalAlpha = this.muzzleFlash;
            ctx.fillStyle = '#ff0';
            ctx.beginPath();
            ctx.arc(this.height/2 + 15 - this.recoil, 0, 8 * this.muzzleFlash, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.height/2 + 15 - this.recoil, 0, 4 * this.muzzleFlash, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        // Turret
        ctx.fillStyle = this.isPlayer ? '#0a0' : '#a00';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

window.distance = distance;
window.circleIntersect = circleIntersect;
window.rectIntersect = rectIntersect;
window.Particle = Particle;
window.PowerUp = PowerUp;
window.Rock = Rock;
window.Projectile = Projectile;
window.Tank = Tank;
