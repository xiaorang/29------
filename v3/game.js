class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 延迟获取DOM元素，确保DOM已加载
        this.scoreDisplay = null;
        this.startScreen = null;
        this.gameOverScreen = null;
        this.finalScoreDisplay = null;
        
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
        
        this.foods = [
            { name: 'apple', emoji: '🍎', size: 18 },
            { name: 'banana', emoji: '🍌', size: 20 },
            { name: 'grape', emoji: '🍇', size: 18 },
            { name: 'strawberry', emoji: '🍓', size: 18 },
            { name: 'orange', emoji: '🍊', size: 18 },
            { name: 'cherry', emoji: '🍒', size: 16 },
            { name: 'peach', emoji: '🍑', size: 18 },
            { name: 'pineapple', emoji: '🍍', size: 20 }
        ];
        
        this.animalFoods = [
            { name: 'mouse', emoji: '🐭', size: 18 },
            { name: 'rabbit', emoji: '🐰', size: 18 },
            { name: 'frog', emoji: '🐸', size: 18 },
            { name: 'bird', emoji: '🐦', size: 18 },
            { name: 'fish', emoji: '🐠', size: 18 },
            { name: 'butterfly', emoji: '🦋', size: 18 },
            { name: 'ladybug', emoji: '🐞', size: 18 }
        ];
        
        this.applianceFoods = [
            { name: 'tv', emoji: '📺', size: 20 },
            { name: 'computer', emoji: '💻', size: 20 },
            { name: 'clock', emoji: '⏰', size: 18 },
            { name: 'lamp', emoji: '💡', size: 18 }
        ];
        
        this.scoreAnimations = [];
        this.totalScore = 0;
        
        this.obstacles = [];
        this.obstacleCount = 8; // 障碍物数量
        
        // 关卡系统
        this.currentLevel = 1;
        this.levelScore = 0;
        this.levelTargetScore = 100;
        this.gate = {
            x: 0,
            y: 0,
            width: 3,
            height: 3,
            isOpen: false,
            snakeEntering: false,
            snakeExiting: false
        };
        this.stageCleared = false;
        
        this.gameOver = false;
        this.gameWon = false;
        
        // 关卡数据
        this.levelData = null;
        this.customLevels = null;
        
        // 礼花效果
        this.fireworks = [];
        this.victorySnake = null;
        
        this.init();
        this.setupEventListeners();
        this.resizeCanvas();
        this.loadLevelData();
    }

    async loadLevelData() {
        try {
            const response = await fetch('gates.json');
            if (response.ok) {
                const data = await response.json();
                this.customLevels = data.levels;
                console.log('关卡数据加载成功:', this.customLevels);
            }
        } catch (err) {
            console.log('使用默认关卡设置');
        }
    }

    getCurrentLevelData() {
        if (this.customLevels && this.customLevels[this.currentLevel - 1]) {
            return this.customLevels[this.currentLevel - 1];
        }
        return null;
    }

    returnToStartScreen() {
        // 停止胜利动画
        if (this.victoryLoop) {
            clearInterval(this.victoryLoop);
            this.victoryLoop = null;
        }
        
        this.gameOver = false;
        this.gameWon = false;
        this.gameStarted = false;
        this.victorySnake = null;
        this.fireworks = [];
        
        // 隐藏游戏结束界面
        const gameOverScreen = document.getElementById('game-over');
        gameOverScreen.style.display = 'none';
        
        // 显示开始界面
        const startScreen = document.getElementById('start-screen');
        startScreen.style.display = 'flex';
        
        // 重置游戏状态
        clearInterval(this.gameLoop);
        this.gameLoop = null;
        
        // 重绘封面
        this.draw();
    }

    init() {
        // 初始化DOM元素引用
        this.initDOMReferences();
        
        window.addEventListener('resize', () => this.resizeCanvas());
        this.resizeCanvas();
        
        document.getElementById('start-button').addEventListener('click', () => {
            this.startGame();
        });
        
        if (this.gameStarted) {
            this.draw();
        }
    }

    initDOMReferences() {
        this.scoreDisplay = document.getElementById('score-display');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over');
        this.finalScoreDisplay = document.getElementById('final-score');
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
            // 游戏胜利时，回车键返回封面
            if (this.gameWon) {
                if (e.key === 'Enter') {
                    this.returnToStartScreen();
                }
                return;
            }
            
            // 游戏未开始时，回车键开始游戏
            if (!this.gameStarted && !this.gameOver) {
                if (e.key === 'Enter') {
                    this.startGame();
                }
                return;
            }
            
            // 游戏结束时，回车键返回封面
            if (this.gameOver) {
                if (e.key === 'Enter') {
                    this.returnToStartScreen();
                }
                return;
            }
            
            // 关卡完成时，回车键进入下一关
            if (this.stageCleared) {
                if (e.key === 'Enter') {
                    this.startNextLevel();
                }
                return;
            }
            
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
        // 确保游戏结束界面隐藏
        const gameOverScreen = document.getElementById('game-over');
        gameOverScreen.style.display = 'none';
        
        this.startScreen.style.display = 'none';
        this.gameStarted = true;
        this.isPaused = false;
        this.gameOver = false;
        this.totalScore = 0;
        this.levelScore = 0;
        this.currentLevel = 1;
        this.stageCleared = false;
        
        const centerX = Math.floor(this.canvas.width / 2 / this.cellSize);
        const centerY = Math.floor(this.canvas.height / 2 / this.cellSize);
        
        // 设置门洞位置（在屏幕正中间）
        const maxX = Math.floor(this.canvas.width / this.cellSize);
        const maxY = Math.floor(this.canvas.height / this.cellSize);
        this.gate.x = Math.floor(maxX / 2);
        this.gate.y = Math.floor(maxY / 2);
        this.gate.width = 1; // 改为1x1大小
        this.gate.height = 1;
        this.gate.isOpen = false;
        this.gate.snakeEntering = false;
        this.gate.snakeExiting = false;
        
        this.snake = [
            { x: centerX, y: centerY },
            { x: centerX - 1, y: centerY },
            { x: centerX - 2, y: centerY }
        ];
        
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        
        // 设置过关分数
        const levelData = this.getCurrentLevelData();
        if (levelData && levelData.targetScore) {
            this.levelTargetScore = levelData.targetScore;
        } else {
            this.levelTargetScore = 100;
        }
        
        this.generateObstacles();
        this.generateFood();
        
        this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
    }

    startNextLevel() {
        // 检查是否是最后一关
        const totalLevels = this.customLevels ? this.customLevels.length : 3;
        if (this.currentLevel >= totalLevels) {
            // 游戏胜利
            this.gameWon = true;
            this.initVictoryScene();
            return;
        }
        
        this.currentLevel++;
        this.levelScore = 0;
        this.stageCleared = false;
        this.gate.isOpen = false;
        this.gate.snakeEntering = false;
        this.gate.snakeExiting = true; // 蛇从门洞中出来
        
        // 更新过关分数
        const levelData = this.getCurrentLevelData();
        if (levelData && levelData.targetScore) {
            this.levelTargetScore = levelData.targetScore;
        } else {
            this.levelTargetScore = 100;
        }
        
        // 蛇从门洞中开始出现
        const snakeLength = this.snake.length;
        this.snake = [];
        
        // 蛇头从门洞位置开始
        for (let i = 0; i < snakeLength; i++) {
            this.snake.push({
                x: this.gate.x,
                y: this.gate.y
            });
        }
        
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
            this.showGameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        if (head.x === this.food.x && head.y === this.food.y) {
            this.totalScore += 10;
            this.levelScore += 10;
            this.createScoreAnimation(head.x, head.y, 10);
            this.generateFood();
            
            // 检查是否达到开门条件
            if (this.levelScore >= this.levelTargetScore && !this.gate.isOpen) {
                this.gate.isOpen = true;
            }
            
            if (this.totalScore % 50 === 0 && this.gameSpeed > 60) {
                this.gameSpeed -= 5;
                clearInterval(this.gameLoop);
                this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
            }
        } else {
            this.snake.pop();
        }
        
        // 检查门洞相关逻辑
        this.checkGateLogic(head);
        
        this.snakeWaveOffset = (this.snakeWaveOffset + 0.1) % (Math.PI * 2);
        this.updateScoreAnimations();
        this.draw();
    }

    checkCollision(head) {
        // 如果蛇正在进入门洞，不再进行碰撞检测
        if (this.gate.snakeEntering) {
            return false;
        }
        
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
        
        // 检查门洞碰撞（门关闭时）
        if (!this.gate.isOpen && !this.gate.snakeExiting) {
            if (head.x === this.gate.x && head.y === this.gate.y) {
                return true;
            }
        }
        
        return false;
    }

    checkGateLogic(head) {
        // 检查蛇是否在进入门洞
        if (this.gate.isOpen && !this.gate.snakeEntering && !this.gate.snakeExiting) {
            if (head.x === this.gate.x && head.y === this.gate.y) {
                this.gate.snakeEntering = true;
                this.gate.enteringSegments = 0; // 记录已经进入门洞的蛇段数量
            }
        }
        
        // 蛇进入门洞的逻辑
        if (this.gate.snakeEntering) {
            // 每帧让一个蛇段进入门洞（逐渐消失）
            if (this.gate.enteringSegments < this.snake.length) {
                this.gate.enteringSegments++;
            }
            
            // 当所有蛇段都进入门洞后，关卡完成
            if (this.gate.enteringSegments >= this.snake.length) {
                this.stageCleared = true;
                clearInterval(this.gameLoop);
            }
        }
        
        // 检查蛇是否完全离开门洞（第二关开始）
        if (this.gate.snakeExiting) {
            const allOutOfGate = this.snake.every(segment => {
                return segment.x !== this.gate.x || segment.y !== this.gate.y;
            });
            
            if (allOutOfGate) {
                this.gate.snakeExiting = false;
                this.gate.isOpen = false; // 门洞关闭
            }
        }
    }

    generateObstacles() {
        this.obstacles = [];
        
        const levelData = this.getCurrentLevelData();
        
        // 如果有自定义关卡数据，使用它
        if (levelData) {
            const maxX = Math.floor(this.canvas.width / this.cellSize);
            const maxY = Math.floor(this.canvas.height / this.cellSize);
            
            // 生成小障碍物 (1x1)
            for (let i = 0; i < levelData.smallObstacles; i++) {
                let obstacle;
                let attempts = 0;
                
                do {
                    obstacle = {
                        x: Math.floor(Math.random() * maxX),
                        y: Math.floor(Math.random() * maxY),
                        size: 1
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
            
            // 生成大障碍物 (2x2)
            for (let i = 0; i < levelData.largeObstacles; i++) {
                let obstacle;
                let attempts = 0;
                
                do {
                    obstacle = {
                        x: Math.floor(Math.random() * maxX),
                        y: Math.floor(Math.random() * maxY),
                        size: 2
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
            return;
        }
        
        // 默认关卡设置
        if (this.currentLevel === 1) {
            return;
        }
        
        const maxX = Math.floor(this.canvas.width / this.cellSize);
        const maxY = Math.floor(this.canvas.height / this.cellSize);
        
        const obstacleCount = this.currentLevel >= 3 ? 12 : 8;
        
        for (let i = 0; i < obstacleCount; i++) {
            let obstacle;
            let attempts = 0;
            
            do {
                obstacle = {
                    x: Math.floor(Math.random() * maxX),
                    y: Math.floor(Math.random() * maxY),
                    size: Math.random() > 0.7 ? 2 : 1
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
        let attempts = 0;
        
        // 根据关卡选择食物类型
        let foodPool;
        const levelData = this.getCurrentLevelData();
        
        if (levelData && levelData.foods) {
            // 使用自定义关卡的食物
            foodPool = levelData.foods;
        } else if (this.currentLevel >= 3) {
            foodPool = this.applianceFoods;
        } else if (this.currentLevel >= 2) {
            foodPool = this.animalFoods;
        } else {
            foodPool = this.foods;
        }
        
        do {
            const selectedFood = foodPool[Math.floor(Math.random() * foodPool.length)];
            food = {
                x: Math.floor(Math.random() * maxX),
                y: Math.floor(Math.random() * maxY),
                ...selectedFood
            };
            attempts++;
        } while (this.isPositionOccupied(food) && attempts < 100);
        
        if (attempts < 100) {
            this.food = food;
        }
    }

    draw() {
        // 检查是否游戏胜利
        if (this.gameWon) {
            this.drawVictory();
            return;
        }
        
        // 根据关卡设置不同的背景色
        const levelData = this.getCurrentLevelData();
        if (levelData && levelData.backgroundColor) {
            this.ctx.fillStyle = levelData.backgroundColor;
        } else if (this.currentLevel >= 3) {
            this.ctx.fillStyle = '#2c2c2c';
        } else if (this.currentLevel >= 2) {
            this.ctx.fillStyle = '#1b5e20';
        } else {
            this.ctx.fillStyle = '#1a1a2e';
        }
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawGate();
        this.drawObstacles();
        this.drawFood();
        this.drawSnake();
        this.drawScoreAnimations();
        
        // 如果关卡完成，显示完成提示
        if (this.stageCleared) {
            this.drawStageCleared();
        }
    }

    drawGate() {
        const gateX = this.gate.x * this.cellSize;
        const gateY = this.gate.y * this.cellSize;
        const gateWidth = this.gate.width * this.cellSize;
        const gateHeight = this.gate.height * this.cellSize;
        
        this.ctx.save();
        
        // 绘制门洞背景（圆形门）
        this.ctx.fillStyle = this.gate.isOpen ? '#4caf50' : '#795548';
        this.ctx.beginPath();
        this.ctx.arc(gateX + gateWidth/2, gateY + gateHeight/2, gateWidth/2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 绘制门洞边框
        this.ctx.strokeStyle = '#3e2723';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(gateX + gateWidth/2, gateY + gateHeight/2, gateWidth/2, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // 如果门关闭，绘制门扇
        if (!this.gate.isOpen) {
            this.ctx.fillStyle = '#5d4037';
            this.ctx.beginPath();
            this.ctx.arc(gateX + gateWidth/2, gateY + gateHeight/2, gateWidth/2 - 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制门把手（小圆点）
            this.ctx.fillStyle = '#ffd700';
            this.ctx.beginPath();
            this.ctx.arc(gateX + gateWidth - 5, gateY + gateHeight/2, 2, 0, Math.PI * 2);
            this.ctx.fill();
        } else {
            // 门打开时的效果（发光）
            this.ctx.fillStyle = 'rgba(76, 175, 80, 0.5)';
            this.ctx.beginPath();
            this.ctx.arc(gateX + gateWidth/2, gateY + gateHeight/2, gateWidth/2, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // 绘制进度条（放在门洞下方）
        this.drawProgressBar(gateX - gateWidth/2, gateY + gateHeight + 5, gateWidth * 2);
        
        this.ctx.restore();
    }

    drawProgressBar(x, y, width) {
        const progress = Math.min(this.levelScore / this.levelTargetScore, 1);
        const barHeight = 6;
        
        // 进度条背景
        this.ctx.fillStyle = '#424242';
        this.ctx.fillRect(x, y, width, barHeight);
        
        // 进度条前景
        const gradient = this.ctx.createLinearGradient(x, y, x + width, y);
        gradient.addColorStop(0, '#ff9800');
        gradient.addColorStop(0.5, '#ffeb3b');
        gradient.addColorStop(1, '#4caf50');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, width * progress, barHeight);
        
        // 进度条边框
        this.ctx.strokeStyle = '#212121';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, width, barHeight);
        
        // 进度文本
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(`${this.levelScore}/${this.levelTargetScore}`, x + width/2, y + barHeight/2);
    }

    drawStageCleared() {
        this.ctx.save();
        
        // 半透明黑色背景
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 关卡完成文字
        this.ctx.fillStyle = '#4caf50';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('STAGE CLEARED!', this.canvas.width/2, this.canvas.height/2 - 50);
        
        // 关卡信息
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '24px Arial';
        this.ctx.fillText(`Level ${this.currentLevel} Completed`, this.canvas.width/2, this.canvas.height/2);
        
        // 提示信息
        this.ctx.fillStyle = '#ffeb3b';
        this.ctx.font = '18px Arial';
        this.ctx.fillText('按回车键进入下一关', this.canvas.width/2, this.canvas.height/2 + 50);
        
        this.ctx.restore();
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
        
        const fontSize = this.food.size;
        
        // 设置字体样式
        this.ctx.font = `bold ${fontSize}px Arial, sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // 添加阴影效果增强立体感
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 3;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
        
        // 绘制emoji食物
        this.ctx.fillText(this.food.emoji, centerX, centerY);
        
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
            // 如果蛇正在进入门洞，逐渐隐藏蛇段
            if (this.gate.snakeEntering && i < this.gate.enteringSegments) {
                continue; // 跳过已经进入门洞的蛇段
            }
            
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
        
        // 绘制蛇眼（如果蛇头没有进入门洞）
        if (!this.gate.snakeEntering || this.gate.enteringSegments === 0) {
            this.drawSnakeEyes(this.snake[0].x * this.cellSize, this.snake[0].y * this.cellSize, this.cellSize);
        }
        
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

    // 初始化胜利场景
    initVictoryScene() {
        clearInterval(this.gameLoop);
        this.fireworks = [];
        
        // 初始化胜利蛇（在屏幕下方左右盘旋）
        this.victorySnake = {
            segments: [],
            x: 0,
            y: this.canvas.height - 100,
            direction: 1,
            speed: 3,
            waveOffset: 0
        };
        
        // 创建蛇的段落
        for (let i = 0; i < 30; i++) {
            this.victorySnake.segments.push({
                x: -i * 15,
                y: 0
            });
        }
        
        // 开始胜利动画循环
        this.victoryLoop = setInterval(() => this.updateVictory(), 50);
    }

    // 更新胜利场景
    updateVictory() {
        // 更新胜利蛇的位置
        if (this.victorySnake) {
            this.victorySnake.waveOffset += 0.1;
            this.victorySnake.x += this.victorySnake.speed * this.victorySnake.direction;
            
            // 到达边界时转向
            if (this.victorySnake.x > this.canvas.width + 200) {
                this.victorySnake.direction = -1;
            } else if (this.victorySnake.x < -200) {
                this.victorySnake.direction = 1;
            }
            
            // 更新蛇身段落的波浪位置
            for (let i = 0; i < this.victorySnake.segments.length; i++) {
                const segment = this.victorySnake.segments[i];
                const waveY = Math.sin(this.victorySnake.waveOffset + i * 0.2) * 20;
                segment.x = this.victorySnake.x - i * 15 * this.victorySnake.direction;
                segment.y = this.victorySnake.y + waveY;
            }
        }
        
        // 随机添加礼花
        if (Math.random() < 0.05) {
            this.addFirework();
        }
        
        // 更新礼花
        this.updateFireworks();
        
        // 重绘
        this.drawVictory();
    }

    // 添加礼花
    addFirework() {
        const x = Math.random() * this.canvas.width;
        const y = Math.random() * (this.canvas.height * 0.6); // 只在上半部分
        const colors = ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ff44ff', '#44ffff', '#ff8844'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        const particles = [];
        const particleCount = 30 + Math.random() * 20;
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 3;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1,
                color: color
            });
        }
        
        this.fireworks.push({
            x: x,
            y: y,
            particles: particles,
            life: 1
        });
    }

    // 更新礼花
    updateFireworks() {
        for (let i = this.fireworks.length - 1; i >= 0; i--) {
            const firework = this.fireworks[i];
            firework.life -= 0.02;
            
            for (let j = firework.particles.length - 1; j >= 0; j--) {
                const p = firework.particles[j];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.05; // 重力
                p.life -= 0.015;
                
                if (p.life <= 0) {
                    firework.particles.splice(j, 1);
                }
            }
            
            if (firework.life <= 0 || firework.particles.length === 0) {
                this.fireworks.splice(i, 1);
            }
        }
    }

    // 绘制胜利画面
    drawVictory() {
        // 绘制深色背景
        this.ctx.fillStyle = '#0a0a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制礼花
        this.drawFireworks();
        
        // 绘制胜利文字
        this.ctx.save();
        
        // 主标题
        this.ctx.fillStyle = '#ffd700';
        this.ctx.font = 'bold 72px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowColor = '#ff8800';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('🎉 YOU WIN! 🎉', this.canvas.width / 2, this.canvas.height / 3);
        
        // 副标题
        this.ctx.fillStyle = '#4ecca3';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.shadowColor = '#4ecca3';
        this.ctx.shadowBlur = 10;
        this.ctx.fillText('恭喜通关所有关卡！', this.canvas.width / 2, this.canvas.height / 3 + 80);
        
        // 最终得分
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '24px Arial';
        this.ctx.shadowBlur = 0;
        this.ctx.fillText(`最终得分: ${this.totalScore}`, this.canvas.width / 2, this.canvas.height / 3 + 130);
        
        // 提示信息
        this.ctx.fillStyle = '#ffeb3b';
        this.ctx.font = '18px Arial';
        this.ctx.fillText('按回车键返回封面', this.canvas.width / 2, this.canvas.height / 3 + 180);
        
        this.ctx.restore();
        
        // 绘制胜利蛇
        this.drawVictorySnake();
    }

    // 绘制礼花
    drawFireworks() {
        this.ctx.save();
        
        this.fireworks.forEach(firework => {
            firework.particles.forEach(p => {
                this.ctx.globalAlpha = p.life;
                this.ctx.fillStyle = p.color;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            });
        });
        
        this.ctx.restore();
    }

    // 绘制胜利蛇
    drawVictorySnake() {
        if (!this.victorySnake) return;
        
        this.ctx.save();
        
        for (let i = 0; i < this.victorySnake.segments.length; i++) {
            const segment = this.victorySnake.segments[i];
            const progress = i / (this.victorySnake.segments.length - 1);
            
            // 计算半径（从头到尾逐渐变细）
            const maxRadius = 15;
            const minRadius = 8;
            const radius = maxRadius - (progress * (maxRadius - minRadius));
            
            // 创建渐变颜色
            const gradient = this.ctx.createRadialGradient(
                segment.x, segment.y, 0,
                segment.x, segment.y, radius
            );
            
            if (i === 0) {
                // 蛇头
                gradient.addColorStop(0, '#6de5c4');
                gradient.addColorStop(1, '#4ecca3');
            } else {
                // 蛇身
                const r = Math.floor(78 + (61 - 78) * progress);
                const g = Math.floor(204 + (179 - 204) * progress);
                const b = Math.floor(163 + (145 - 163) * progress);
                gradient.addColorStop(0, `rgb(${r + 20}, ${g + 20}, ${b + 20})`);
                gradient.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
            }
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(segment.x, segment.y, radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 绘制蛇头眼睛
            if (i === 0) {
                const eyeSize = 4;
                const pupilSize = 2;
                const eyeOffset = 6;
                const direction = this.victorySnake.direction;
                
                // 眼睛位置
                const leftEyeX = segment.x - eyeOffset * direction;
                const rightEyeX = segment.x + eyeOffset * direction;
                const eyeY = segment.y - 3;
                
                // 白眼珠
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(leftEyeX, eyeY, eyeSize, 0, Math.PI * 2);
                this.ctx.arc(rightEyeX, eyeY, eyeSize, 0, Math.PI * 2);
                this.ctx.fill();
                
                // 黑眼珠
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(leftEyeX + direction * 2, eyeY, pupilSize, 0, Math.PI * 2);
                this.ctx.arc(rightEyeX + direction * 2, eyeY, pupilSize, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
        
        this.ctx.restore();
    }

    showGameOver() {
        this.gameOver = true;
        clearInterval(this.gameLoop);
        
        const gameOverScreen = document.getElementById('game-over');
        const finalScoreElement = document.getElementById('final-score');
        
        finalScoreElement.textContent = `最终得分: ${this.totalScore}`;
        gameOverScreen.style.display = 'flex';
    }

    restartGame() {
        this.gameOverScreen.style.display = 'none';
        this.startGame();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});