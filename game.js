(() => {
  const canvas = document.querySelector('#game-canvas');
  const scoreElement = document.querySelector('#score');
  const highScoreElement = document.querySelector('#high-score');
  const statusElement = document.querySelector('#game-status');
  const startButton = document.querySelector('#start-button');
  const pauseButton = document.querySelector('#pause-button');
  const restartButton = document.querySelector('#restart-button');
  if (!canvas || !scoreElement || !highScoreElement || !statusElement || !startButton || !pauseButton || !restartButton) return;

  const context = canvas.getContext('2d');
  const gridSize = 20;
  const tickMs = 100;
  const cellSize = canvas.width / gridSize;
  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const keyDirections = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  let snake = [];
  let previousSnake = [];
  let food = { x: 0, y: 0 };
  let direction = directions.right;
  let nextDirection = directions.right;
  let score = 0;
  let highScore = Number(localStorage.getItem('snake-high-score') || 0);
  let timerId = null;
  let animationFrameId = null;
  let lastTickAt = 0;
  let gameState = 'ready';

  const now = () => (typeof performance === 'undefined' ? Date.now() : performance.now());
  const setStatus = (text) => { statusElement.textContent = text; };
  const updateScores = () => { scoreElement.textContent = String(score); highScoreElement.textContent = String(highScore); };
  const resetSnake = () => {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    previousSnake = snake.map((segment) => ({ ...segment }));
    direction = directions.right;
    nextDirection = directions.right;
    score = 0;
    lastTickAt = now();
    placeFood();
    updateScores();
    draw(1);
  };
  const placeFood = () => {
    const open = [];
    for (let y = 0; y < gridSize; y += 1) for (let x = 0; x < gridSize; x += 1) if (!snake.some((segment) => segment.x === x && segment.y === y)) open.push({ x, y });
    food = open[Math.floor(Math.random() * open.length)] || { x: 0, y: 0 };
  };
  const drawCell = (x, y, color, radius = 2) => {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2, radius);
    context.fill();
  };
  const visualPosition = (segment, index, progress) => {
    const previous = previousSnake[index] || segment;
    const xDelta = Math.abs(segment.x - previous.x) > 1 ? 0 : segment.x - previous.x;
    const yDelta = Math.abs(segment.y - previous.y) > 1 ? 0 : segment.y - previous.y;
    return { x: previous.x + xDelta * progress, y: previous.y + yDelta * progress };
  };
  const draw = (progress = 1) => {
    context.fillStyle = '#f8fcff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = 'rgba(33,112,135,.14)';
    for (let i = 0; i <= gridSize; i += 1) {
      context.beginPath(); context.moveTo(i * cellSize, 0); context.lineTo(i * cellSize, canvas.height); context.stroke();
      context.beginPath(); context.moveTo(0, i * cellSize); context.lineTo(canvas.width, i * cellSize); context.stroke();
    }
    drawCell(food.x, food.y, '#f59e0b', 5);
    snake.forEach((segment, index) => { const position = visualPosition(segment, index, progress); drawCell(position.x, position.y, index === 0 ? '#087f8c' : '#36a269', 4); });
  };
  const isOpposite = (candidate) => candidate.x + direction.x === 0 && candidate.y + direction.y === 0;
  const changeDirection = (name) => { const candidate = directions[name]; if (candidate && !isOpposite(candidate)) nextDirection = candidate; };
  const stopAnimation = () => { if (animationFrameId !== null) cancelAnimationFrame(animationFrameId); animationFrameId = null; };
  const animate = (timestamp) => {
    if (gameState !== 'playing') { animationFrameId = null; return; }
    const progress = Math.min((timestamp - lastTickAt) / tickMs, 1);
    draw(progress);
    animationFrameId = requestAnimationFrame(animate);
  };
  const startAnimation = () => { if (animationFrameId === null) animationFrameId = requestAnimationFrame(animate); };
  const finishGame = () => { clearInterval(timerId); timerId = null; stopAnimation(); gameState = 'over'; pauseButton.disabled = true; startButton.disabled = false; setStatus('게임 오버'); };
  const tick = () => {
    previousSnake = snake.map((segment) => ({ ...segment }));
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize;
    const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y);
    if (hitWall || hitSelf) { finishGame(); draw(1); return; }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) { score += 10; if (score > highScore) { highScore = score; localStorage.setItem('snake-high-score', String(highScore)); } placeFood(); updateScores(); } else snake.pop();
    lastTickAt = now();
    draw(0);
  };
  const startGame = () => { if (timerId) clearInterval(timerId); if (gameState === 'ready' || gameState === 'over') resetSnake(); gameState = 'playing'; setStatus('진행 중'); startButton.disabled = true; pauseButton.disabled = false; timerId = setInterval(tick, tickMs); startAnimation(); };
  const pauseGame = () => { if (gameState !== 'playing') return; clearInterval(timerId); timerId = null; stopAnimation(); gameState = 'paused'; setStatus('일시정지'); startButton.disabled = false; pauseButton.disabled = true; draw(1); };
  const restartGame = () => { clearInterval(timerId); timerId = null; stopAnimation(); gameState = 'ready'; startButton.disabled = false; pauseButton.disabled = true; setStatus('준비'); resetSnake(); };

  startButton.addEventListener('click', startGame);
  pauseButton.addEventListener('click', pauseGame);
  restartButton.addEventListener('click', restartGame);
  document.addEventListener('keydown', (event) => { const name = keyDirections[event.key]; if (name) { event.preventDefault(); changeDirection(name); } if (event.key === ' ' && gameState === 'playing') pauseGame(); });
  document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => changeDirection(button.dataset.direction)));
  highScoreElement.textContent = String(highScore);
  restartGame();
})();
