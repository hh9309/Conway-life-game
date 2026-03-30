
export type Grid = boolean[][];

export interface Point {
  x: number;
  y: number;
}

export interface Pattern {
  name: string;
  description: string;
  data: number[][]; // Relative coordinates from top-left
}

export interface AIAnalysisResult {
  summary: string;
  patternsIdentified: string[];
  philosophicalInsight: string;
}
