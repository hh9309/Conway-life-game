
import { Grid } from '../types';

export const createEmptyGrid = (size: number): Grid => {
  return Array.from({ length: size }, () => Array(size).fill(false));
};

export const getNextGeneration = (grid: Grid): Grid => {
  const size = grid.length;
  const newGrid = createEmptyGrid(size);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const neighbors = countNeighbors(grid, r, c);
      const isAlive = grid[r][c];

      if (isAlive && (neighbors === 2 || neighbors === 3)) {
        newGrid[r][c] = true;
      } else if (!isAlive && neighbors === 3) {
        newGrid[r][c] = true;
      } else {
        newGrid[r][c] = false;
      }
    }
  }
  return newGrid;
};

const countNeighbors = (grid: Grid, r: number, c: number): number => {
  const size = grid.length;
  let count = 0;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      if (i === 0 && j === 0) continue;
      const row = (r + i + size) % size;
      const col = (c + j + size) % size;
      if (grid[row][col]) count++;
    }
  }
  return count;
};

export const serializeGrid = (grid: Grid): string => {
  // Simple serialization to describe the state to AI
  const aliveCount = grid.flat().filter(Boolean).length;
  if (aliveCount === 0) return "当前网格是空的。";
  
  // Create a tiny text representation for context
  let representation = "";
  const sampleSize = Math.min(grid.length, 20);
  for (let i = 0; i < sampleSize; i++) {
    for (let j = 0; j < sampleSize; j++) {
      representation += grid[i][j] ? "■" : "□";
    }
    representation += "\n";
  }
  
  return `活跃细胞总数: ${aliveCount}。 局部快照(20x20):\n${representation}`;
};
