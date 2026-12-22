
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

let level = 1;
let points = [];
let currentPoint = 0;
let player = { x: 0, y: 0 };
let playing = false;
let completed = false;
let lastKeyTime = 0;

const levels = {
    1: {
        name: "BASIC ALIGNMENT",
        points: [
            [100, 390], [180, 310], [260, 230],
            [340, 310], [420, 390], [500, 310],
            [580, 230], [660, 310], [740, 390]
        ],
        fractures: [
            { x: 270, y: 390, w: 75, h: 30 },
            { x: 590, y: 390, w: 65, h: 30 }
        ]
    },
    2: {
        name: "DUAL TARGET REBOUNDS",
        points: [
            [100, 420], [180, 340], [260, 260],
            [340, 180], [420, 260], [500, 340],
            [580, 420], [660, 340], [740, 260],
            [660, 180], [580, 100]
        ],
        fractures: [
            { x: 260, y: 400, w: 85, h: 30 },
            { x: 450, y: 200, w: 70, h: 30 },
            { x: 600, y: 300, w: 80, h: 30 }
        ]
    }
};

function startGame() {
    menu.classList.add("hidden");
    result.classList.add("hidden");
    gameArea.classList.remove("hidden");

    const data = levels[level];
    points = data.points;
    currentPoint = 0;
    completed = false;
    playing = true;

    player.x = points[0][0];
    player.y = points[0][1];

    levelLabel.textContent = `LEVEL ${level}`;
    statusText.textContent = data.name;
    progressText.textContent = "0%";

    document.getElementById("instructions").textContent =
        "Click the next blueprint target in rhythm. Avoid the frost fractures.";

    draw();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Frost wall background
    ctx.fillStyle = "#0a2238";
    ctx.fillRect(0, 0, 900, 520);

    // Grid
    ctx.strokeStyle = "rgba(100,220,255,0.08)";
    ctx.lineWidth = 1;

    for (let x = 0; x < 900; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 520);
        ctx.stroke();
    }

    for (let y = 0; y < 520; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(900, y);
        ctx.stroke();
    }

    // Fractures
    levels[level].fractures.forEach(f => {
        ctx.fillStyle = "#5c2437";
        ctx.fillRect(f.x, f.y, f.w, f.h);

        ctx.strokeStyle = "#ff617e";
        ctx.lineWidth = 2;
        ctx.strokeRect(f.x, f.y, f.w, f.h);

        ctx.beginPath();
        ctx.moveTo(f.x + 5, f.y + 5);
        ctx.lineTo(f.x + f.w / 2, f.y + f.h - 5);
        ctx.lineTo(f.x + f.w - 5, f.y + 5);
        ctx.stroke();
    });

    // Blueprint path
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
    }

    ctx.strokeStyle = "#23648a";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Completed path
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i <= currentPoint; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
    }

    ctx.strokeStyle = "#68f1ff";
    ctx.lineWidth = 5;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00d9ff";
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Target points
    points.forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], i === currentPoint ? 12 : 7, 0, Math.PI * 2);

        ctx.fillStyle = i < currentPoint
            ? "#55f4c4"
            : i === currentPoint
                ? "#ffffff"
                : "#55b9dc";

        ctx.fill();

        ctx.strokeStyle = "#a6efff";
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Pantograph pointer
    ctx.beginPath();
    ctx.arc(player.x, player.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#00eaff";
    ctx.fill();
    ctx.shadowBlur = 0;
}

function handleTarget(x, y) {
    if (!playing || completed) return;

    const target = points[currentPoint];
    const distance = Math.hypot(x - target[0], y - target[1]);

    if (distance > 35) return;

    player.x = target[0];
    player.y = target[1];

    currentPoint++;

    const progress = Math.round(
        (currentPoint / (points.length - 1)) * 100
    );

    progressText.textContent = `${progress}%`;

    if (currentPoint >= points.length - 1) {
        winGame();
        return;
    }

    draw();
}

function loseGame() {
    playing = false;
    showResult("FROST FRACTURE!", "The brittle frost wall fractured. Restart the level and try again.", false);
}

function winGame() {
    playing = false;
    completed = true;

    if (level === 1) {
        showResult("LEVEL 1 COMPLETE!", "Basic pantograph alignment successful. Level 2 is unlocked.", true);
    } else {
        showResult("MISSION COMPLETE!", "Both Cryo Pantograph levels completed successfully!", false);
    }
}

function showResult(title, message, next) {
    gameArea.classList.add("hidden");
    result.classList.remove("hidden");

    document.getElementById("resultTitle").textContent = title;
    document.getElementById("resultMessage").textContent = message;

    nextBtn.classList.toggle("hidden", !next);
    nextBtn.textContent = "NEXT LEVEL";
}

canvas.addEventListener("click", event => {
    if (!playing) return;

    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;

    levels[level].fractures.forEach(f => {
        if (
            x >= f.x && x <= f.x + f.w &&
            y >= f.y && y <= f.y + f.h
        ) {
            loseGame();
        }
    });

    handleTarget(x, y);
});

document.addEventListener("keydown", event => {
    if (!playing) return;

    const now = Date.now();
    if (now - lastKeyTime < 120) return;
    lastKeyTime = now;

    const target = points[currentPoint];
    if (!target) return;

    if (event.key === "ArrowRight") {
        player.x += 12;
    } else if (event.key === "ArrowLeft") {
        player.x -= 12;
    } else if (event.key === "ArrowUp") {
        player.y -= 12;
    } else if (event.key === "ArrowDown") {
        player.y += 12;
    } else if (event.key === "Enter" || event.key === " ") {
        handleTarget(player.x, player.y);
    }

    player.x = Math.max(0, Math.min(900, player.x));
    player.y = Math.max(0, Math.min(520, player.y));

    levels[level].fractures.forEach(f => {
        if (
            player.x >= f.x && player.x <= f.x + f.w &&
            player.y >= f.y && player.y <= f.y + f.h
        ) {
            loseGame();
        }
    });

    draw();
});

startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", startGame);

nextBtn.addEventListener("click", () => {
    level = 2;
    startGame();
});
