
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const gameArea = document.getElementById("gameArea");
const result = document.getElementById("result");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const nextBtn = document.getElementById("nextBtn");

const levelLabel = document.getElementById("levelLabel");
const statusText = document.getElementById("status");
const progressText = document.getElementById("progress");

const W = 900;
const H = 520;
const BEAT = 1000;
const PERFECT_WINDOW = 350;

let level = 1;
let points = [];
let bumpers = [];
let currentPoint = 0;
let player = { x: 0, y: 0 };
let playing = false;
let beatStart = 0;
let animationFrame = null;
let lastKeyTime = 0;

const levelData = {
    1: {
        name: "BASIC PANTOGRAPH ALIGNMENT",
        mini: [
            [80, 380], [110, 320], [140, 260],
            [170, 320], [200, 380], [230, 320],
            [260, 260]
        ],
        fractures: [
            { x: 540, y: 390, w: 65, h: 30 },
            { x: 700, y: 140, w: 65, h: 30 }
        ],
        bumpers: [],
        instructions: "Follow the scaled blueprint. Hit each target on the rhythm beat."
    },
    2: {
        name: "DUAL-LANE REBOUND CHALLENGE",
        mini: [
            [80, 380], [110, 320], [140, 260],
            [170, 200], [200, 260], [230, 320],
            [260, 380], [230, 200], [200, 140],
            [170, 200], [140, 140]
        ],
        fractures: [
            { x: 520, y: 385, w: 65, h: 35 },
            { x: 690, y: 130, w: 70, h: 35 }
        ],
        bumpers: [
            { x1: 460, y1: 380, x2: 540, y2: 300 },
            { x1: 650, y1: 190, x2: 730, y2: 270 }
        ],
        instructions: "Alternate between both lanes. Use angled bumpers to follow the rebound path."
    }
};

function scalePoint(p) {
    return {
        x: 350 + (p[0] - 80) * 2.4,
        y: 100 + (p[1] - 140) * 1.3
    };
}

function startGame() {
    cancelAnimationFrame(animationFrame);

    const data = levelData[level];

    points = data.mini.map(scalePoint);
    bumpers = data.bumpers;
    currentPoint = 0;
    playing = true;

    player.x = points[0].x;
    player.y = points[0].y;

    beatStart = performance.now() + 800;

    menu.classList.add("hidden");
    result.classList.add("hidden");
    gameArea.classList.remove("hidden");

    levelLabel.textContent = `LEVEL ${level}`;
    statusText.textContent = data.name;
    progressText.textContent = "0%";

    document.getElementById("instructions").textContent =
        data.instructions + " Use arrow keys + SPACE or click the target.";

    draw();
    animate();
}

function drawGrid() {
    ctx.fillStyle = "#071a2c";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(100,220,255,0.08)";
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
    }

    for (let y = 0; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }
}

function drawBlueprint() {
    const mini = levelData[level].mini;

    ctx.fillStyle = "#102d43";
    ctx.fillRect(25, 75, 290, 370);

    ctx.strokeStyle = "#397b9b";
    ctx.lineWidth = 1;
    ctx.strokeRect(25, 75, 290, 370);

    ctx.fillStyle = "#9beaff";
    ctx.font = "bold 14px Arial";
    ctx.fillText("MINI BLUEPRINT", 75, 55);

    ctx.beginPath();
    mini.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
    });

    ctx.strokeStyle = "#5adfff";
    ctx.lineWidth = 3;
    ctx.stroke();

    mini.forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 4, 0, Math.PI * 2);
        ctx.fillStyle = i <= currentPoint ? "#65ffca" : "#8bdfff";
        ctx.fill();
    });

    ctx.fillStyle = "#7ceaff";
    ctx.font = "12px Arial";
    ctx.fillText("SCALE × 2.4", 100, 425);
}

function drawGiantWall() {
    ctx.fillStyle = "#0b2940";
    ctx.fillRect(340, 75, 535, 370);

    ctx.strokeStyle = "#357da0";
    ctx.lineWidth = 1;
    ctx.strokeRect(340, 75, 535, 370);

    ctx.fillStyle = "#9beaff";
    ctx.font = "bold 14px Arial";
    ctx.fillText("GIANT FROST WALL", 520, 55);

    // Blueprint trace
    ctx.beginPath();
    points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });

    ctx.setLineDash([7, 8]);
    ctx.strokeStyle = "#397d9e";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);

    // Completed trace
    ctx.beginPath();
    for (let i = 0; i <= currentPoint; i++) {
        if (i === 0) ctx.moveTo(points[i].x, points[i].y);
        else ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.strokeStyle = "#5dffe0";
    ctx.lineWidth = 5;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00dfff";
    ctx.stroke();
    ctx.shadowBlur = 0;
}

function drawBumpers() {
    bumpers.forEach(b => {
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.strokeStyle = "#ffbd65";
        ctx.lineWidth = 9;
        ctx.stroke();

        ctx.strokeStyle = "#fff0b4";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#ffd77c";
        ctx.font = "11px Arial";
        ctx.fillText("REBOUND", b.x1, b.y1 - 12);
    });
}

function drawFractures() {
    levelData[level].fractures.forEach(f => {
        ctx.fillStyle = "#64253b";
        ctx.fillRect(f.x, f.y, f.w, f.h);

        ctx.strokeStyle = "#ff6685";
        ctx.lineWidth = 2;
        ctx.strokeRect(f.x, f.y, f.w, f.h);

        ctx.beginPath();
        ctx.moveTo(f.x + 5, f.y + 5);
        ctx.lineTo(f.x + f.w / 2, f.y + f.h - 5);
        ctx.lineTo(f.x + f.w - 5, f.y + 5);
        ctx.stroke();
    });
}

function drawTargets() {
    points.forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, i === currentPoint ? 13 : 7, 0, Math.PI * 2);

        ctx.fillStyle = i < currentPoint
            ? "#5dffca"
            : i === currentPoint
                ? "#ffffff"
                : "#63caff";

        ctx.fill();

        ctx.strokeStyle = "#a8f4ff";
        ctx.lineWidth = 2;
        ctx.stroke();
    });
}

function drawPlayer() {
    ctx.beginPath();
    ctx.arc(player.x, player.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#00eaff";
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawBeat(now) {
    const phase = ((now - beatStart) % BEAT + BEAT) % BEAT;
    const remaining = BEAT - phase;

    ctx.fillStyle = "#9ceaff";
    ctx.font = "bold 13px Arial";
    ctx.fillText("RHYTHM BEAT", 25, 475);

    ctx.fillStyle = "#173f59";
    ctx.fillRect(135, 463, 200, 13);

    ctx.fillStyle = phase < PERFECT_WINDOW ||
        phase > BEAT - PERFECT_WINDOW ? "#59ffd1" : "#36a8d1";

    ctx.fillRect(135, 463, 200 * (1 - phase / BEAT), 13);

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.fillText(
        phase < PERFECT_WINDOW || phase > BEAT - PERFECT_WINDOW
            ? "PERFECT WINDOW!"
            : "WAIT FOR THE BEAT",
        350,
        475
    );

    return remaining;
}

function draw() {
    drawGrid();
    drawBlueprint();
    drawGiantWall();
    drawFractures();
    drawBumpers();
    drawTargets();
    drawPlayer();
}

function animate() {
    if (!playing) return;

    const now = performance.now();
    draw();
    drawBeat(now);

    animationFrame = requestAnimationFrame(animate);
}

function isPerfectBeat() {
    const phase = ((performance.now() - beatStart) % BEAT + BEAT) % BEAT;

    return phase <= 450 || phase >= BEAT - 450;
}

function hitTarget(x, y) {
    if (!playing) return;

    const target = points[currentPoint];
    if (!target) return;

    const distance = Math.hypot(x - target.x, y - target.y);

    if (distance > 38) {
        statusText.textContent = "ALIGN WITH THE TARGET";
        return;
    }

    if (!isPerfectBeat()) {
        statusText.textContent = "MISSED THE RHYTHM!";
        loseGame("You missed the rhythm window. Try again.");
        return;
    }

    player.x = target.x;
    player.y = target.y;

    currentPoint++;

    const progress = Math.round(
        currentPoint / (points.length - 1) * 100
    );

    progressText.textContent = `${Math.min(progress, 100)}%`;

    if (currentPoint >= points.length) {
        winGame();
        return;
    }

    statusText.textContent = "PERFECT ALIGNMENT!";
}

function loseGame(message) {
    playing = false;
    cancelAnimationFrame(animationFrame);
    showResult("FROST FRACTURE!", message, false);
}

function winGame() {
    playing = false;
    cancelAnimationFrame(animationFrame);

    if (level === 1) {
        showResult(
            "LEVEL 1 COMPLETE!",
            "Basic pantograph alignment successful. Level 2 is unlocked.",
            true
        );
    } else {
        showResult(
            "MISSION COMPLETE!",
            "Both Cryo Pantograph levels completed successfully!",
            false
        );
    }
}

function showResult(title, message, showNext) {
    gameArea.classList.add("hidden");
    result.classList.remove("hidden");

    document.getElementById("resultTitle").textContent = title;
    document.getElementById("resultMessage").textContent = message;

    nextBtn.classList.toggle("hidden", !showNext);
}

function checkFracture(x, y) {
    return levelData[level].fractures.some(f =>
        x >= f.x && x <= f.x + f.w &&
        y >= f.y && y <= f.y + f.h
    );
}

canvas.addEventListener("click", event => {
    if (!playing) return;

    const rect = canvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) * W / rect.width;
    const y = (event.clientY - rect.top) * H / rect.height;

    if (checkFracture(x, y)) {
        loseGame("You touched a brittle frost fracture.");
        return;
    }

    hitTarget(x, y);
});

document.addEventListener("keydown", event => {
    if (!playing) return;

    const now = performance.now();
    if (now - lastKeyTime < 70) return;
    lastKeyTime = now;

    if (event.key.startsWith("Arrow")) {
        event.preventDefault();

        if (event.key === "ArrowRight") player.x += 12;
        if (event.key === "ArrowLeft") player.x -= 12;
        if (event.key === "ArrowUp") player.y -= 12;
        if (event.key === "ArrowDown") player.y += 12;

        player.x = Math.max(340, Math.min(875, player.x));
        player.y = Math.max(75, Math.min(445, player.y));

        if (checkFracture(player.x, player.y)) {
            loseGame("You touched a brittle frost fracture.");
            return;
        }

        draw();
    }

    if (event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        hitTarget(player.x, player.y);
    }
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

nextBtn.addEventListener("click", () => {
    level = 2;
    startGame();
});
