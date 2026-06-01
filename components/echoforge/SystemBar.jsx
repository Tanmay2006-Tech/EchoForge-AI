'use client';
import { motion } from 'framer-motion';
import AIStatusTicker from './AIStatusTicker';

function Dot({ color = '#22C55E' }) {
  return (
    <span className="relative inline-flex h-1.5 w-1.5">
      <span className="absolute inset-0 rounded-full opacity-75 animate-ping" style={{ background: color }} />
      <span className="relative rounded-full h-1.5 w-1.5" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
    </span>
  );
}

export default function SystemBar({ simulation, streamPhase, isStreaming, model = 'gpt-4o', engine = 'EchoForge Cortex v1.2' }) {
  const branchesDone = (simulation?.branches || []).filter((b) => !b._loading).length;
  const totalBranches = (simulation?.branches || []).length || 0;
  const simShort = simulation?.id ? simulation.id.slice(0, 8) : '--------';
  return (
    <div className="sticky top-[72px] z-20 glass border-b border-white/5">
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 h-9 flex items-center gap-4 text-[10px] uppercase tracking-widest text-muted-foreground font-mono overflow-x-auto scrollbar-thin">
        <span className="flex items-center gap-1.5"><Dot /> SYSTEM ONLINE</span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1.5"><Dot color="#00D9FF" /> ENGINE <span className="text-foreground/80 normal-case">{engine}</span></span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1.5">MODEL <span className="text-foreground/80 normal-case">{model}</span></span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1.5">SIM_ID <span className="text-[#00D9FF]">{simShort}</span></span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1.5">BRANCHES <span className="text-foreground/80">{branchesDone}/{totalBranches || 5}</span></span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1.5">PHASE <span className="text-[#7C3AED]">{(streamPhase || 'idle').toUpperCase()}</span></span>
        <div className="ml-auto flex items-center gap-3">
          {isStreaming && <AIStatusTicker active compact />}
          <span className="hidden md:flex items-center gap-1.5">LATENCY <span className="text-foreground/80">~14s</span></span>
        </div>
      </div>
    </div>
  );
}
