
import React, { useRef, useEffect } from 'react';
import { Grid } from '../types';
import { CELL_SIZE } from '../constants';

interface GridCanvasProps {
  grid: Grid;
  onToggleCell: (r: number, c: number) => void;
}

const GridCanvas: React.FC<GridCanvasProps> = ({ grid, onToggleCell }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = grid.length;
  // Store historical state for "ghosting" effect
  const historyRef = useRef<number[][]>([]);

  useEffect(() => {
    if (historyRef.current.length === 0) {
      historyRef.current = Array.from({ length: size }, () => Array(size).fill(0));
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // Update history: fade out old trails
        if (grid[r][c]) {
          historyRef.current[r][c] = 1.0;
        } else {
          historyRef.current[r][c] = Math.max(0, historyRef.current[r][c] - 0.1);
        }

        const x = c * CELL_SIZE;
        const y = r * CELL_SIZE;

        // Draw ghost trail (past memory)
        if (historyRef.current[r][c] > 0 && !grid[r][c]) {
          ctx.beginPath();
          ctx.roundRect(x, y, CELL_SIZE - 2, CELL_SIZE - 2, 2);
          ctx.fillStyle = `rgba(74, 144, 226, ${historyRef.current[r][c] * 0.2})`;
          ctx.fill();
        }

        // Draw active cell
        if (grid[r][c]) {
          ctx.beginPath();
          ctx.roundRect(x, y, CELL_SIZE - 2, CELL_SIZE - 2, 2);
          // Elegant gradient-like color
          ctx.fillStyle = '#3B82F6'; 
          ctx.fill();
        } else if (historyRef.current[r][c] === 0) {
          // Empty grid lines/points for orientation
          ctx.beginPath();
          ctx.arc(x + CELL_SIZE/2, y + CELL_SIZE/2, 0.5, 0, Math.PI * 2);
          ctx.fillStyle = '#E2E8F0';
          ctx.fill();
        }
      }
    }
  }, [grid, size]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor(x / CELL_SIZE);
    const r = Math.floor(y / CELL_SIZE);
    
    if (r >= 0 && r < size && c >= 0 && c < size) {
      onToggleCell(r, c);
    }
  };

  return (
    <div className="relative rounded-2xl overflow-hidden cursor-crosshair border border-slate-100 bg-white">
      <canvas
        ref={canvasRef}
        width={size * CELL_SIZE}
        height={size * CELL_SIZE}
        onClick={handleClick}
        className="block"
      />
    </div>
  );
};

export default GridCanvas;
