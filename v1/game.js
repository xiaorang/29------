class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreDisplay = document.getElementById('score-display');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over');
        this.finalScoreDisplay = document.getElementById('final-score');
        
        this.cellSize = 20;
        this.gameSpeed = 120;
        this.score = 0;
        this.isPaused = false;
        this.gameStarted = false;
        
        this.snake = [];
        this.food = null;
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        this.snakeWaveOffset = 0;
        this.snakeColors = {
            head: '#4ecca3',
            body: '#4ecca3',
            tail: '#3db391'
        };
        
        this.fruitTypes = [
            { name: 'apple', emoji: '🍎', size: 18 },
            { name: 'banana', emoji: '🍌', size: 20 },
            { name: 'grape', emoji: '🍇', size: 18 },
            { name: 'strawberry', emoji: '🍓', size: 18 },
            { name: 'orange', emoji: '🍊', size: 18 },
            { name: 'cherry', emoji: '🍒', size: 16 },
            { name: 'peach', emoji: '🍑', size: 18 },
            { name: 'pineapple', emoji: '🍍', size: 20 }
        ];
        
        this.scoreAnimations = [];
        this.totalScore = 0;
        
        this.obstacles = [];
        this.obstacleCount = 8; // 障碍物数量
        
        this.init();
        this.setupEventListeners();
        this.resizeCanvas();
    }

    init() {
        window.addEventListener('resize', () => this.resizeCanvas());
        
        document.getElementById('start-button').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restart-button').addEventListener('click', () => {
            this.restartGame();
        });
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        if (this.gameStarted) {
            this.draw();
        }
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (!this.gameStarted) return;
            
            switch(e.key.toLowerCase()) {
                case 'arrowup':
                case 'w':
                    if (this.direction.y === 0) this.nextDirection = { x: 0, y: -1 };
                    break;
                case 'arrowdown':
                case 's':
                    if (this.direction.y === 0) this.nextDirection = { x: 0, y: 1 };
                    break;
                case 'arrowleft':
                case 'a':
                    if (this.direction.x === 0) this.nextDirection = { x: -1, y: 0 };
                    break;
                case 'arrowright':
                case 'd':
                    if (this.direction.x === 0) this.nextDirection = { x: 1, y: 0 };
                    break;
                case ' ':
                    this.togglePause();
                    break;
            }
        });
    }

    startGame() {
        this.startScreen.style.display = 'none';
        this.gameStarted = true;
        this.isPaused = false;
        this.totalScore = 0;
        
        const centerX = Math.floor(this.canvas.width / 2 / this.cellSize);
        const centerY = Math.floor(this.canvas.height / 2 / this.cellSize);
        
        this.snake = [
            { x: centerX, y: centerY },
            { x: centerX - 1, y: centerY },
            { x: centerX - 2, y: centerY }
        ];
        
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        this.generateObstacles();
        this.generateFood();
        
        this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
    }

    togglePause() {
        if (!this.gameStarted) return;
        
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            clearInterval(this.gameLoop);
        } else {
            this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
        }
    }

    update() {
        if (this.isPaused) return;
        
        this.direction = { ...this.nextDirection };
        
        const head = { ...this.snake[0] };
        head.x += this.direction.x;
        head.y += this.direction.y;
        
        if (this.checkCollision(head)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        if (head.x === this.food.x && head.y === this.food.y) {
            this.totalScore += 10;
            this.createScoreAnimation(head.x, head.y, 10);
            this.generateFood();
            
            if (this.score % 50 === 0 && this.gameSpeed > 60) {
                this.gameSpeed -= 5;
                clearInterval(this.gameLoop);
                this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
            }
        } else {
            this.snake.pop();
        }
        
        this.snakeWaveOffset = (this.snakeWaveOffset + 0.1) % (Math.PI * 2);
        this.updateScoreAnimations();
        this.draw();
    }

    checkCollision(head) {
        // 检查墙壁碰撞
        if (head.x < 0 || head.x >= Math.floor(this.canvas.width / this.cellSize) ||
            head.y < 0 || head.y >= Math.floor(this.canvas.height / this.cellSize)) {
            return true;
        }
        
        // 检查蛇身碰撞
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }
        
        // 检查障碍物碰撞
        for (const obstacle of this.obstacles) {
            if (obstacle.size === 1) {
                // 1x1障碍物
                if (head.x === obstacle.x && head.y === obstacle.y) {
                    return true;
                }
            } else {
                // 2x2障碍物
                if ((head.x === obstacle.x && head.y === obstacle.y) ||
                    (head.x === obstacle.x + 1 && head.y === obstacle.y) ||
                    (head.x === obstacle.x && head.y === obstacle.y + 1) ||
                    (head.x === obstacle.x + 1 && head.y === obstacle.y + 1)) {
                    return true;
                }
            }
        }
        
        return false;
    }

    generateObstacles() {
        this.obstacles = [];
        const maxX = Math.floor(this.canvas.width / this.cellSize);
        const maxY = Math.floor(this.canvas.height / this.cellSize);
        
        for (let i = 0; i < this.obstacleCount; i++) {
            let obstacle;
            let attempts = 0;
            
            do {
                obstacle = {
                    x: Math.floor(Math.random() * maxX),
                    y: Math.floor(Math.random() * maxY),
                    size: Math.random() > 0.7 ? 2 : 1 // 70%概率为1x1石头，30%概率为2x2大石头
                };
                attempts++;
            } while (
                (this.isPositionOccupied(obstacle) || 
                 this.isTooCloseToSnake(obstacle) ||
                 this.isTooCloseToOtherObstacles(obstacle)) && 
                attempts < 100
            );
            
            if (attempts < 100) {
                this.obstacles.push(obstacle);
            }
        }
    }

    isPositionOccupied(position) {
        // 检查是否与蛇身重叠
        if (this.snake.some(segment => segment.x === position.x && segment.y === position.y)) {
            return true;
        }
        
        // 检查是否与食物重叠
        if (this.food && position.x === this.food.x && position.y === this.food.y) {
            return true;
        }
        
        // 检查是否与障碍物重叠
        if (this.obstacles.some(obs => {
            if (obs.size === 1) {
                return obs.x === position.x && obs.y === position.y;
            } else {
                // 2x2障碍物检查四个格子
                return (obs.x === position.x && obs.y === position.y) ||
                       (obs.x + 1 === position.x && obs.y === position.y) ||
                       (obs.x === position.x && obs.y + 1 === position.y) ||
                       (obs.x + 1 === position.x && obs.y + 1 === position.y);
            }
        })) {
            return true;
        }
        
        return false;
    }

    isTooCloseToSnake(position) {
        const snakeHead = this.snake[0];
        const distance = Math.abs(position.x - snakeHead.x) + Math.abs(position.y - snakeHead.y);
        return distance < 3; // 确保障碍物不会离蛇头太近
    }

    isTooCloseToOtherObstacles(position) {
        return this.obstacles.some(obs => {
            const distance = Math.abs(position.x - obs.x) + Math.abs(position.y - obs.y);
            return distance < 2;
        });
    }

    generateFood() {
        const maxX = Math.floor(this.canvas.width / this.cellSize);
        const maxY = Math.floor(this.canvas.height / this.cellSize);
        
        let food;
        do {
            food = {
                x: Math.floor(Math.random() * maxX),
                y: Math.floor(Math.random() * maxY),
                type: this.fruitTypes[Math.floor(Math.random() * this.fruitTypes.length)]
            };
        } while (this.isPositionOccupied(food));
        
        this.food = food;
    }

    draw() {
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawObstacles();
        this.drawFood();
        this.drawSnake();
        this.drawScoreAnimations();
    }

    drawObstacles() {
        this.ctx.save();
        
        this.obstacles.forEach(obstacle => {
            const x = obstacle.x * this.cellSize;
            const y = obstacle.y * this.cellSize;
            const size = obstacle.size * this.cellSize;
            
            // 石头纹理渐变
            const gradient = this.ctx.createLinearGradient(x, y, x + size, y + size);
            gradient.addColorStop(0, '#8b7355');
            gradient.addColorStop(0.5, '#a1887f');
            gradient.addColorStop(1, '#6d4c41');
            
            this.ctx.fillStyle = gradient;
            
            // 绘制石头形状（带圆角的矩形）
            this.ctx.beginPath();
            this.ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 8);
            this.ctx.fill();
            
            // 添加石头纹理
            this.ctx.strokeStyle = '#5d4037';
            this.ctx.lineWidth = 1;
            
            // 绘制石头裂纹
            for (let i = 0; i < 3; i++) {
                const startX = x + 4 + Math.random() * (size - 8);
                const startY = y + 4 + Math.random() * (size - 8);
                const endX = startX + (Math.random() - 0.5) * 6;
                const endY = startY + (Math.random() - 0.5) * 6;
                
                this.ctx.beginPath();
                this.ctx.moveTo(startX, startY);
                this.ctx.lineTo(endX, endY);
                this.ctx.stroke();
            }
            
            // 添加高光效果
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.beginPath();
            this.ctx.arc(x + size/3, y + size/3, size/6, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.restore();
    }

    drawFood() {
        const x = this.food.x * this.cellSize;
        const y = this.food.y * this.cellSize;
        const centerX = x + this.cellSize/2;
        const centerY = y + this.cellSize/2;
        
        this.ctx.save();
        
        const fruit = this.food.type;
        const fontSize = fruit.size;
        
        // 设置字体样式
        this.ctx.font = `bold ${fontSize}px Arial, sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // 添加阴影效果增强立体感
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 3;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
        
        // 绘制emoji水果
        this.ctx.fillText(fruit.emoji, centerX, centerY);
        
        // 移除阴影
        this.ctx.shadowColor = 'transparent';
        this.ctx.shadowBlur = 0;
        this.ctx.shadowOffsetX = 0;
        this.ctx.shadowOffsetY = 0;
        
        this.ctx.restore();
    }

    drawSnake() {
        if (this.snake.length < 2) return;
        
        this.ctx.save();
        
        // 绘制蛇身（使用多个圆形段，逐渐变细）
        for (let i = 0; i < this.snake.length; i++) {
            const segment = this.snake[i];
            const x = segment.x * this.cellSize + this.cellSize/2;
            const y = segment.y * this.cellSize + this.cellSize/2;
            
            // 计算逐渐变细的半径
            const progress = i / (this.snake.length - 1); // 0到1的进度
            let radius;
            
            if (i === 0) {
                // 蛇头：最大半径
                radius = this.cellSize/2 - 1;
            } else if (i === this.snake.length - 1) {
                // 蛇尾：最小半径
                radius = this.cellSize/4;
            } else {
                // 蛇身：逐渐变细
                radius = this.cellSize/2 - 1 - (progress * (this.cellSize/2 - this.cellSize/4));
            }
            
            // 波动效果
            const waveIntensity = Math.sin(this.snakeWaveOffset + i * 0.3) * 2;
            const waveY = y + waveIntensity;
            
            // 创建渐变颜色（从头到尾颜色变化）
            const gradient = this.ctx.createRadialGradient(
                x, waveY, 0,
                x, waveY, radius
            );
            
            if (i === 0) {
                // 蛇头：亮绿色
                gradient.addColorStop(0, '#6de5c4');
                gradient.addColorStop(1, this.snakeColors.head);
            } else if (i === this.snake.length - 1) {
                // 蛇尾：暗绿色
                gradient.addColorStop(0, this.lightenColor(this.snakeColors.tail, 10));
                gradient.addColorStop(1, this.snakeColors.tail);
            } else {
                // 蛇身：中间颜色
                const colorProgress = progress;
                const r = Math.floor(78 + (61 - 78) * colorProgress);
                const g = Math.floor(204 + (179 - 204) * colorProgress);
                const b = Math.floor(163 + (145 - 163) * colorProgress);
                const bodyColor = `rgb(${r}, ${g}, ${b})`;
                
                gradient.addColorStop(0, this.lightenColor(bodyColor, 15));
                gradient.addColorStop(1, bodyColor);
            }
            
            this.ctx.fillStyle = gradient;
            
            // 绘制圆形段
            this.ctx.beginPath();
            this.ctx.arc(x, waveY, radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制段间连接（平滑过渡）
            if (i > 0) {
                const prevSegment = this.snake[i - 1];
                const prevX = prevSegment.x * this.cellSize + this.cellSize/2;
                const prevY = prevSegment.y * this.cellSize + this.cellSize/2;
                const prevWaveY = prevY + Math.sin(this.snakeWaveOffset + (i - 1) * 0.3) * 2;
                
                // 计算前一段的半径
                const prevProgress = (i - 1) / (this.snake.length - 1);
                const prevRadius = i === 1 ? this.cellSize/2 - 1 : 
                    this.cellSize/2 - 1 - (prevProgress * (this.cellSize/2 - this.cellSize/4));
                
                // 绘制连接区域
                this.drawSegmentConnection(prevX, prevWaveY, prevRadius, x, waveY, radius);
            }
        }
        
        // 绘制蛇眼
        this.drawSnakeEyes(this.snake[0].x * this.cellSize, this.snake[0].y * this.cellSize, this.cellSize);
        
        this.ctx.restore();
    }
    
    drawSegmentConnection(prevX, prevY, prevRadius, currX, currY, currRadius) {
        // 计算两个圆心的距离和角度
        const dx = currX - prevX;
        const dy = currY - prevY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        const angle = Math.atan2(dy, dx);
        
        // 创建连接区域的渐变
        const gradient = this.ctx.createLinearGradient(prevX, prevY, currX, currY);
        gradient.addColorStop(0, this.lightenColor(this.snakeColors.body, 10));
        gradient.addColorStop(1, this.snakeColors.body);
        
        this.ctx.fillStyle = gradient;
        
        // 绘制连接矩形
        this.ctx.beginPath();
        
        // 计算连接矩形的四个角点
        const perpAngle = angle + Math.PI/2;
        
        const p1x = prevX + Math.cos(perpAngle) * prevRadius;
        const p1y = prevY + Math.sin(perpAngle) * prevRadius;
        
        const p2x = prevX - Math.cos(perpAngle) * prevRadius;
        const p2y = prevY - Math.sin(perpAngle) * prevRadius;
        
        const p3x = currX - Math.cos(perpAngle) * currRadius;
        const p3y = currY - Math.sin(perpAngle) * currRadius;
        
        const p4x = currX + Math.cos(perpAngle) * currRadius;
        const p4y = currY + Math.sin(perpAngle) * currRadius;
        
        this.ctx.moveTo(p1x, p1y);
        this.ctx.lineTo(p2x, p2y);
        this.ctx.lineTo(p3x, p3y);
        this.ctx.lineTo(p4x, p4y);
        this.ctx.closePath();
        
        this.ctx.fill();
    }

    // 蛇的绘制方法已经整合到drawSnake()中

    drawSnakeEyes(x, y, size) {
        const eyeSize = size / 6;
        const pupilSize = eyeSize / 2;
        
        const leftEyeX = x + size/3;
        const rightEyeX = x + size * 2/3;
        const eyeY = y + size/3;
        
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(leftEyeX, eyeY, eyeSize, 0, Math.PI * 2);
        this.ctx.arc(rightEyeX, eyeY, eyeSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        const lookDirection = this.direction;
        const pupilOffset = eyeSize / 3;
        
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(
            leftEyeX + lookDirection.x * pupilOffset, 
            eyeY + lookDirection.y * pupilOffset, 
            pupilSize, 0, Math.PI * 2
        );
        this.ctx.arc(
            rightEyeX + lookDirection.x * pupilOffset, 
            eyeY + lookDirection.y * pupilOffset, 
            pupilSize, 0, Math.PI * 2
        );
        this.ctx.fill();
    }

    lightenColor(color, percent) {
        const num = parseInt(color.slice(1), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    createScoreAnimation(x, y, points) {
        const screenX = x * this.cellSize + this.cellSize/2;
        const screenY = y * this.cellSize + this.cellSize/2;
        
        this.scoreAnimations.push({
            x: screenX,
            y: screenY,
            points: points,
            life: 0,
            maxLife: 60, // 动画持续时间（帧数）
            velocity: -1.5, // 上升速度
            opacity: 1
        });
    }

    updateScoreAnimations() {
        for (let i = this.scoreAnimations.length - 1; i >= 0; i--) {
            const anim = this.scoreAnimations[i];
            anim.life++;
            anim.y += anim.velocity;
            
            // 计算透明度（逐渐消失）
            const progress = anim.life / anim.maxLife;
            anim.opacity = 1 - progress;
            
            // 移除完成动画
            if (anim.life >= anim.maxLife) {
                this.scoreAnimations.splice(i, 1);
            }
        }
    }

    drawScoreAnimations() {
        this.ctx.save();
        
        this.scoreAnimations.forEach(anim => {
            const fontSize = 20 + Math.sin(anim.life * 0.2) * 2; // 轻微脉动效果
            
            this.ctx.font = `bold ${fontSize}px Arial, sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            
            // 渐变颜色（从金色到白色）
            const gradient = this.ctx.createLinearGradient(0, anim.y - 10, 0, anim.y + 10);
            gradient.addColorStop(0, '#ffd700');
            gradient.addColorStop(0.5, '#ffffff');
            gradient.addColorStop(1, '#ffd700');
            
            this.ctx.fillStyle = gradient;
            this.ctx.globalAlpha = anim.opacity;
            
            // 添加发光效果
            this.ctx.shadowColor = '#ffd700';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowOffsetX = 0;
            this.ctx.shadowOffsetY = 0;
            
            // 绘制分数文本
            const text = `+${anim.points}`;
            this.ctx.fillText(text, anim.x, anim.y);
            
            // 移除阴影效果
            this.ctx.shadowColor = 'transparent';
            this.ctx.shadowBlur = 0;
        });
        
        this.ctx.restore();
    }

    updateScore() {
        // 这个方法现在不再使用，因为分数显示改为动画效果
    }

    gameOver() {
        clearInterval(this.gameLoop);
        this.finalScoreDisplay.textContent = `最终得分: ${this.totalScore}`;
        this.gameOverScreen.style.display = 'block';
    }

    restartGame() {
        this.gameOverScreen.style.display = 'none';
        this.startGame();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});