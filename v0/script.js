document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const highScoreElement = document.getElementById('high-score');
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const restartBtn = document.getElementById('restartBtn');
    const gameOverElement = document.getElementById('gameOver');
    const finalScoreElement = document.getElementById('finalScore');

    // 游戏设置
    const gridSize = 20;
    const tileSize = canvas.width / gridSize;
    let snake = [{ x: 10, y: 10 }];
    let food = { x: 15, y: 15 };
    let dx = 1;
    let dy = 0;
    let score = 0;
    let highScore = localStorage.getItem('snakeHighScore') || 0;
    let gameLoop;
    let isPaused = false;
    let isGameOver = false;

    highScoreElement.textContent = highScore;

    // 键盘控制
    document.addEventListener('keydown', (e) => {
        const LEFT_KEY = 37;
        const RIGHT_KEY = 39;
        const UP_KEY = 38;
        const DOWN_KEY = 40;

        const keyPressed = e.keyCode;
        const goingUp = dy === -1;
        const goingDown = dy === 1;
        const goingRight = dx === 1;
        const goingLeft = dx === -1;

        if (keyPressed === LEFT_KEY && !goingRight) {
            dx = -1;
            dy = 0;
        }

        if (keyPressed === UP_KEY && !goingDown) {
            dx = 0;
            dy = -1;
        }

        if (keyPressed === RIGHT_KEY && !goingLeft) {
            dx = 1;
            dy = 0;
        }

        if (keyPressed === DOWN_KEY && !goingUp) {
            dx = 0;
            dy = 1;
        }
    });

    // 生成随机食物位置
    function generateFood() {
        food.x = Math.floor(Math.random() * gridSize);
        food.y = Math.floor(Math.random() * gridSize);

        // 确保食物不会出现在蛇身上
        const onSnake = snake.some(segment => segment.x === food.x && segment.y === food.y);
        if (onSnake) {
            generateFood();
        }
    }

    // 绘制蛇
    function drawSnake() {
        snake.forEach((segment, index) => {
            // 蛇头特殊颜色
            if (index === 0) {
                ctx.fillStyle = '#4CAF50';
            } else {
                ctx.fillStyle = '#8BC34A';
            }
            ctx.fillRect(segment.x * tileSize, segment.y * tileSize, tileSize - 1, tileSize - 1);
        });
    }

    // 绘制食物
    function drawFood() {
        ctx.fillStyle = '#FF5252';
        ctx.beginPath();
        ctx.arc(
            food.x * tileSize + tileSize / 2,
            food.y * tileSize + tileSize / 2,
            tileSize / 2 - 1,
            0,
            2 * Math.PI
        );
        ctx.fill();
    }

    // 绘制游戏
    function draw() {
        // 清空画布
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        drawSnake();
        drawFood();

        // 显示暂停文本
        if (isPaused) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.font = '24px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2);
        }
    }

    // 更新游戏状态
    function update() {
        if (isPaused || isGameOver) return;

        // 移动蛇
        const head = { x: snake[0].x + dx, y: snake[0].y + dy };
        snake.unshift(head);

        // 检查是否吃到食物
        if (head.x === food.x && head.y === food.y) {
            score += 10;
            scoreElement.textContent = score;
            generateFood();
        } else {
            // 如果没吃到食物，移除尾部
            snake.pop();
        }

        // 检查碰撞
        checkCollision();
    }

    // 检查碰撞
    function checkCollision() {
        const head = snake[0];

        // 撞墙
        if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize) {
            gameOver();
            return;
        }

        // 撞自己
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                gameOver();
                return;
            }
        }
    }

    // 游戏结束
    function gameOver() {
        isGameOver = true;
        clearInterval(gameLoop);
        gameOverElement.style.display = 'block';
        finalScoreElement.textContent = score;

        // 更新最高分
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('snakeHighScore', highScore);
            highScoreElement.textContent = highScore;
        }
    }

    // 开始游戏
    function startGame() {
        if (isGameOver) {
            // 重置游戏
            snake = [{ x: 10, y: 10 }];
            dx = 1;
            dy = 0;
            score = 0;
            scoreElement.textContent = score;
            isGameOver = false;
            gameOverElement.style.display = 'none';
            generateFood();
        }

        if (!gameLoop || isPaused) {
            isPaused = false;
            gameLoop = setInterval(() => {
                update();
                draw();
            }, 100);
            startBtn.disabled = true;
            pauseBtn.disabled = false;
        }
    }

    // 暂停游戏
    function pauseGame() {
        isPaused = true;
        clearInterval(gameLoop);
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        draw(); // 重绘以显示暂停文本
    }

    // 事件监听
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    restartBtn.addEventListener('click', startGame);

    // 初始化生成食物
    generateFood();
    draw();
});