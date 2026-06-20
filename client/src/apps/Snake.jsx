import React, { useState, useEffect, useCallback, useRef } from 'react';

const SnakeGame = () => {
    const canvasRef = useRef(null);
    const [score, setScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [highScore, setHighScore] = useState(parseInt(localStorage.getItem('snake-highscore') || '0'));

    const GRID_SIZE = 20;
    const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
    const INITIAL_DIR = { x: 0, y: -1 };

    const [snake, setSnake] = useState(INITIAL_SNAKE);
    const [dir, setDir] = useState(INITIAL_DIR);
    const [food, setFood] = useState({ x: 5, y: 5 });

    const moveSnake = useCallback(() => {
        if (gameOver) return;

        const newSnake = [...snake];
        const head = { x: newSnake[0].x + dir.x, y: newSnake[0].y + dir.y };

        // Wall collision
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
            setGameOver(true);
            return;
        }

        // Self collision
        if (newSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
            setGameOver(true);
            return;
        }

        newSnake.unshift(head);

        // Food collision
        if (head.x === food.x && head.y === food.y) {
            setScore(s => s + 10);
            generateFood(newSnake);
        } else {
            newSnake.pop();
        }

        setSnake(newSnake);
    }, [snake, dir, food, gameOver]);

    const generateFood = (currentSnake) => {
        let newFood;
        while (true) {
            newFood = {
                x: Math.floor(Math.random() * GRID_SIZE),
                y: Math.floor(Math.random() * GRID_SIZE)
            };
            if (!currentSnake.some(s => s.x === newFood.x && s.y === newFood.y)) break;
        }
        setFood(newFood);
    };

    useEffect(() => {
        const handleKeyPress = (e) => {
            switch (e.key) {
                case 'ArrowUp': if (dir.y === 0) setDir({ x: 0, y: -1 }); break;
                case 'ArrowDown': if (dir.y === 0) setDir({ x: 0, y: 1 }); break;
                case 'ArrowLeft': if (dir.x === 0) setDir({ x: -1, y: 0 }); break;
                case 'ArrowRight': if (dir.x === 0) setDir({ x: 1, y: 0 }); break;
            }
        };
        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [dir]);

    useEffect(() => {
        const interval = setInterval(moveSnake, 150);
        return () => clearInterval(interval);
    }, [moveSnake]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const cell = W / GRID_SIZE;

        // Clear
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, W, H);

        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, H); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(W, i * cell); ctx.stroke();
        }

        // Snake
        snake.forEach((segment, i) => {
            ctx.fillStyle = i === 0 ? '#3b82f6' : '#1d4ed8';
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#3b82f6';
            ctx.fillRect(segment.x * cell + 2, segment.y * cell + 2, cell - 4, cell - 4);
        });

        // Food
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.beginPath();
        ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell / 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }, [snake, food]);

    useEffect(() => {
        if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('snake-highscore', score.toString());
        }
    }, [score, highScore]);

    return (
        <div className="flex flex-col items-center justify-center h-full bg-[#0a0a0a] text-white p-8 font-sans">
            <div className="flex justify-between w-full max-w-[400px] mb-6">
                <div className="flex flex-col">
                    <span className="text-white/40 text-[10px] uppercase font-black tracking-widest">Score</span>
                    <span className="text-2xl font-black text-blue-500">{score}</span>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-white/40 text-[10px] uppercase font-black tracking-widest">High Score</span>
                    <span className="text-2xl font-black text-purple-500">{highScore}</span>
                </div>
            </div>

            <div className="relative group">
                <canvas 
                    ref={canvasRef} 
                    width={400} 
                    height={400} 
                    className="rounded-2xl border border-white/10 shadow-2xl transition-all duration-500 group-hover:border-blue-500/30"
                />
                
                {gameOver && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center animate-scale-up">
                        <h2 className="text-4xl font-black mb-2 text-white italic tracking-tighter">GAME OVER</h2>
                        <p className="text-white/60 mb-8 text-sm uppercase tracking-widest">The snake bit itself</p>
                        <button 
                            onClick={() => {
                                setSnake(INITIAL_SNAKE);
                                setDir(INITIAL_DIR);
                                setGameOver(false);
                                setScore(0);
                            }}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-full font-bold transition-all hover:scale-105 active:scale-95 shadow-lg shadow-blue-500/20"
                        >
                            TRY AGAIN
                        </button>
                    </div>
                )}
            </div>

            <div className="mt-8 flex space-x-4 text-white/20 text-[10px] font-bold uppercase tracking-[0.2em]">
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg border border-white/5 flex items-center justify-center text-white/40">↑</div>
                    <span>Move Up</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg border border-white/5 flex items-center justify-center text-white/40">↓</div>
                    <span>Move Down</span>
                </div>
            </div>
        </div>
    );
};

export default SnakeGame;
