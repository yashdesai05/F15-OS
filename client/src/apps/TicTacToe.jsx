import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Circle, RefreshCcw, Users, User, Link as LinkIcon, ArrowRight, Video, Share2, Check } from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store';
import { SOCKET_URL } from '../config';

const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

const calculateWinner = (squares) => {
    for (let i = 0; i < winPatterns.length; i++) {
        const [a, b, c] = winPatterns[i];
        if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
            return { player: squares[a], line: [a, b, c] };
        }
    }
    return null;
};

const TicTacToe = ({ initialRoomId }) => {
    const { user } = useAuthStore();
    const [mode, setMode] = useState(initialRoomId ? 'online' : null);
    const [roomId, setRoomId] = useState('');
    const [roomInput, setRoomInput] = useState(initialRoomId || '');
    const [socket, setSocket] = useState(null);
    const [gameState, setGameState] = useState({
        players: [],
        state: Array(9).fill(null),
        isXNext: true
    });
    const [winner, setWinner] = useState(null);
    const [winningLine, setWinningLine] = useState([]);
    const [copied, setCopied] = useState(false);

    // Local state fallbacks
    const [localBoard, setLocalBoard] = useState(Array(9).fill(null));
    const [localXNext, setLocalXNext] = useState(true);

    const handleInvite = () => {
        const inviteUrl = `${window.location.origin}${window.location.pathname}?app=tictactoe&room=${roomId}`;
        navigator.clipboard.writeText(inviteUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const updateGame = useCallback((data) => {
        setGameState(data);
        const win = calculateWinner(data.state);
        if (win) {
            setWinner(win.player);
            setWinningLine(win.line);
        } else if (!data.state.includes(null)) {
            setWinner('Draw');
        } else {
            setWinner(null);
            setWinningLine([]);
        }
    }, []);

    useEffect(() => {
        if (mode === 'online') {
            const newSocket = io(SOCKET_URL);
            setSocket(newSocket);

            newSocket.on('game_update', updateGame);
            newSocket.on('error', (msg) => alert(msg));

            // Auto-join if initialRoomId is provided
            if (initialRoomId) {
                setRoomId(initialRoomId);
                newSocket.emit('join_game', { roomId: initialRoomId, username: user?.username || 'Guest' });
            }

            return () => newSocket.disconnect();
        }
    }, [mode, initialRoomId, user?.username, updateGame]);

    const handleJoin = () => {
        if (!roomInput) return;
        setRoomId(roomInput);
        socket.emit('join_game', { roomId: roomInput, username: user?.username || 'Guest' });
    };

    const handleClick = (i) => {
        if (winner) return;

        if (mode === 'local') {
            if (localBoard[i]) return;
            const newBoard = [...localBoard];
            newBoard[i] = localXNext ? 'X' : 'O';
            setLocalBoard(newBoard);
            setLocalXNext(!localXNext);
            const win = calculateWinner(newBoard);
            if (win) {
                setWinner(win.player);
                setWinningLine(win.line);
            } else if (!newBoard.includes(null)) {
                setWinner('Draw');
            }
        } else {
            const myPlayer = gameState.players.find(p => p.id === socket.id);
            if (!myPlayer) return;
            if (gameState.isXNext && myPlayer.symbol !== 'X') return;
            if (!gameState.isXNext && myPlayer.symbol !== 'O') return;
            if (gameState.state[i]) return;

            socket.emit('make_move', { roomId, index: i, symbol: myPlayer.symbol });
        }
    };

    const resetGame = () => {
        if (mode === 'local') {
            setLocalBoard(Array(9).fill(null));
            setLocalXNext(true);
            setWinner(null);
            setWinningLine([]);
        } else {
            socket.emit('reset_game', roomId);
        }
    };

    const mySymbol = mode === 'online' ? gameState.players.find(p => p.id === socket.id)?.symbol : (localXNext ? 'X' : 'O');
    const displayBoard = mode === 'online' ? gameState.state : localBoard;
    const isMyTurn = mode === 'online' ? (
        (gameState.isXNext && mySymbol === 'X') || (!gameState.isXNext && mySymbol === 'O')
    ) : true;

    if (!mode) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-[#0a0a0a] text-white p-10 font-sans">
                <div className="w-16 h-16 bg-blue-500 rounded-3xl flex items-center justify-center mb-8 shadow-2xl shadow-blue-500/20">
                    <Grid2X2 size={32} className="text-white" />
                </div>
                <h1 className="text-4xl font-black italic tracking-tighter mb-2">TIC TAC TOE</h1>
                <p className="text-white/40 text-[10px] uppercase font-bold tracking-[0.3em] mb-12">F15 Multiplayer Core</p>
                
                <div className="grid grid-cols-1 gap-4 w-full max-w-[280px]">
                    <button 
                        onClick={() => setMode('local')}
                        className="group flex items-center justify-between p-6 bg-white/5 border border-white/10 rounded-3xl hover:bg-white/10 hover:border-white/20 transition-all"
                    >
                        <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                                <User size={20} />
                            </div>
                            <div className="text-left">
                                <div className="text-sm font-bold">Local Play</div>
                                <div className="text-[9px] text-white/30 uppercase tracking-widest font-bold">Same Screen</div>
                            </div>
                        </div>
                        <ArrowRight size={18} className="text-white/20 group-hover:text-white transition-all" />
                    </button>

                    <button 
                        onClick={() => setMode('online')}
                        className="group flex items-center justify-between p-6 bg-blue-600 rounded-3xl hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20"
                    >
                        <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-white">
                                <Users size={20} />
                            </div>
                            <div className="text-left">
                                <div className="text-sm font-bold">Multiplayer</div>
                                <div className="text-[9px] text-white/70 uppercase tracking-widest font-bold">Invite Friends</div>
                            </div>
                        </div>
                        <ArrowRight size={18} className="text-white/40 group-hover:text-white transition-all" />
                    </button>
                </div>
            </div>
        );
    }

    if (mode === 'online' && !roomId) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-[#0a0a0a] text-white p-10 font-sans">
                <button onClick={() => setMode(null)} className="absolute top-8 left-8 text-[10px] font-black uppercase tracking-widest text-white/20 hover:text-white transition-all">← Back</button>
                <div className="w-full max-w-[320px] text-center">
                    <h2 className="text-2xl font-black italic mb-2">JOIN ARENA</h2>
                    <p className="text-white/40 text-[9px] uppercase tracking-widest mb-10">Enter a room code to battle</p>
                    
                    <div className="relative mb-6">
                        <LinkIcon className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" size={20} />
                        <input 
                            type="text" 
                            placeholder="ROOM CODE" 
                            className="w-full bg-white/5 border border-white/10 rounded-3xl py-5 pl-14 pr-6 text-sm font-black tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-center uppercase"
                            value={roomInput}
                            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                        />
                    </div>

                    <button 
                        onClick={handleJoin}
                        className="w-full py-5 bg-blue-600 hover:bg-blue-500 rounded-3xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center space-x-3"
                    >
                        <span>Enter Arena</span>
                        <Video size={16} />
                    </button>

                    <div className="mt-8 p-6 bg-white/5 border border-white/5 rounded-3xl text-[9px] text-white/30 font-bold uppercase tracking-widest leading-relaxed">
                        Share this code with your friend to start a remote battle in F15 OS
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center h-full bg-[#0a0a0a] text-white p-10 font-sans relative overflow-hidden">
            <button onClick={() => mode === 'online' ? setRoomId('') : setMode(null)} className="absolute top-8 left-8 text-[10px] font-black uppercase tracking-widest text-white/20 hover:text-white transition-all z-10">← Terminate</button>
            
            {mode === 'online' && (
                <div className="absolute top-8 right-8 flex items-center space-x-2 z-10">
                    <button 
                        onClick={handleInvite}
                        className="flex items-center space-x-2 bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 px-4 py-2 rounded-full transition-all"
                    >
                        {copied ? <Check size={12} className="text-green-400" /> : <Share2 size={12} className="text-blue-400" />}
                        <span className="text-[9px] font-black uppercase tracking-widest text-blue-400">{copied ? 'COPIED!' : 'INVITE'}</span>
                    </button>
                    <div className="flex items-center space-x-3 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/40">ROOM: {roomId}</span>
                    </div>
                </div>
            )}

            <div className="flex justify-between w-full max-w-[320px] mb-10 z-10">
                <div className={`flex flex-col items-center p-4 rounded-3xl transition-all duration-300 ${(mode === 'online' ? gameState.isXNext : localXNext) && !winner ? 'bg-blue-500/10 ring-1 ring-blue-500/30' : 'opacity-30'}`}>
                    <X className="text-blue-500 mb-2" size={32} />
                    <span className="text-[8px] font-black uppercase tracking-widest text-blue-400">
                        {mode === 'online' ? (gameState.players.find(p => p.symbol === 'X')?.username || 'Waiting...') : 'Player 1'}
                    </span>
                </div>
                <div className={`flex flex-col items-center p-4 rounded-3xl transition-all duration-300 ${(mode === 'online' ? !gameState.isXNext : !localXNext) && !winner ? 'bg-pink-500/10 ring-1 ring-pink-500/30' : 'opacity-30'}`}>
                    <Circle className="text-pink-500 mb-2" size={32} />
                    <span className="text-[8px] font-black uppercase tracking-widest text-pink-400">
                        {mode === 'online' ? (gameState.players.find(p => p.symbol === 'O')?.username || 'Waiting...') : 'Player 2'}
                    </span>
                </div>
            </div>

            {mode === 'online' && gameState.players.length < 2 && (
                <div className="mb-6 px-6 py-3 bg-blue-500/20 border border-blue-500/30 rounded-2xl text-[9px] font-black uppercase tracking-widest text-blue-400 animate-pulse">
                    Waiting for opponent to connect...
                </div>
            )}

            <div className="grid grid-cols-3 gap-3 w-full max-w-[320px] relative z-10">
                {displayBoard.map((cell, i) => (
                    <motion.button
                        key={i}
                        whileHover={!cell && isMyTurn ? { scale: 1.05 } : {}}
                        whileTap={!cell && isMyTurn ? { scale: 0.95 } : {}}
                        onClick={() => handleClick(i)}
                        className={`aspect-square rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center text-4xl font-black transition-all group overflow-hidden ${winningLine.includes(i) ? 'bg-white/10 border-blue-500/50 shadow-lg shadow-blue-500/20' : 'hover:bg-white/10'}`}
                    >
                        <AnimatePresence mode='wait'>
                            {cell === 'X' && (
                                <motion.div key="x" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                                    <X size={48} className="text-blue-500 drop-shadow-lg" />
                                </motion.div>
                            )}
                            {cell === 'O' && (
                                <motion.div key="o" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                    <Circle size={48} className="text-pink-500 drop-shadow-lg" />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.button>
                ))}
            </div>

            <AnimatePresence>
                {winner && (
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-12 text-center z-20"
                    >
                        <h2 className="text-3xl font-black mb-6 italic tracking-tighter uppercase">
                            {winner === 'Draw' ? 'NICE TRY, DRAW!' : `${winner === mySymbol ? 'VICTORY SECURED!' : 'DEFEAT ACCEPTED!'}`}
                        </h2>
                        <button 
                            onClick={resetGame}
                            className="flex items-center space-x-3 bg-white text-black px-10 py-4 rounded-full font-black text-xs uppercase tracking-widest hover:bg-blue-500 hover:text-white transition-all shadow-xl shadow-white/10 hover:shadow-blue-500/20 mx-auto"
                        >
                            <RefreshCcw size={16} />
                            <span>Rematch</span>
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {!winner && isMyTurn && gameState.players.length === 2 && (
                <div className="mt-8 text-[8px] font-black text-blue-500/50 uppercase tracking-[0.4em] animate-pulse">
                    YOUR TURN • STRIKE NOW
                </div>
            )}
        </div>
    );
};

// Add missing icon
const Grid2X2 = ({ size, className }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <rect width="7" height="7" x="3" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="3" rx="1" />
        <rect width="7" height="7" x="14" y="14" rx="1" />
        <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
);

export default TicTacToe;
