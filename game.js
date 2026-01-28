const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Configuration ---
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 100;
const SCROLL_SPEED = 5;
const TRIGGER_DISTANCE = 40;
const BLOCK_HEIGHT = 50;
const GAME_DURATION = 10 * 60; // 10 minutes
const SKIP_COOLDOWN_TIME = 30; // 30 seconds

// --- State Variables ---
let groundY = 300; // Will be updated by resize
let gameState = 'START'; 
let score = 0;
let distanceTraveled = 0;
let hearts = 5;
let timeLeft = GAME_DURATION;
let skipCooldown = 0; // New: Timer for skip button
let lastTime = Date.now();
let wordSuccessCount = 0;

// Entities
let player = {
    x: 100,
    y: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    isAttacking: false,
    attackTimer: 0,
    isDead: false,
    deathTimer: 0,
    hitTimer: 0
};

let obstacles = [];
let particles = [];
let keys = {};
let currentObstacle = null;
let currentWordObj = null;

// --- DOM Elements ---
const uiHearts = document.getElementById('hearts-container');
const uiScore = document.getElementById('score');
const uiTimer = document.getElementById('timer');
const uiSpelling = document.getElementById('spelling-interface');
const uiDefinition = document.getElementById('definition');
const uiWordStructure = document.getElementById('word-structure');
const uiInput = document.getElementById('word-input');
const uiFeedback = document.getElementById('feedback');
const btnSubmit = document.getElementById('submit-btn');
const btnSkip = document.getElementById('skip-btn');
const screenGameOver = document.getElementById('game-over-screen');
const screenStart = document.getElementById('start-screen');
const lblFinalScore = document.getElementById('final-score');
const btnRestart = document.getElementById('restart-btn');
const btnStart = document.getElementById('start-btn');

// --- Mob Types ---
const MOB_TYPES = [
    { name: 'Skeleton', color: '#DDDDDD' },
    { name: 'Zombie', color: '#00AA00' }
];

// --- Initialization & Resizing ---
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    groundY = canvas.height - 100;
    
    // Keep player on ground
    if (!player.isDead) {
        player.y = groundY - player.height;
    }
}
window.addEventListener('resize', resize);
resize(); // Call immediately

// --- Helper Functions ---
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatTime(seconds) {
    if (seconds < 0) seconds = 0;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateHearts() {
    let heartsStr = '';
    for (let i = 0; i < 5; i++) {
        heartsStr += i < hearts ? '❤️' : '🖤';
    }
    uiHearts.textContent = heartsStr;
}

// --- Game Logic ---
function spawnObstacle() {
    const type = Math.random() < 0.5 ? 'WALL' : 'MOB';
    let obstacle = {
        x: canvas.width + 100,
        y: groundY,
        type: type,
        width: 60,
        height: 100,
        color: '#8B4513',
        hitTimer: 0,
        attackTimer: 0,
        blocksDestroyed: 0
    };

    if (type === 'WALL') {
        const blocks = 4;
        obstacle.height = blocks * BLOCK_HEIGHT;
        obstacle.y = groundY - obstacle.height;
        obstacle.width = 70;
        obstacle.requiredWords = 2;
        obstacle.color = '#8B4513';
        obstacle.name = 'Wall';
        obstacle.totalBlocks = blocks;
    } else {
        const mobType = MOB_TYPES[randomInt(0, MOB_TYPES.length - 1)];
        obstacle.y = groundY - 90; 
        obstacle.height = 90;
        obstacle.width = 50;
        obstacle.requiredWords = 3;
        obstacle.color = mobType.color;
        obstacle.name = mobType.name;
    }

    if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < canvas.width - 300) {
        obstacles.push(obstacle);
    }
}

function pickWord() {
    if (typeof WORD_BANK === 'undefined' || WORD_BANK.length === 0) {
        return { word: "Error", sentence: "Word bank missing." };
    }
    const index = randomInt(0, WORD_BANK.length - 1);
    return WORD_BANK[index];
}

function startEncounter(obstacle) {
    gameState = 'ENCOUNTER';
    currentObstacle = obstacle;
    wordSuccessCount = 0;

    if (obstacle.type === 'WALL') {
        wordSuccessCount = obstacle.blocksDestroyed;
    }

    keys = {}; 
    showSpellingUI();
    nextWord();
}

function nextWord() {
    currentWordObj = pickWord();
    uiDefinition.textContent = currentWordObj.sentence;

    const word = currentWordObj.word;
    const firstLetter = word.charAt(0).toUpperCase();
    let structure = firstLetter + " ";
    for (let i = 1; i < word.length; i++) {
        structure += "_ ";
    }
    uiWordStructure.textContent = structure;

    uiInput.value = "";
    uiInput.focus();
    uiFeedback.textContent = "";
    uiFeedback.className = "";
}

function checkSpelling() {
    if (gameState !== 'ENCOUNTER') return;

    const input = uiInput.value.trim().toLowerCase();
    const target = currentWordObj.word.toLowerCase();

    if (input === target) {
        // Correct
        wordSuccessCount++;
        uiFeedback.textContent = "Correct!";
        uiFeedback.className = "correct";

        triggerPlayerAttack();

        if (currentObstacle.type === 'WALL') {
            currentObstacle.blocksDestroyed++;
        }

        if (wordSuccessCount >= currentObstacle.requiredWords) {
            setTimeout(() => {
                if (currentObstacle.type === 'MOB') {
                    const idx = obstacles.indexOf(currentObstacle);
                    if (idx > -1) obstacles.splice(idx, 1);
                }
                
                gameState = 'PLAYING';
                hideSpellingUI();
                currentObstacle = null;
            }, 500);
        } else {
            setTimeout(nextWord, 500);
        }
    } else {
        // Incorrect
        uiFeedback.textContent = "Try Again!";
        uiFeedback.className = "incorrect";
        uiInput.classList.add('shake');
        setTimeout(() => uiInput.classList.remove('shake'), 500);

        if (currentObstacle.type === 'MOB') {
            hearts--;
            updateHearts();
            triggerMobAttack(currentObstacle);
            triggerPlayerHit();

            if (hearts <= 0) {
                gameState = 'DYING';
                player.isDead = true;
                player.deathTimer = 0;
                hideSpellingUI();
            }
        }
    }
}

function triggerPlayerAttack() {
    player.isAttacking = true;
    player.attackTimer = 20;
    if (currentObstacle) {
        currentObstacle.hitTimer = 10;
        let pY = currentObstacle.y + currentObstacle.height / 2;
        if (currentObstacle.type === 'WALL') {
             pY = currentObstacle.y + currentObstacle.height - 25; 
        }
        createParticles(currentObstacle.x, pY, currentObstacle.type === 'WALL' ? '#8B4513' : 'red');
    }
}

function triggerMobAttack(mob) {
    mob.attackTimer = 20;
}

function triggerPlayerHit() {
    player.hitTimer = 20;
    createParticles(player.x, player.y, 'red');
}

function createParticles(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            life: 40,
            color: color
        });
    }
}

// --- UI Control ---
function showSpellingUI() {
    uiSpelling.classList.remove('hidden');
    uiInput.focus();
    updateSkipButton(); // Update immediately on show
}

function hideSpellingUI() {
    uiSpelling.classList.add('hidden');
    canvas.focus();
}

function updateSkipButton() {
    if (skipCooldown > 0) {
        btnSkip.disabled = true;
        btnSkip.textContent = `Skip (${Math.ceil(skipCooldown)})`;
    } else {
        btnSkip.disabled = false;
        btnSkip.textContent = "Skip";
    }
}

function skipWord() {
    if (gameState !== 'ENCOUNTER' || skipCooldown > 0) return;
    
    // Start Cooldown
    skipCooldown = SKIP_COOLDOWN_TIME;
    updateSkipButton();
    
    uiInput.value = "";
    uiFeedback.textContent = "Skipped!";
    setTimeout(nextWord, 500);
}

function gameOver() {
    gameState = 'GAMEOVER';
    screenGameOver.classList.remove('hidden');
    lblFinalScore.textContent = Math.floor(score);
    hideSpellingUI();
}

function restartGame() {
    score = 0;
    hearts = 5;
    timeLeft = GAME_DURATION;
    skipCooldown = 0;
    obstacles = [];
    particles = [];
    currentObstacle = null;
    gameState = 'PLAYING';
    
    player.isDead = false;
    player.deathTimer = 0;
    player.hitTimer = 0;
    player.attackTimer = 0;
    player.y = groundY - player.height;

    lastTime = Date.now();
    updateHearts();
    
    screenGameOver.classList.add('hidden');
    screenStart.classList.add('hidden');
}

// --- Input Handling ---
window.addEventListener('keydown', (e) => {
    if (gameState === 'ENCOUNTER') {
        if (e.key === 'Enter') checkSpelling();
        return;
    }
    keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

btnSubmit.addEventListener('click', checkSpelling);
btnSkip.addEventListener('click', skipWord);
btnRestart.addEventListener('click', restartGame);
btnStart.addEventListener('click', restartGame);

// --- Main Loop ---
function update() {
    const now = Date.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    // Timer logic
    if (gameState === 'PLAYING' || gameState === 'ENCOUNTER') {
        if (timeLeft > 0) {
            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0;
                gameOver();
            }
            uiTimer.textContent = formatTime(timeLeft);
        }
        
        // Skip Cooldown
        if (skipCooldown > 0) {
            skipCooldown -= dt;
            if (skipCooldown < 0) skipCooldown = 0;
            if (gameState === 'ENCOUNTER') {
                updateSkipButton(); // Update visual if menu open
            }
        }
    }

    if (gameState === 'PLAYING') {
        if (keys['ArrowRight']) {
            distanceTraveled += SCROLL_SPEED;
            score += 0.1;
            uiScore.textContent = Math.floor(score);

            // Obstacles
            for (let i = obstacles.length - 1; i >= 0; i--) {
                let obs = obstacles[i];
                obs.x -= SCROLL_SPEED;

                let passedWall = (obs.type === 'WALL' && obs.blocksDestroyed >= 2);
                
                if (!passedWall) {
                    if (obs.x < player.x + player.width + TRIGGER_DISTANCE &&
                        obs.x + obs.width > player.x) {
                        startEncounter(obs);
                    }
                }

                if (obs.x + obs.width < -100) {
                    obstacles.splice(i, 1);
                }
            }

            if (Math.random() < 0.015 && obstacles.length < 3) {
                spawnObstacle();
            }
        }
    } else if (gameState === 'DYING') {
        player.deathTimer++;
        if (player.deathTimer > 100) {
            gameOver();
        }
    }

    if (player.isAttacking) {
        player.attackTimer--;
        if (player.attackTimer <= 0) player.isAttacking = false;
    }
    if (player.hitTimer > 0) player.hitTimer--;

    obstacles.forEach(obs => {
        if (obs.hitTimer > 0) obs.hitTimer--;
        if (obs.attackTimer > 0) obs.attackTimer--;
    });

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Sky
    let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#87CEEB');
    grad.addColorStop(1, '#E0F7FA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Ground
    ctx.fillStyle = '#654321';
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
    ctx.fillStyle = '#00AA00';
    ctx.fillRect(0, groundY, canvas.width, 20);

    drawOliver();
    obstacles.forEach(drawEntity);

    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 5, 5);
    });
}

function drawOliver() {
    let x = player.x;
    let y = player.y;
    const w = player.width;
    const h = player.height;
    
    if (player.hitTimer > 0) y -= 20;

    const headSize = 30;
    const torsoHeight = 40;
    const legHeight = 30;
    const centerX = x + w / 2;

    ctx.save();

    if (player.isDead) {
        ctx.translate(centerX, y + h);
        ctx.rotate(Math.PI / 2);
        ctx.translate(-centerX, -(y + h));
        y += 20; 
    }

    // Determine flash color override
    // If just hit (timer > 0) and in a flash frame, we use red
    let isFlashing = (player.hitTimer > 0 && Math.floor(Date.now() / 50) % 2 === 0);
    
    // Helper for color
    const c = (normal) => isFlashing ? '#FF0000' : normal;

    // Legs
    ctx.fillStyle = c('#0000AA');
    ctx.fillRect(centerX - 12, y + headSize + torsoHeight, 10, legHeight);
    ctx.fillRect(centerX + 2, y + headSize + torsoHeight, 10, legHeight);

    // Torso
    ctx.fillStyle = c('#00AAAA');
    ctx.fillRect(centerX - 12, y + headSize, 24, torsoHeight);

    // Head
    ctx.fillStyle = c('#EAC086');
    ctx.fillRect(centerX - 12, y, 24, headSize);

    // Hair
    ctx.fillStyle = c('#3B240B');
    ctx.fillRect(centerX - 12, y, 24, 8);
    ctx.fillRect(centerX - 12, y, 4, 15);
    ctx.fillRect(centerX + 8, y, 4, 15);

    // Eyes
    ctx.fillStyle = player.isDead ? 'black' : c('#603000');
    if (player.isDead) {
        ctx.font = '12px monospace';
        ctx.fillText('X', centerX - 10, y + 18);
        ctx.fillText('X', centerX + 2, y + 18);
    } else {
        ctx.fillRect(centerX - 8, y + 12, 4, 4);
        ctx.fillRect(centerX + 4, y + 12, 4, 4);
    }

    // Arms
    if (!player.isDead) {
        ctx.save();
        const shoulderX = centerX + 8;
        const shoulderY = y + headSize + 5;
        ctx.translate(shoulderX, shoulderY);
        
        if (player.isAttacking) {
            ctx.rotate(Math.PI / 3);
        } else {
            ctx.rotate(-Math.PI / 6);
        }

        ctx.fillStyle = c('#EAC086');
        ctx.fillRect(0, 0, 8, 25);
        
        // Pickaxe
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(4, 20, 4, 35);
        
        ctx.fillStyle = '#00FFFF';
        ctx.beginPath();
        ctx.moveTo(-12, 50); 
        ctx.lineTo(24, 50);
        ctx.lineTo(10, 60);
        ctx.lineTo(2, 60);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    ctx.restore();
}

function drawEntity(obs) {
    let drawY = obs.y;
    let drawX = obs.x;

    if (obs.type === 'MOB') {
        if (obs.hitTimer > 0) drawY -= 20;
        if (obs.attackTimer > 0) {
            drawY -= 30;
            drawX -= 15;
        }
    }

    ctx.save();

    if (obs.type === 'MOB') {
        let isFlashing = (obs.hitTimer > 0 && Math.floor(Date.now() / 50) % 2 === 0);
        let baseColor = obs.color;
        if (isFlashing) baseColor = '#FF5555';

        if (obs.name === 'Zombie') {
             ctx.fillStyle = isFlashing ? '#FF5555' : '#00AA00'; // Skin
             ctx.fillRect(drawX + 10, drawY, 30, 30); // Head
             
             ctx.fillStyle = '#008080'; // Shirt
             ctx.fillRect(drawX + 10, drawY + 30, 30, 35);
             
             ctx.fillStyle = '#4A3B2A'; // Pants
             ctx.fillRect(drawX + 10, drawY + 65, 12, 25); 
             ctx.fillRect(drawX + 28, drawY + 65, 12, 25);
             
             ctx.fillStyle = '#00AA00';
             ctx.fillRect(drawX - 5, drawY + 30, 15, 8);
             ctx.fillRect(drawX + 40, drawY + 30, 15, 8);
             
             ctx.fillStyle = 'black';
             ctx.fillRect(drawX + 15, drawY + 10, 6, 6);
             ctx.fillRect(drawX + 29, drawY + 10, 6, 6);

        } else {
             ctx.fillStyle = isFlashing ? '#FF5555' : '#DDDDDD';
             ctx.fillRect(drawX + 15, drawY, 20, 90);
             ctx.fillStyle = '#555'; 
             ctx.fillRect(drawX + 15, drawY + 35, 20, 2);
             ctx.fillRect(drawX + 15, drawY + 45, 20, 2);
             ctx.fillStyle = 'black';
             ctx.fillRect(drawX + 18, drawY + 10, 5, 5);
             ctx.fillRect(drawX + 27, drawY + 10, 5, 5);
        }

        const barY = obs.y - 20;
        ctx.fillStyle = 'red';
        ctx.fillRect(obs.x, barY, obs.width, 8);
        ctx.fillStyle = 'green';
        const hpPct = (obs.requiredWords - (gameState==='ENCOUNTER' && currentObstacle===obs ? wordSuccessCount : 0)) / obs.requiredWords;
        ctx.fillRect(obs.x, barY, obs.width * Math.max(0, hpPct), 8);

    } else if (obs.type === 'WALL') {
        const numBlocks = obs.totalBlocks;
        const blockH = BLOCK_HEIGHT;
        
        for (let i = 0; i < numBlocks; i++) {
            let isDestroyed = false;
            if (obs.blocksDestroyed >= 1 && i === 1) isDestroyed = true; 
            if (obs.blocksDestroyed >= 2 && i === 0) isDestroyed = true; 
            
            if (!isDestroyed) {
                let blockTop = obs.y + ( (numBlocks - 1 - i) * blockH );
                ctx.fillStyle = obs.color;
                ctx.fillRect(drawX, blockTop, obs.width, blockH);
                ctx.strokeStyle = '#5c2e0e';
                ctx.lineWidth = 3;
                ctx.strokeRect(drawX, blockTop, obs.width, blockH);
                ctx.beginPath();
                ctx.moveTo(drawX, blockTop + blockH/2);
                ctx.lineTo(drawX + obs.width, blockTop + blockH/2);
                ctx.stroke();
            }
        }
    }

    ctx.restore();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

// Start
updateHearts();
loop();
