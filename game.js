
// ======================================================
// T-REX AVENTURERO
// ACTUALIZACIÓN 1 - TAMAÑOS, SALTO Y GRÁFICOS
// ======================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 960;
const H = 540;
const GROUND = 445;

// ======================================================
// ELEMENTOS HTML
// ======================================================

const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");
const gameoverScreen = document.getElementById("gameover-screen");

const gameUI = document.getElementById("game-ui");
const mobileControls = document.getElementById("mobile-controls");

const scoreElement = document.getElementById("score");
const finalScoreElement = document.getElementById("final-score");
const bestScoreElement = document.getElementById("best-score");

const startButton = document.getElementById("start-button");
const pauseButton = document.getElementById("pause-button");
const resumeButton = document.getElementById("resume-button");
const retryButton = document.getElementById("retry-button");
const restartPauseButton = document.getElementById("restart-pause-button");

// ======================================================
// IMÁGENES
// ======================================================

function loadImage(name) {
    const img = new Image();

    img.src = `assets/${name}`;

    img.onerror = () => {
        console.error("Error al cargar imagen:", name);
    };

    return img;
}

const images = {
    trex: loadImage("trex.png"),
    cerato: loadImage("cerato.png"),
    centurion: loadImage("centurion.png"),
    fondo: loadImage("fondo.png"),
    crater: loadImage("crater.png"),
    piedra: loadImage("piedra.png"),
    dinotriste: loadImage("dinotriste.png")
};

// ======================================================
// CONFIGURACIÓN DE TAMAÑOS
// ======================================================

const SIZE = {
    trexWidth: 135,
    trexHeight: 125,

    ceratoWidth: 120,
    ceratoHeight: 112,

    centurionWidth: 135,
    centurionHeight: 125,

    craterWidth: 110,
    craterHeight: 48,

    stoneWidth: 65,
    stoneHeight: 55
};

// ======================================================
// ESTADO GENERAL
// ======================================================

let gameState = "menu";

let score = 0;

let bestScore =
    Number(localStorage.getItem("trexBestScore")) || 0;

let cameraX = 0;
let lastTime = 0;

let enemyTimer = 0;
let craterTimer = 0;

let enemies = [];
let projectiles = [];
let craters = [];

let lastMoveDirection = 1;

let keys = {
    left: false,
    right: false,
    jump: false,
    fire: false
};

let player = {};

// ======================================================
// JUGADOR
// ======================================================

function createPlayer() {
    return {
        x: 260,
        y: GROUND - SIZE.trexHeight,

        width: SIZE.trexWidth,
        height: SIZE.trexHeight,

        vx: 0,
        vy: 0,

        speed: 5.2,

        // Salto aumentado y gravedad equilibrada.
        jumpForce: -19.5,
        gravity: 0.88,

        grounded: true,
        facing: 1,

        fireCooldown: 0,

        alive: true
    };
}

// ======================================================
// INICIAR Y REINICIAR
// ======================================================

function resetGame() {
    score = 0;

    cameraX = 0;

    enemyTimer = 1.2;
    craterTimer = 3.2;

    enemies = [];
    projectiles = [];
    craters = [];

    lastMoveDirection = 1;

    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys.fire = false;

    player = createPlayer();

    scoreElement.textContent = score;
}

function startGame() {
    resetGame();

    gameState = "playing";

    startScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");

    gameUI.classList.remove("hidden");

    updateMobileControls();

    lastTime = performance.now();
}

function pauseGame() {
    if (gameState !== "playing") return;

    gameState = "paused";

    clearKeys();

    mobileControls.classList.add("hidden");
    pauseScreen.classList.remove("hidden");
}

function resumeGame() {
    if (gameState !== "paused") return;

    gameState = "playing";

    pauseScreen.classList.add("hidden");

    updateMobileControls();

    lastTime = performance.now();
}

function restartGame() {
    gameoverScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");

    startGame();
}

function gameOver() {
    if (gameState !== "playing") return;

    gameState = "gameover";

    player.alive = false;

    clearKeys();

    if (score > bestScore) {
        bestScore = score;

        localStorage.setItem(
            "trexBestScore",
            String(bestScore)
        );
    }

    finalScoreElement.textContent = score;
    bestScoreElement.textContent = bestScore;

    gameUI.classList.add("hidden");
    mobileControls.classList.add("hidden");

    gameoverScreen.classList.remove("hidden");
}

function clearKeys() {
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys.fire = false;
}

function updateMobileControls() {
    const isMobile = window.matchMedia(
        "(pointer: coarse)"
    ).matches;

    if (isMobile && gameState === "playing") {
        mobileControls.classList.remove("hidden");
    } else {
        mobileControls.classList.add("hidden");
    }
}

// ======================================================
// CONTROLES DE TECLADO
// ======================================================

window.addEventListener("keydown", (e) => {

    // ENTER inicia la partida desde el menú principal.
    if (e.code === "Enter" && gameState === "menu" && !e.repeat) {
        e.preventDefault();
        startGame();
        return;
    }

    // R reinicia la partida después de Game Over.
    if (e.code === "KeyR" && gameState === "gameover" && !e.repeat) {
        e.preventDefault();
        restartGame();
        return;
    }

    if (
        ["Space", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.code)
    ) {
        e.preventDefault();
    }

    if (e.code === "KeyA" || e.code === "ArrowLeft") {
        keys.left = true;
    }

    if (e.code === "KeyD" || e.code === "ArrowRight") {
        keys.right = true;
    }

    if (
        (e.code === "KeyW" || e.code === "ArrowUp") &&
        !keys.jump
    ) {
        keys.jump = true;
        jumpPlayer();
    }

    if (e.code === "Space" && !keys.fire) {
        keys.fire = true;
        shootStone();
    }

    if (e.code === "Escape" && gameState === "playing") {
        pauseGame();
    }
});

window.addEventListener("keyup", (e) => {
    if (e.code === "KeyA" || e.code === "ArrowLeft") {
        keys.left = false;
    }

    if (e.code === "KeyD" || e.code === "ArrowRight") {
        keys.right = false;
    }

    if (e.code === "KeyW" || e.code === "ArrowUp") {
        keys.jump = false;
    }

    if (e.code === "Space") {
        keys.fire = false;
    }
});

window.addEventListener("blur", clearKeys);

// ======================================================
// CONTROLES TÁCTILES
// ======================================================

function setupTouchButton(id, action) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", (e) => {
        e.preventDefault();

        if (gameState !== "playing") return;

        button.classList.add("active");

        button.setPointerCapture(e.pointerId);

        action(true);
    });

    const release = (e) => {
        e.preventDefault();

        button.classList.remove("active");

        action(false);
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);

    button.addEventListener("lostpointercapture", () => {
        button.classList.remove("active");
        action(false);
    });
}

setupTouchButton("left-button", (value) => {
    keys.left = value;
});

setupTouchButton("right-button", (value) => {
    keys.right = value;
});

setupTouchButton("jump-button", (value) => {
    if (value && !keys.jump) {
        jumpPlayer();
    }

    keys.jump = value;
});

setupTouchButton("fire-button", (value) => {
    if (value) {
        shootStone();
    }

    keys.fire = value;
});

// ======================================================
// BOTONES DE INTERFAZ
// ======================================================

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", pauseGame);
resumeButton.addEventListener("click", resumeGame);
retryButton.addEventListener("click", restartGame);
restartPauseButton.addEventListener("click", restartGame);

// ======================================================
// SALTO
// ======================================================

function jumpPlayer() {
    if (gameState !== "playing") return;
    if (!player.grounded) return;

    player.vy = player.jumpForce;
    player.grounded = false;
}

// ======================================================
// LANZAMIENTO DE PIEDRAS
// ======================================================

function shootStone() {
    if (gameState !== "playing") return;
    if (player.fireCooldown > 0) return;

    const direction = player.facing;

    projectiles.push({
        x: direction === 1
            ? player.x + player.width - 12
            : player.x - SIZE.stoneWidth + 12,

        y: player.y + 48,

        width: SIZE.stoneWidth,
        height: SIZE.stoneHeight,

        vx: direction * 11,

        direction
    });

    player.fireCooldown = 0.32;
}

// ======================================================
// GENERACIÓN DE ENEMIGOS
// ======================================================

function spawnEnemy() {
    const direction = lastMoveDirection;

    const type = Math.random() < 0.65
        ? "cerato"
        : "centurion";

    const distance = 850 + Math.random() * 350;

    const isCerato = type === "cerato";

    const width = isCerato
        ? SIZE.ceratoWidth
        : SIZE.centurionWidth;

    const height = isCerato
        ? SIZE.ceratoHeight
        : SIZE.centurionHeight;

    enemies.push({
        type,

        x: player.x + direction * distance,

        y: GROUND - height,

        width,
        height,

        hp: isCerato ? 1 : 2,

        speed: isCerato
            ? 1.7 + Math.random() * 0.6
            : 1.25 + Math.random() * 0.5,

        vy: 0,

        grounded: true,

        jumpCooldown: 0,

        alive: true
    });
}

// ======================================================
// GENERACIÓN DE CRÁTERES
// ======================================================

function spawnCrater() {
    const direction = lastMoveDirection;

    const distance = 650 + Math.random() * 400;

    craters.push({
        x: player.x + direction * distance,

        y: GROUND - SIZE.craterHeight,

        width: SIZE.craterWidth,
        height: SIZE.craterHeight
    });
}

// ======================================================
// ACTUALIZAR JUGADOR
// ======================================================

function updatePlayer(dt) {
    const frame = dt / 16.667;

    if (keys.left) {
        player.vx = -player.speed;
        player.facing = -1;
        lastMoveDirection = -1;

    } else if (keys.right) {
        player.vx = player.speed;
        player.facing = 1;
        lastMoveDirection = 1;

    } else {
        player.vx *= Math.pow(0.72, frame);

        if (Math.abs(player.vx) < 0.1) {
            player.vx = 0;
        }
    }

    player.x += player.vx * frame;

    player.vy += player.gravity * frame;
    player.y += player.vy * frame;

    if (player.y + player.height >= GROUND) {
        player.y = GROUND - player.height;

        player.vy = 0;
        player.grounded = true;
    }

    if (player.fireCooldown > 0) {
        player.fireCooldown -= dt / 1000;
    }

    cameraX = player.x - 260;

    // COLISIÓN CON CRÁTERES
    for (const crater of craters) {
        const playerLeft = player.x + 20;
        const playerRight = player.x + player.width - 20;

        // Zona central del cráter: solo el 50% de su ancho
        const craterLeft = crater.x + crater.width * 0.325;
        const craterRight = crater.x + crater.width * 0.675;

        const horizontalOverlap =
            playerLeft < craterRight &&
            playerRight > craterLeft;

        const playerFeet = player.y + player.height - 5;
        const dangerTop = GROUND - 19;

        if (
            horizontalOverlap &&
            playerFeet > dangerTop &&
            player.grounded
        ) {
            gameOver();
            return;
        }
    }
}

// ======================================================
// ACTUALIZAR ENEMIGOS
// ======================================================

function updateEnemies(dt) {
    const frame = dt / 16.667;

    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        const direction = player.x < enemy.x ? -1 : 1;

        enemy.x += direction * enemy.speed * frame;

        // DETECTAR CRÁTERES PARA QUE LOS ENEMIGOS SALTEN
        if (enemy.grounded) {
            for (const crater of craters) {
                const distance = (crater.x - enemy.x) * direction;

                if (
                    distance > 0 &&
                    distance < 155 &&
                    enemy.jumpCooldown <= 0
                ) {
                    enemy.vy = -13;
                    enemy.grounded = false;
                    enemy.jumpCooldown = 1.5;
                    break;
                }
            }
        }

        // GRAVEDAD DE ENEMIGOS
        if (!enemy.grounded) {
            enemy.vy += 0.75 * frame;
            enemy.y += enemy.vy * frame;

            if (enemy.y + enemy.height >= GROUND) {
                enemy.y = GROUND - enemy.height;

                enemy.vy = 0;
                enemy.grounded = true;
            }
        }

        if (enemy.jumpCooldown > 0) {
            enemy.jumpCooldown -= dt / 1000;
        }

        // COLISIÓN AJUSTADA CON EL TREX
        if (rectCollision(
            player.x + 28,
            player.y + 20,
            player.width - 56,
            player.height - 28,

            enemy.x + 18,
            enemy.y + 18,
            enemy.width - 36,
            enemy.height - 25
        )) {
            gameOver();
            return;
        }

        if (Math.abs(enemy.x - player.x) > 1900) {
            enemies.splice(i, 1);
        }
    }
}

// ======================================================
// ACTUALIZAR PROYECTILES
// ======================================================

function updateProjectiles(dt) {
    const frame = dt / 16.667;

    for (let i = projectiles.length - 1; i >= 0; i--) {
        const stone = projectiles[i];

        stone.x += stone.vx * frame;

        let hit = false;

        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];

            if (rectCollision(
                stone.x + 3,
                stone.y + 3,
                stone.width - 6,
                stone.height - 6,

                enemy.x + 12,
                enemy.y + 15,
                enemy.width - 24,
                enemy.height - 20
            )) {
                enemy.hp--;

                projectiles.splice(i, 1);

                hit = true;

                if (enemy.hp <= 0) {
                    score += enemy.type === "cerato" ? 1 : 2;

                    scoreElement.textContent = score;

                    enemies.splice(j, 1);
                }

                break;
            }
        }

        if (hit) continue;

        if (
            stone.x < cameraX - 250 ||
            stone.x > cameraX + W + 250
        ) {
            projectiles.splice(i, 1);
        }
    }
}

// ======================================================
// ACTUALIZAR CRÁTERES
// ======================================================

function updateCraters() {
    for (let i = craters.length - 1; i >= 0; i--) {
        if (Math.abs(craters[i].x - player.x) > 2000) {
            craters.splice(i, 1);
        }
    }
}

// ======================================================
// COLISIONES
// ======================================================

function rectCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
    return (
        x1 < x2 + w2 &&
        x1 + w1 > x2 &&
        y1 < y2 + h2 &&
        y1 + h1 > y2
    );
}

// ======================================================
// GENERACIÓN ALEATORIA
// ======================================================

function updateSpawning(dt) {
    const seconds = dt / 1000;

    enemyTimer -= seconds;
    craterTimer -= seconds;

    if (enemyTimer <= 0) {
        spawnEnemy();

        const difficulty = Math.min(score * 0.006, 0.65);

        enemyTimer =
            2.5 + Math.random() * 2.5 - (difficulty * 0.5);

        enemyTimer = Math.max(1.4, enemyTimer);
    }

    if (craterTimer <= 0) {
        spawnCrater();

        craterTimer = 3 + Math.random() * 3;
    }
}

// ======================================================
// DIBUJAR FONDO INFINITO
// ======================================================

function drawBackground() {
    const img = images.fondo;

    if (img.complete && img.naturalWidth > 0) {
        const scale = H / img.height;
        const tileWidth = img.width * scale;

        const offset = -(
            ((cameraX % tileWidth) + tileWidth) % tileWidth
        );

        for (
            let x = offset - tileWidth;
            x < W + tileWidth;
            x += tileWidth
        ) {
            ctx.drawImage(
                img,
                x,
                0,
                tileWidth,
                H
            );
        }

    } else {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);

        gradient.addColorStop(0, "#8bd7ed");
        gradient.addColorStop(1, "#d7e8a0");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = "#65934a";
        ctx.fillRect(0, GROUND, W, H - GROUND);
    }
}

// ======================================================
// DIBUJAR TREX
// ======================================================

function drawPlayer() {
    const img = images.trex;

    const screenX = player.x - cameraX;

    ctx.save();

    if (player.facing === -1) {
        ctx.translate(screenX + player.width, 0);
        ctx.scale(-1, 1);

        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(
                img,
                0,
                player.y,
                player.width,
                player.height
            );
        } else {
            drawFallbackTrex(0, player.y);
        }

    } else {
        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(
                img,
                screenX,
                player.y,
                player.width,
                player.height
            );
        } else {
            drawFallbackTrex(screenX, player.y);
        }
    }

    ctx.restore();
}

// ======================================================
// TREX DE RESPALDO
// ======================================================

function drawFallbackTrex(x, y) {
    ctx.fillStyle = "#6b9e45";

    ctx.fillRect(x + 15, y + 30, 90, 85);

    ctx.fillRect(x + 75, y + 5, 50, 55);

    ctx.fillStyle = "white";
    ctx.fillRect(x + 103, y + 16, 12, 12);

    ctx.fillStyle = "black";
    ctx.fillRect(x + 108, y + 20, 5, 5);
}

// ======================================================
// DIBUJAR ENEMIGOS
// ======================================================

function drawEnemies() {
    for (const enemy of enemies) {
        const screenX = enemy.x - cameraX;

        const img = enemy.type === "cerato"
            ? images.cerato
            : images.centurion;

        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(
                img,
                screenX,
                enemy.y,
                enemy.width,
                enemy.height
            );

        } else {
            ctx.fillStyle = enemy.type === "cerato"
                ? "#d66b47"
                : "#8174bb";

            ctx.fillRect(
                screenX + 10,
                enemy.y + 10,
                enemy.width - 20,
                enemy.height - 10
            );
        }

        // BARRA DE VIDA DEL CENTURIÓN
        if (enemy.type === "centurion") {
            const barWidth = 90;
            const barHeight = 11;

            const barX =
                screenX + (enemy.width - barWidth) / 2;

            const barY = enemy.y - 35;

            ctx.fillStyle = "white";
            ctx.font = "bold 17px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                enemy.hp === 1 ? "50%" : "100%",
                screenX + enemy.width / 2,
                barY - 5
            );

            ctx.fillStyle = "#333";
            ctx.fillRect(
                barX,
                barY,
                barWidth,
                barHeight
            );

            ctx.fillStyle =
                enemy.hp === 1 ? "#e4a62f" : "#45b74b";

            ctx.fillRect(
                barX,
                barY,
                barWidth * (enemy.hp / 2),
                barHeight
            );

            ctx.strokeStyle = "white";
            ctx.lineWidth = 2;

            ctx.strokeRect(
                barX,
                barY,
                barWidth,
                barHeight
            );
        }
    }
}

// ======================================================
// DIBUJAR PIEDRAS
// ======================================================

function drawProjectiles() {
    const img = images.piedra;

    for (const stone of projectiles) {
        // Ajustar coordenadas del mundo a la pantalla.
        const screenX = stone.x - cameraX;

        ctx.save();

        if (img.complete && img.naturalWidth > 0) {
            if (stone.direction === -1) {
                ctx.translate(
                    screenX + stone.width,
                    stone.y
                );

                ctx.scale(-1, 1);

                ctx.drawImage(
                    img,
                    0,
                    0,
                    stone.width,
                    stone.height
                );

            } else {
                ctx.drawImage(
                    img,
                    screenX,
                    stone.y,
                    stone.width,
                    stone.height
                );
            }

        } else {
            // Piedra provisional si piedra.png no carga.
            ctx.fillStyle = "#777";
            ctx.strokeStyle = "#333";
            ctx.lineWidth = 3;

            ctx.beginPath();

            ctx.ellipse(
                screenX + stone.width / 2,
                stone.y + stone.height / 2,
                stone.width / 2,
                stone.height / 2,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();
            ctx.stroke();
        }

        ctx.restore();
    }
}

// ======================================================
// DIBUJAR CRÁTERES
// ======================================================

function drawCraters() {
    const img = images.crater;

    for (const crater of craters) {
        const screenX = crater.x - cameraX;

        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(
                img,
                screenX,
                crater.y,
                crater.width,
                crater.height
            );

        } else {
            ctx.fillStyle = "#513c2b";

            ctx.beginPath();

            ctx.ellipse(
                screenX + crater.width / 2,
                crater.y + crater.height / 2,
                crater.width / 2,
                crater.height / 2,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }
    }
}

// ======================================================
// ACTUALIZACIÓN GENERAL
// ======================================================

function update(dt) {
    if (gameState !== "playing") return;

    updatePlayer(dt);

    if (gameState !== "playing") return;

    updateSpawning(dt);
    updateEnemies(dt);
    updateProjectiles(dt);
    updateCraters();
}

// ======================================================
// DIBUJADO GENERAL
// ======================================================

function draw() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();

    drawCraters();
    drawEnemies();
    drawProjectiles();

    if (player.alive) {
        drawPlayer();
    }
}

// ======================================================
// BUCLE PRINCIPAL
// ======================================================

function gameLoop(timestamp) {
    let dt = timestamp - lastTime;

    if (!Number.isFinite(dt) || dt <= 0) {
        dt = 16.667;
    }

    dt = Math.min(dt, 40);

    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

// ======================================================
// ORIENTACIÓN
// ======================================================

function checkOrientation() {
    const orientationScreen =
        document.getElementById("orientation-screen");

    const isMobile = window.matchMedia(
        "(pointer: coarse)"
    ).matches;

    const isPortrait =
        window.innerHeight > window.innerWidth;

    if (isMobile && isPortrait) {
        orientationScreen.style.display = "flex";
    } else {
        orientationScreen.style.display = "none";
    }
}

window.addEventListener("resize", () => {
    checkOrientation();
    updateMobileControls();
});

window.addEventListener("orientationchange", () => {
    checkOrientation();
    updateMobileControls();
});

// ======================================================
// CONFIGURACIÓN INICIAL
// ======================================================

canvas.width = W;
canvas.height = H;

bestScoreElement.textContent = bestScore;

player = createPlayer();

lastTime = performance.now();

checkOrientation();

requestAnimationFrame(gameLoop);
