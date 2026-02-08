
import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameState } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('ninja_fruit_highscore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // Update high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('ninja_fruit_highscore', score.toString());
    }
  }, [score, highScore]);

  const startGame = () => {
    setScore(0);
    setTimeRemaining(60);
    setGameState(GameState.PLAYING);
  };

  const onGameOver = useCallback(() => {
    setGameState(GameState.GAMEOVER);
  }, []);

  return (
    <div className="relative w-full h-screen bg-slate-900 flex items-center justify-center overflow-hidden font-sans select-none">
      {/* Background Decor */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Game Interface */}
      <div className="relative z-10 w-full h-full max-w-4xl max-h-[800px] bg-slate-800/50 rounded-none md:rounded-3xl shadow-2xl border-0 md:border-4 border-slate-700/50 backdrop-blur-sm overflow-hidden flex flex-col">
        
        {/* HUD */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start pointer-events-none z-20">
          <div className="flex flex-col">
            <div className="text-white text-3xl font-black drop-shadow-lg flex items-center gap-2">
              <span className="text-yellow-400">SCORE:</span> {score}
            </div>
            <div className="text-slate-400 text-sm font-bold uppercase tracking-widest">
              BEST: {highScore}
            </div>
          </div>
          <div className={`text-4xl font-mono font-black ${timeRemaining < 10 ? 'text-red-500 animate-pulse' : 'text-white'} drop-shadow-lg`}>
            {Math.max(0, timeRemaining)}s
          </div>
        </div>

        {/* Game Canvas */}
        <GameCanvas 
          gameState={gameState} 
          setScore={setScore} 
          setTimeRemaining={setTimeRemaining}
          onGameOver={onGameOver}
        />

        {/* Start Overlay */}
        {gameState === GameState.START && (
          <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center z-30 p-6 text-center">
            <h1 className="text-6xl md:text-8xl font-black text-white mb-4 drop-shadow-[0_5px_15px_rgba(255,255,255,0.3)] tracking-tighter italic">
              NINJA <span className="text-red-500">FRUIT</span>
            </h1>
            <p className="text-slate-400 text-lg mb-8 max-w-md">
              Slice the fruits, avoid the bombs, and beat the clock!
            </p>
            <button 
              onClick={startGame}
              className="px-12 py-4 bg-red-600 hover:bg-red-500 text-white font-black text-2xl rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(220,38,38,0.5)] uppercase tracking-widest"
            >
              Start Game
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === GameState.GAMEOVER && (
          <div className="absolute inset-0 bg-red-950/80 flex flex-col items-center justify-center z-30 p-6 text-center backdrop-blur-md">
            <h2 className="text-5xl md:text-7xl font-black text-white mb-2">TIME'S UP!</h2>
            <div className="text-slate-200 text-xl mb-8 flex flex-col gap-1">
              <div>Your Score: <span className="text-yellow-400 font-bold text-3xl">{score}</span></div>
              {score >= highScore && <div className="text-green-400 animate-bounce mt-2 text-sm font-bold uppercase">New Record!</div>}
            </div>
            <button 
              onClick={startGame}
              className="px-12 py-4 bg-white hover:bg-slate-100 text-slate-900 font-black text-2xl rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.3)] uppercase tracking-widest"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile Instruction */}
      <div className="absolute bottom-4 text-slate-500 text-[10px] md:hidden">
        Swipe to Slice
      </div>
    </div>
  );
};

export default App;
