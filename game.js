// Jumper - 2D Mario-Style Platformer
// Game logic: player physics, platforms, enemies, coins, levels

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Responsive canvas
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Game state
let gameState = 'start'; // start, playing, gameOver, levelComplete
let currentLevel = 1;
let score = 0;
let lives = 3;

// Player object
const player = {
  x: 100,
  y: 0,
  width: 32,
  height: 32,
  dx: 0,
  dy: 0,
  speed: 6,
  gravity: 0.8,
  jumpPower: -16,
  onGround: false,
  facingRight: true,
  invincible: 0,
  frame: 0,
  animationTimer: 0
};

// Level data structure
// Each level has platforms: {x, y, width, height}
// Enemies: {x, y, width, height, dx}
// Coins: {x, y, width, height}
// Goal: {x, y, width, height}
const levels = {
  1: {
    platforms: [
      {x: 0, y: canvas.height - 64, width: canvas.width, height: 64}, // ground
      {x: 200, y: 400, width: 150, height: 32},
      {x: 500, y: 300, width: 150, height: 32},
      {x: 800, y: 200, width: 200, height: 32}
    ],
    enemies: [
      {x: 300, y: 380, width: 32, height: 32, dx: 2},
      {x: 700, y: 280, width: 32, height: 32, dx: -2}
    ],
    coins: [
      {x: 250, y: 360, width: 24, height: 24},
      {x: 600, y: 260, width: 24, height: 24}
    ],
    goal: {x: 900, y: 160, width: 32, height: 32}
  },
  2: {
    platforms: [
      {x: 0, y: canvas.height - 64, width: canvas.width, height: 64},
      {x: 250, y: 450, width: 150, height: 32},
      {x: 550, y: 350, width: 150, height: 32},
      {x: 800, y: 250, width: 200, height: 32},
      {x: 1050, y: 150, width: 150, height: 32}
    ],
    enemies: [
      {x: 350, y: 430, width: 32, height: 32, dx: 3},
      {x: 850, y: 230, width: 32, height: 32, dx: -3}
    ],
    coins: [
      {x: 280, y: 410, width: 24, height: 24},
      {x: 650, y: 330, width: 24, height: 24},
      {x: 950, y: 210, width: 24, height: 24}
    ],
    goal: {x: 1150, y: 110, width: 32, height: 32}
  },
  3: {
    platforms: [
      {x: 0, y: canvas.height - 64, width: canvas.width, height: 64},
      {x: 200, y: 500, width: 150, height: 32},
      {x: 450, y: 400, width: 150, height: 32},
      {x: 700, y: 300, width: 200, height: 32},
      {x: 950, y: 200, width: 150, height: 32},
      {x: 1100, y: 100, width: 150, height: 32}
    ],
    enemies: [
      {x: 300, y: 480, width: 32, height: 32, dx: 2},
      {x: 650, y: 380, width: 32, height: 32, dx: -2},
      {x: 950, y: 280, width: 32, height: 32, dx: 3}
    ],
    coins: [
      {x: 250, y: 460, width: 24, height: 24},
      {x: 500, y: 360, width: 24, height: 24},
      {x: 800, y: 260, width: 24, height: 24}
    ],
    goal: {x: 1200, y: 160, width: 32, height: 32}
  }
};

// Current level data
let levelData;

// Input handling
const keys = {
  left: false,
  right: false,
  up: false,
  space: false
};

window.addEventListener('keydown', (e) => {
  switch(e.key) {
    case 'ArrowLeft': case 'a': keys.left = true; break;
    case 'ArrowRight': case 'd': keys.right = true; break;
    case 'ArrowUp': case 'w': keys.up = true; break;
    case ' ': e.preventDefault(); keys.space = true; break;
  }
});

window.addEventListener('keyup', (e) => {
  switch(e.key) {
    case 'ArrowLeft': case 'a': keys.left = false; break;
    case 'ArrowRight': case 'd': keys.right = false; break;
    case 'ArrowUp': case 'w': keys.up = false; break;
    case ' ': keys.space = false; break;
  }
});

// Initialize first level
function initLevel() {
  levelData = JSON.parse(JSON.stringify(levels[currentLevel]));
}

// Camera offset - follows player smoothly
let cameraX = 0;
let cameraTargetX = 0;

// Game functions
function handleInput() {
  if (keys.left) player.dx = -player.speed;
  else if (keys.right) player.dx = player.speed;
  else player.dx = 0;
  
  if ((keys.up || keys.space) && player.onGround) {
    player.dy = player.jumpPower;
    player.onGround = false;
  }
}

function applyPhysics() {
  // Gravity
  player.dy += player.gravity;
  
  // Move horizontally and check collisions
  player.x += player.dx;
  player.x = Math.max(0, Math.min(player.x, canvas.width - player.width));
  
  // Simple horizontal collision - just reverse direction if hitting wall
  if (player.dx > 0) player.x = Math.min(player.x, canvas.width - player.width);
  if (player.dx < 0) player.x = Math.max(player.x, 0);
  
  // Move vertically and check collisions
  player.y += player.dy;
  
  // Check platform collisions
  player.onGround = false;
  
  levelData.platforms.forEach(plat => {
    // Check if player is falling onto platform from above
    if (player.y + player.height > plat.y && 
        player.y < plat.y && 
        player.x + player.width > plat.x && 
        player.x < plat.x + plat.width) {
      // Landing on platform
      player.y = plat.y - player.height;
      player.dy = 0;
      player.onGround = true;
    }
  });
  
  // Check if fell below screen
  if (player.y > canvas.height) {
    lives--;
    if (lives <= 0) gameState = 'gameOver';
    else resetPlayer();
  }
  
  // Keep player in world bounds (left side)
  if (player.x < 0) player.x = 0;
}

function spawnEnemies() {
  levelData.enemies.forEach(enemy => {
    // Move enemy horizontally
    enemy.x += enemy.dx;
    
    // Simple wall reversal
    if (enemy.x <= 0 || enemy.x + enemy.width >= canvas.width) {
      enemy.dx = -enemy.dx;
    }
    
    // Check collision with player
    if (player.invincible <= 0) {
      if (player.x < enemy.x + enemy.width &&
          player.x + player.width > enemy.x &&
          player.y < enemy.y + enemy.height &&
          player.y + player.height > enemy.y) {
        // Player got hit by enemy
        lives--;
        player.invincible = 1000; // 2 seconds at 60fps
        if (lives <= 0) gameState = 'gameOver';
        else resetPlayer();
      }
    }
  });
}

function spawnCoins() {
  levelData.coins.forEach(coin => {
    // Check collision with player
    if (player.x < coin.x + coin.width &&
        player.x + player.width > coin.x &&
        player.y < coin.y + coin.height &&
        player.y + player.height > coin.y) {
      // Collect coin
      score += 100;
      // Remove coin by replacing with null position
      coin.y = -100;
    }
  });
}

function spawnGoal() {
  const goal = levelData.goal;
  
  // Check collision with player
  if (player.x < goal.x + goal.width &&
      player.x + player.width > goal.x &&
      player.y < goal.y + goal.height &&
      player.y + player.height > goal.y) {
    // Level complete!
    if (currentLevel < Object.keys(levels).length) {
      currentLevel++;
      score += 500; // bonus for completing level
      initLevel();
      gameState = 'levelComplete';
    } else {
      // All levels complete - you win!
      gameState = 'gameOver';
      document.getElementById('finalScore').innerText = `Final Score: ${score}`;
    }
  }
}

function resetPlayer() {
  player.x = 100;
  player.y = 0;
  player.dx = 0;
  player.dy = 0;
  player.onGround = false;
  player.invincible = 0;
}

function startGame() {
  gameState = 'playing';
  currentLevel = 1;
  score = 0;
  lives = 3;
  initLevel();
  hideScreens();
}

function restartGame() {
  startGame();
}

function nextLevel() {
  if (currentLevel < Object.keys(levels).length) {
    currentLevel++;
    score += 500;
    initLevel();
    gameState = 'playing';
    hideScreens();
  }
}

function hideScreens() {
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('gameOver').style.display = 'none';
  document.getElementById('levelComplete').style.display = 'none';
}

function gameOverScreen() {
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('gameOver').style.display = 'block';
  document.getElementById('finalScore').innerText = `Final Score: ${score}`;
}

function levelCompleteScreen() {
  document.getElementById('levelComplete').style.display = 'block';
  document.getElementById('levelMsg').innerText = `Level ${currentLevel} Complete! Score: +${score % 100}`;
}

function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (gameState === 'playing') {
    handleInput();
    applyPhysics();
    spawnEnemies();
    spawnCoins();
    spawnGoal();
    
    // Update camera - follow player with smooth transition
    cameraTargetX = player.x - canvas.width / 2 + player.width / 2;
    cameraX += (cameraTargetX - cameraX) * 0.1;
    
    // Draw level with camera offset
    ctx.save();
    ctx.translate(-cameraX + 20, 0); // slight offset so player stays visible
    
    // Draw platforms
    ctx.fillStyle = '#6b8e23';
    levelData.platforms.forEach(plat => {
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    });
    
    // Draw goal
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(levelData.goal.x - cameraX + 20, levelData.goal.y, levelData.goal.width, levelData.goal.height);
    
    // Draw enemies
    ctx.fillStyle = '#ff5252';
    levelData.enemies.forEach(enemy => {
      ctx.fillRect(enemy.x - cameraX + 20, enemy.y, enemy.width, enemy.height);
      // Simple enemy face
      ctx.fillStyle = '#000';
      ctx.beginPath();
      const eyeY = enemy.y + 10;
      ctx.ellipse(enemy.x - cameraX + 20 + 8, eyeY, 4, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(enemy.x - cameraX + 20 + enemy.width - 8, eyeY, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // Draw coins
    ctx.fillStyle = '#ffd700';
    levelData.coins.forEach(coin => {
      if (coin.y > 0) {
        ctx.beginPath();
        ctx.arc(coin.x - cameraX + 20 + coin.width / 2, coin.y + coin.height / 2, 8, 0, Math.PI * 2);
        ctx.fill();
        // Coin shine
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(coin.x - cameraX + 20 + coin.width / 2 - 4, coin.y + coin.height / 2 - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    
    // Draw player
    ctx.fillStyle = player.invincible > 0 && Math.floor(player.invincible / 100) % 2 === 0 ? '#fff' : '#e53935';
    ctx.fillRect(player.x, player.y, player.width, player.height);
    // Player face
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(player.x + player.width / 2, player.y + 12, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
    
    // UI
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 20, 40);
    ctx.fillText(`Lives: ${lives}`, canvas.width - 150, 40);
    ctx.fillText(`Level: ${currentLevel}`, canvas.width / 2 - 50, 40);
    
    // Check level completion
    spawnGoal();
    
    // If player went too far left without finishing, reset
    if (player.x < -200) resetPlayer();
    
  } else if (gameState === 'start') {
    // Draw start screen
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffcc00';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🍄 JUMPER', canvas.width / 2, canvas.height / 2 - 80);
    ctx.font = '24px Arial';
    ctx.fillText('A 2D Mario-Style Platformer', canvas.width / 2, canvas.height / 2 - 20);
  } else if (gameState === 'gameOver') {
    gameOverScreen();
  } else if (gameState === 'levelComplete') {
    levelCompleteScreen();
  }
  
  requestAnimationFrame(gameLoop);
}

// Start the game when page loads
document.getElementById('startScreen').addEventListener('click', startGame);

// Initialize
initLevel();

// Kick off game loop
gameLoop();
