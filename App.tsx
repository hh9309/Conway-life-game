
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Grid, Pattern, AIAnalysisResult } from './types';
import { GRID_SIZE, PATTERNS } from './constants';
import { createEmptyGrid, getNextGeneration, serializeGrid } from './services/gameLogic';
import { explainGridState } from './services/geminiService';
import GridCanvas from './components/GridCanvas';

const App: React.FC = () => {
  const [grid, setGrid] = useState<Grid>(createEmptyGrid(GRID_SIZE));
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(120);
  const [generation, setGeneration] = useState(0);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  
  const [modelType, setModelType] = useState<'gemini' | 'deepseek'>('gemini');
  const [geminiKey, setGeminiKey] = useState<string>(localStorage.getItem('gemini_api_key') || '');
  const [deepseekKey, setDeepseekKey] = useState<string>(localStorage.getItem('deepseek_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);
  
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggleCell = useCallback((r: number, c: number) => {
    setGrid(prev => {
      const newGrid = prev.map(row => [...row]);
      newGrid[r][c] = !newGrid[r][c];
      return newGrid;
    });
  }, []);

  const stats = useMemo(() => {
    const aliveCount = grid.flat().filter(Boolean).length;
    const density = (aliveCount / (GRID_SIZE * GRID_SIZE)) * 100;
    const complexity = Math.sin(generation * 0.1) * 10 + (density * 2); 
    return { density, complexity };
  }, [grid, generation]);

  const runSimulation = useCallback(() => {
    if (!isPlaying) return;
    setGrid(prev => getNextGeneration(prev));
    setGeneration(prev => prev + 1);
  }, [isPlaying]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = window.setInterval(runSimulation, 220 - speed);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isPlaying, speed, runSimulation]);

  useEffect(() => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.play().catch(err => {
          console.warn("Autoplay was prevented.", err);
          setIsMusicPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isMusicPlaying]);

  const toggleMusic = () => setIsMusicPlaying(!isMusicPlaying);

  const handleAIAnalysis = async () => {
    const currentKey = modelType === 'gemini' ? geminiKey : deepseekKey;
    if (!currentKey) {
      alert(`请先在设置中配置 ${modelType === 'gemini' ? 'Gemini' : 'DeepSeek'} API Key`);
      setShowSettings(true);
      return;
    }

    setIsAnalysing(true);
    setAiResult(null);
    try {
      const stateString = serializeGrid(grid);
      const result = await explainGridState(stateString, modelType, currentKey);
      setAiResult(result);
    } catch (err: any) {
      console.error(err);
      alert("分析失败，请检查 API Key 是否正确或网络连接。");
    } finally {
      setIsAnalysing(false);
    }
  };

  const generateRandomChaos = () => {
    const newGrid = createEmptyGrid(GRID_SIZE);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        newGrid[r][c] = Math.random() > 0.85;
      }
    }
    setGrid(newGrid);
    setGeneration(0);
    setIsPlaying(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-slate-600 flex flex-col p-4 lg:p-10 font-sans max-w-[1700px] mx-auto transition-all duration-700">
      <audio ref={audioRef} src="https://assets.mixkit.co/music/preview/mixkit-serene-view-443.mp3" loop />
      
      {/* 顶部：演化博弈协议 - 浅蓝界面风格 */}
      <header className="mb-10 grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
        <div className="lg:col-span-1 bg-white p-8 rounded-[2.5rem] shadow-sm border border-sky-100 flex flex-col justify-center">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-black tracking-tighter text-sky-900 leading-none">
                生命游戏 <span className="text-sky-400 italic">AI</span>
              </h1>
              <p className="text-[10px] text-sky-300 mt-2 uppercase tracking-[0.4em] font-black">Emergence Lab</p>
            </div>
            <button onClick={toggleMusic} className={`p-4 rounded-2xl transition-all shadow-sm border ${isMusicPlaying ? 'bg-sky-400 text-white border-sky-300' : 'bg-white text-sky-200 border-sky-50'}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="19" r="3"/><circle cx="18" cy="17" r="3"/></svg>
            </button>
          </div>
        </div>
        
        <div className="lg:col-span-3 bg-sky-100 text-sky-900 p-8 rounded-[2.5rem] shadow-lg shadow-sky-50 relative overflow-hidden flex flex-col justify-center border border-white">
          <div className="absolute -right-10 -top-10 p-4 opacity-5 rotate-45 scale-150">
            <svg width="200" height="200" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>
          </div>
          <h2 className="text-[11px] font-black uppercase tracking-[0.3em] mb-4 text-sky-600 border-l-2 border-sky-300 pl-4">演化博弈协议 / Instruction</h2>
          <p className="text-sm md:text-[15.5px] font-medium leading-[1.8] text-justify w-full">
            康威生命游戏是一场揭示宇宙自组织奥秘的零玩家博弈。在这片由逻辑编织的无限网格中，格点遵循简捷生存协议：孤独或拥挤导致凋零，而2至3个邻居则是生命延续的关键；空白处若有3个邻居，奇迹便会降临。这种微观迭代涌现出如滑翔机般的动态秩序，它是图灵完备的计算模型，更是跨越生物、物理与哲学的思想实验，展示了秩序如何从混沌中自发降临。它深刻隐喻了生命意志在计算世界中的永恒回响。
          </p>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-10 w-full flex-1 items-start">
        {/* 左侧控制面板 */}
        <aside className="w-full lg:w-96 flex flex-col gap-8 shrink-0 lg:sticky lg:top-8">
          
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-sky-50 space-y-8">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <span className="text-[10px] text-sky-300 font-black uppercase tracking-widest block">EPOCH / 演化代数</span>
                <span className="text-6xl font-mono font-black text-sky-900 tracking-tighter leading-none">{generation}</span>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setIsPlaying(!isPlaying)} className={`w-16 h-16 rounded-3xl flex items-center justify-center transition-all shadow-md ${isPlaying ? 'bg-amber-50 text-amber-500' : 'bg-sky-400 text-white hover:bg-sky-500 active:scale-95 shadow-sky-100 shadow-xl'}`}>
                  {isPlaying ? <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> : <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}
                </button>
                <button onClick={() => {setGrid(createEmptyGrid(GRID_SIZE)); setGeneration(0); setIsPlaying(false); setAiResult(null);}} className="w-16 h-16 rounded-3xl bg-slate-50 text-slate-300 hover:text-sky-500 flex items-center justify-center border border-slate-100 transition-all hover:bg-sky-50 hover:rotate-180 duration-500">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 bg-sky-50/40 rounded-3xl border border-sky-100 flex flex-col items-center">
                <span className="text-[10px] text-sky-400 font-bold uppercase mb-1">密度观测</span>
                <span className="text-xl font-mono font-black text-sky-600">{stats.density.toFixed(2)}%</span>
              </div>
              <div className="p-5 bg-blue-50/40 rounded-3xl border border-blue-100 flex flex-col items-center">
                <span className="text-[10px] text-blue-400 font-bold uppercase mb-1">动力强度</span>
                <span className="text-xl font-mono font-black text-blue-600">{Math.abs(stats.complexity).toFixed(1)}</span>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-[10px] text-sky-300 uppercase font-black tracking-widest">速率控制 / SPEED</label>
                <span className="text-[11px] font-mono font-bold text-sky-500 bg-sky-50 px-3 py-1 rounded-full">{speed} FPS</span>
              </div>
              <input type="range" min="1" max="199" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full h-2.5 bg-sky-100 rounded-lg appearance-none cursor-pointer accent-sky-400" />
            </div>
          </section>

          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-sky-50 flex flex-col">
            <h3 className="text-[11px] font-black text-sky-300 uppercase tracking-widest mb-5 flex items-center gap-3">
              <div className="w-2 h-2 bg-sky-400 rounded-full animate-pulse"></div> 模式资产库 / Patterns
            </h3>
            <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
              {PATTERNS.map((p, idx) => (
                <button key={`${p.name}-${idx}`} onClick={() => {
                  const newGrid = createEmptyGrid(GRID_SIZE);
                  const start = Math.floor(GRID_SIZE/3);
                  p.data.forEach(([c, r]) => {
                    const targetR = (start + r) % GRID_SIZE;
                    const targetC = (start + c) % GRID_SIZE;
                    newGrid[targetR][targetC] = true;
                  });
                  setGrid(newGrid); setGeneration(0); setIsPlaying(false);
                }} className="text-left p-4 rounded-2xl border border-transparent bg-slate-50/50 hover:bg-sky-50 hover:border-sky-100 transition-all group flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600 group-hover:text-sky-600">{p.name}</span>
                  <span className="text-[10px] text-slate-300 group-hover:text-sky-400 font-black">DEPLOY</span>
                </button>
              ))}
            </div>
          </section>

          <button 
            onClick={generateRandomChaos} 
            className="w-full p-6 rounded-[2.5rem] bg-gradient-to-r from-sky-400 to-blue-500 text-white font-black text-xs uppercase tracking-[0.3em] shadow-lg shadow-sky-100 hover:shadow-sky-200 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <span className="text-xl">🎲</span> 注入随机熵 / Inject Entropy
          </button>

          {/* 实验室哲学模块 - 约 120 字精炼 */}
          <section className="bg-sky-50/50 p-8 rounded-[2.5rem] border border-sky-100 shadow-inner">
            <h3 className="text-[11px] font-black text-sky-500 uppercase tracking-widest mb-4">实验室哲学 / Ethos</h3>
            <p className="text-[13px] leading-relaxed text-justify font-medium text-sky-700 italic">
              康威生命游戏是宇宙自组织的深刻隐喻。极简规则交织出宏观涌现，映射着生命与智能的底层逻辑。实验室以AI视角捕捉逻辑之美，在零一边界探索意义。它昭示宏大文明根植于简捷法则，演化的本质即在动荡边缘寻找平衡，于混沌中开垦秩序。
            </p>
          </section>
        </aside>

        <main className="flex-1 flex flex-col gap-10 min-w-0">
          <div className="bg-white p-6 lg:p-10 rounded-[3rem] shadow-xl shadow-sky-100/50 border border-sky-50 flex flex-col items-center">
            <div className="w-full flex justify-center py-6 bg-slate-50/30 rounded-[2.5rem] border border-sky-50/50 overflow-auto custom-scrollbar shadow-inner">
              <GridCanvas grid={grid} onToggleCell={toggleCell} />
            </div>
            <div className="py-6 w-full flex flex-wrap justify-center gap-10 text-[11px] font-black text-sky-200 uppercase tracking-[0.3em]">
              <span className="flex items-center gap-3"><div className="w-3 h-3 bg-sky-400 rounded-full shadow-sm"></div> 活跃细胞</span>
              <span className="flex items-center gap-3"><div className="w-3 h-3 bg-sky-100 rounded-full shadow-sm"></div> 演化残影</span>
              <span className="flex items-center gap-3 font-mono">RESOLVE: {GRID_SIZE}²</span>
            </div>
          </div>

          {/* AI 分析视窗 */}
          <section className="bg-white rounded-[3rem] border border-sky-50 shadow-xl shadow-sky-100/30 overflow-hidden mb-16">
            <div className="bg-sky-50/30 px-10 py-8 flex flex-wrap justify-between items-center gap-6 border-b border-sky-50">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-white rounded-3xl flex items-center justify-center shadow-md border border-sky-50 text-3xl">🧠</div>
                <div>
                  <h3 className="text-lg font-black text-sky-900 tracking-tight">AI 深度洞察引擎</h3>
                  <p className="text-[10px] text-sky-300 uppercase font-black tracking-widest">Global Complexity Analysis</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <button onClick={handleAIAnalysis} disabled={isAnalysing} className={`px-10 py-4 rounded-2xl text-xs font-black shadow-lg transition-all active:scale-95 ${isAnalysing ? 'bg-slate-100 text-slate-300' : 'bg-sky-500 text-white hover:bg-sky-600 shadow-sky-100'}`}>
                  {isAnalysing ? "分析中..." : "启动演化深度视窗"}
                </button>
                <div className="relative">
                  <button onClick={() => setShowSettings(!showSettings)} className={`p-4 rounded-2xl transition-all shadow-sm border ${showSettings ? 'bg-sky-100 text-sky-600 border-sky-200' : 'bg-white text-sky-300 border-sky-50 hover:bg-sky-50'}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                  </button>
                  {showSettings && (
                    <div className="absolute right-0 mt-4 w-80 bg-white border border-sky-100 rounded-[2rem] shadow-2xl z-50 p-6 animate-in zoom-in-95">
                      <h4 className="text-[10px] font-black text-sky-400 uppercase mb-4 tracking-widest">仿真引擎配置 / AI Settings</h4>
                      <div className="space-y-4">
                        {/* Gemini API Key */}
                        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Gemini API Key</label>
                          <input 
                            type="password" 
                            placeholder="输入 Gemini Key..."
                            value={geminiKey}
                            onChange={(e) => setGeminiKey(e.target.value)}
                            className="w-full bg-transparent border-none text-[11px] text-sky-900 p-0 focus:ring-0 placeholder:text-slate-300" 
                          />
                        </div>

                        {/* DeepSeek API Key */}
                        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">DeepSeek API Key</label>
                          <input 
                            type="password" 
                            placeholder="输入 DeepSeek Key..."
                            value={deepseekKey}
                            onChange={(e) => setDeepseekKey(e.target.value)}
                            className="w-full bg-transparent border-none text-[11px] text-sky-900 p-0 focus:ring-0 placeholder:text-slate-300" 
                          />
                        </div>

                        <div className="h-[1px] bg-sky-50 my-1"></div>

                        {/* 模型选择内容 */}
                        <div className="space-y-2">
                          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block ml-1">当前激活模型</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button 
                              onClick={() => setModelType('gemini')} 
                              className={`px-3 py-3 rounded-2xl text-[10px] text-center transition-all border ${modelType === 'gemini' ? 'bg-sky-50 border-sky-200 text-sky-700 font-bold' : 'bg-slate-50 border-transparent text-slate-400'}`}
                            >
                              Gemini 3 Flash
                            </button>
                            <button 
                              onClick={() => setModelType('deepseek')} 
                              className={`px-3 py-3 rounded-2xl text-[10px] text-center transition-all border ${modelType === 'deepseek' ? 'bg-sky-50 border-sky-200 text-sky-700 font-bold' : 'bg-slate-50 border-transparent text-slate-400'}`}
                            >
                              DeepSeek R1
                            </button>
                          </div>
                        </div>

                        <button 
                          onClick={() => {
                            localStorage.setItem('gemini_api_key', geminiKey);
                            localStorage.setItem('deepseek_api_key', deepseekKey);
                            setShowSettings(false);
                          }} 
                          className="w-full bg-sky-600 text-white text-[11px] font-black py-4 mt-2 rounded-2xl shadow-lg shadow-sky-100 hover:bg-sky-700 transition-colors"
                        >
                          保存并确认 / Save & Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-10 min-h-[350px]">
              {isAnalysing ? (
                <div className="flex flex-col items-center justify-center h-72 space-y-6">
                  <div className="w-14 h-14 border-[5px] border-slate-50 border-t-sky-400 rounded-full animate-spin shadow-sky-50 shadow-lg"></div>
                  <p className="text-sky-300 text-[11px] font-black uppercase tracking-[0.3em] animate-pulse">正在解码宏观系统的拓扑秩序...</p>
                </div>
              ) : aiResult ? (
                <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-5">
                      <h4 className="text-[11px] font-black text-sky-500 uppercase tracking-[0.3em] border-l-4 border-sky-200 pl-5">演化态势简报</h4>
                      <p className="text-sky-900 leading-relaxed text-2xl font-bold tracking-tight">{aiResult.summary}</p>
                    </div>
                    <div className="space-y-5">
                      <h4 className="text-[11px] font-black text-sky-200 uppercase tracking-[0.3em] border-l-4 border-sky-50 pl-5">自组织标识</h4>
                      <div className="flex flex-wrap gap-3">
                        {aiResult.patternsIdentified.map((tag, i) => (
                          <span key={i} className="px-5 py-2 bg-sky-50 text-sky-600 text-[10px] rounded-xl border border-sky-100 font-bold italic shadow-sm hover:bg-white transition-colors">#{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="p-10 bg-white rounded-[3rem] border border-sky-50 shadow-inner relative group">
                     <div className="absolute top-4 left-6 text-7xl text-sky-50 pointer-events-none italic group-hover:text-sky-100 transition-colors">“</div>
                     <p className="text-sky-700 text-xl italic leading-relaxed text-center font-serif relative z-10 px-10 group-hover:text-sky-900 transition-colors">
                       {aiResult.philosophicalInsight}
                     </p>
                     <div className="absolute bottom-4 right-6 text-7xl text-sky-50 pointer-events-none italic group-hover:text-sky-100 transition-colors">”</div>
                  </div>
                </div>
              ) : (
                <div className="h-72 flex flex-col items-center justify-center border-4 border-dashed border-sky-50 rounded-[3rem] group hover:border-sky-200 transition-colors duration-500">
                  <div className="text-6xl mb-6 opacity-10 group-hover:scale-110 transition-transform duration-700 group-hover:opacity-30 grayscale group-hover:grayscale-0">🔬</div>
                  <p className="text-sky-200 text-[11px] font-black tracking-[0.4em] uppercase group-hover:text-sky-400">启动深度视窗，揭开系统的底层秩序</p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default App;
