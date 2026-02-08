import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameState, Fruit, SlicedFruitPart, Particle, SlashPoint, Vector } from '../types';
import { GRAVITY, SPAWN_RATE, BOMB_CHANCE, TIME_BONUS_CHANCE, FRUIT_TYPES, BOMB_EMOJI, TIME_EMOJI, SLASH_LIFETIME } from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setTimeRemaining: React.Dispatch<React.SetStateAction<number>>;
  onGameOver: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setScore, setTimeRemaining, onGameOver }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Fix: Provide undefined as initial value to useRef to satisfy "Expected 1 arguments" requirement in certain TS/React environments.
  const requestRef = useRef<number | undefined>(undefined);
  
  // Game Objects
  const fruitsRef = useRef<Fruit[]>([]);
  const slicedPartsRef = useRef<SlicedFruitPart[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const slashRef = useRef<SlashPoint[]>([]);
  const isSlicing = useRef(false);

  const [combo, setCombo] = useState(0);
  const [lastSliceTime, setLastSliceTime] = useState(0);

  // Initialize Canvas
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        const parent = canvasRef.current.parentElement;
        if (parent) {
          canvasRef.current.width = parent.clientWidth;
          canvasRef.current.height = parent.clientHeight;
        }
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Timer logic
  useEffect(() => {
    // Fix: Use ReturnType<typeof setInterval> instead of NodeJS.Timeout to resolve 'Cannot find namespace NodeJS' error in browser environments.
    let interval: ReturnType<typeof setInterval> | undefined;
    if (gameState === GameState.PLAYING) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            onGameOver();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState, setTimeRemaining, onGameOver]);

  const createFruit = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const id = Math.random().toString(36).substr(2, 9);
    const x = Math.random() * (canvas.width - 100) + 50;
    const y = canvas.height + 50;
    
    // Calculate velocity to peak at roughly 60-80% of screen height
    const targetHeight = Math.random() * (canvas.height * 0.5) + (canvas.height * 0.1);
    const distanceToPeak = y - targetHeight;
    // v^2 = u^2 + 2as -> u = sqrt(2*gravity*distance)
    const vy = -Math.sqrt(2 * GRAVITY * distanceToPeak);
    
    // Slight horizontal curve toward center
    const vx = (canvas.width / 2 - x) * 0.015 + (Math.random() - 0.5) * 2;
    
    const random = Math.random();
    let type: 'fruit' | 'bomb' | 'time' = 'fruit';
    let typeData = FRUIT_TYPES[Math.floor(Math.random() * FRUIT_TYPES.length)];

    if (random < BOMB_CHANCE) {
      type = 'bomb';
    } else if (random < BOMB_CHANCE + TIME_BONUS_CHANCE) {
      type = 'time';
    }

    const newFruit: Fruit = {
      id,
      x,
      y,
      vx,
      vy,
      radius: type === 'bomb' ? 30 : type === 'time' ? 25 : typeData.radius,
      color: type === 'bomb' ? '#000000' : type === 'time' ? '#3b82f6' : typeData.color,
      emoji: type === 'bomb' ? BOMB_EMOJI : type === 'time' ? TIME_EMOJI : typeData.emoji,
      isSliced: false,
      type,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.1,
    };

    fruitsRef.current.push(newFruit);
  }, []);

  const createParticles = (x: number, y: number, color: string, count: number = 10) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        size: Math.random() * 4 + 2,
        color,
        life: 1.0
      });
    }
  };

  const sliceFruit = (fruit: Fruit, slashIdx: number) => {
    if (fruit.isSliced) return;
    fruit.isSliced = true;

    if (fruit.type === 'bomb') {
      setScore(prev => Math.max(0, prev - 10));
      createParticles(fruit.x, fruit.y, '#ffffff', 30);
      createParticles(fruit.x, fruit.y, '#000000', 30);
      // Brief visual shake could be added here
    } else if (fruit.type === 'time') {
      setTimeRemaining(prev => prev + 5);
      createParticles(fruit.x, fruit.y, '#3b82f6', 20);
    } else {
      setScore(prev => prev + 1);
      createParticles(fruit.x, fruit.y, fruit.color, 15);
      
      // Create sliced parts
      const sideVx = 2 + Math.random() * 2;
      slicedPartsRef.current.push({
        x: fruit.x,
        y: fruit.y,
        vx: fruit.vx - sideVx,
        vy: fruit.vy,
        rotation: fruit.rotation,
        rotationSpeed: fruit.rotationSpeed - 0.05,
        emoji: fruit.emoji,
        opacity: 1,
        color: fruit.color,
        side: 'left'
      });
      slicedPartsRef.current.push({
        x: fruit.x,
        y: fruit.y,
        vx: fruit.vx + sideVx,
        vy: fruit.vy,
        rotation: fruit.rotation,
        rotationSpeed: fruit.rotationSpeed + 0.05,
        emoji: fruit.emoji,
        opacity: 1,
        color: fruit.color,
        side: 'right'
      });
    }
  };

  const update = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || gameState !== GameState.PLAYING) return;

    // 1. Spawn Fruits
    if (Math.random() < SPAWN_RATE) {
      createFruit();
    }

    // 2. Update Fruits
    fruitsRef.current = fruitsRef.current.filter(fruit => {
      fruit.x += fruit.vx;
      fruit.y += fruit.vy;
      fruit.vy += GRAVITY;
      fruit.rotation += fruit.rotationSpeed;

      // Check for slices
      if (!fruit.isSliced && slashRef.current.length >= 2) {
        for (let i = 0; i < slashRef.current.length - 1; i++) {
          const p1 = slashRef.current[i];
          const p2 = slashRef.current[i + 1];
          
          // Distance from fruit center to slash segment
          const d2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
          if (d2 === 0) continue;
          let t = ((fruit.x - p1.x) * (p2.x - p1.x) + (fruit.y - p1.y) * (p2.y - p1.y)) / d2;
          t = Math.max(0, Math.min(1, t));
          const projX = p1.x + t * (p2.x - p1.x);
          const projY = p1.y + t * (p2.y - p1.y);
          const dist = Math.sqrt((fruit.x - projX) ** 2 + (fruit.y - projY) ** 2);

          if (dist < fruit.radius) {
            sliceFruit(fruit, i);
            break;
          }
        }
      }

      // Keep if within bounds
      return fruit.y < canvas.height + 100;
    });

    // 3. Update Sliced Parts
    slicedPartsRef.current = slicedPartsRef.current.filter(part => {
      part.x += part.vx;
      part.y += part.vy;
      part.vy += GRAVITY;
      part.rotation += part.rotationSpeed;
      part.opacity -= 0.01;
      return part.y < canvas.height + 100 && part.opacity > 0;
    });

    // 4. Update Particles
    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += GRAVITY * 0.5;
      p.life -= 0.02;
      return p.life > 0;
    });

    // 5. Update Slash Trail
    const now = Date.now();
    slashRef.current = slashRef.current.filter(p => now - p.time < SLASH_LIFETIME);

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [gameState, createFruit]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Particles
    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Draw Sliced Parts
    slicedPartsRef.current.forEach(part => {
      ctx.save();
      ctx.translate(part.x, part.y);
      ctx.rotate(part.rotation);
      ctx.globalAlpha = part.opacity;
      ctx.font = `60px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Clipping for half-fruit effect
      ctx.beginPath();
      if (part.side === 'left') {
        ctx.rect(-60, -60, 60, 120);
      } else {
        ctx.rect(0, -60, 60, 120);
      }
      ctx.clip();
      
      ctx.fillText(part.emoji, 0, 0);
      ctx.restore();
    });
    ctx.globalAlpha = 1.0;

    // Draw Fruits
    fruitsRef.current.forEach(fruit => {
      if (fruit.isSliced) return;
      ctx.save();
      ctx.translate(fruit.x, fruit.y);
      ctx.rotate(fruit.rotation);
      ctx.font = `${fruit.radius * 1.8}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Shadow for depth
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      
      ctx.fillText(fruit.emoji, 0, 0);
      ctx.restore();
    });

    // Draw Slash Trail
    if (slashRef.current.length > 1) {
      ctx.beginPath();
      ctx.moveTo(slashRef.current[0].x, slashRef.current[0].y);
      for (let i = 1; i < slashRef.current.length; i++) {
        const p = slashRef.current[i];
        const age = (Date.now() - p.time) / SLASH_LIFETIME;
        ctx.lineWidth = 12 * (1 - age);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - age)})`;
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      }
      
      // Inner glowing line
      ctx.beginPath();
      ctx.moveTo(slashRef.current[0].x, slashRef.current[0].y);
      for (let i = 1; i < slashRef.current.length; i++) {
        const p = slashRef.current[i];
        const age = (Date.now() - p.time) / SLASH_LIFETIME;
        ctx.lineWidth = 4 * (1 - age);
        ctx.strokeStyle = `rgba(255, 255, 150, ${1 * (1 - age)})`;
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      }
    }
  };

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      requestRef.current = requestAnimationFrame(update);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, update]);

  // Input Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    isSlicing.current = true;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      slashRef.current = [{
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        time: Date.now()
      }];
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isSlicing.current) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Avoid pushing too many points if position hasn't changed much
      const last = slashRef.current[slashRef.current.length - 1];
      if (!last || Math.abs(last.x - x) > 2 || Math.abs(last.y - y) > 2) {
        slashRef.current.push({ x, y, time: Date.now() });
      }
    }
  };

  const handlePointerUp = () => {
    isSlicing.current = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="w-full h-full cursor-none block"
    />
  );
};

export default GameCanvas;