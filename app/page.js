'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import {
  Sparkles, Zap, TrendingUp, ShieldAlert, GitBranch, Rocket, Brain, Users, ArrowRight,
  History, Trash2, Download, MessageSquare, Loader2, Plus, ChevronRight, Cpu, Briefcase, Wand2,
  Activity, Target, AlertTriangle, Flame, Layers, Gauge, Crown, Swords, Award, Eye, Radio, Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { toast } from 'sonner';
import { useEchoStore } from '@/lib/store';
import AIStatusTicker from '@/components/echoforge/AIStatusTicker';
import WorkspaceMenu from '@/components/echoforge/WorkspaceMenu';
import AuthModal from '@/components/echoforge/AuthModal';
import SystemBar from '@/components/echoforge/SystemBar';

// ============== Constants ==============
const VERDICT_STYLES = {
  go:      { bg: 'bg-[#22C55E]/15', text: 'text-[#22C55E]', border: 'border-[#22C55E]/40', dot: 'bg-[#22C55E]', glow: 'shadow-[#22C55E]/30' },
  caution: { bg: 'bg-amber-500/15',  text: 'text-amber-300',   border: 'border-amber-500/40',  dot: 'bg-amber-400',   glow: 'shadow-amber-500/30' },
  avoid:   { bg: 'bg-[#FF5A7A]/15',  text: 'text-[#FF5A7A]',   border: 'border-[#FF5A7A]/40',  dot: 'bg-[#FF5A7A]',   glow: 'shadow-[#FF5A7A]/30' },
  pivot:   { bg: 'bg-[#00D9FF]/15',  text: 'text-[#00D9FF]',   border: 'border-[#00D9FF]/40',  dot: 'bg-[#00D9FF]',   glow: 'shadow-[#00D9FF]/30' },
};
const LABEL_GRADIENTS = {
  'Optimistic':  ['#00D9FF', '#22C55E'],
  'Realistic':   ['#7C3AED', '#a78bfa'],
  'Pessimistic': ['#FF5A7A', '#f97316'],
  'Black Swan':  ['#f59e0b', '#FF5A7A'],
  'Pivot':       ['#00D9FF', '#7C3AED'],
};
function gradientFor(label = '') {
  for (const k of Object.keys(LABEL_GRADIENTS)) {
    if (label.toLowerCase().includes(k.toLowerCase())) return LABEL_GRADIENTS[k];
  }
  return LABEL_GRADIENTS['Realistic'];
}
function gradientCss(label) {
  const [a, b] = gradientFor(label);
  return `linear-gradient(135deg, ${a}, ${b})`;
}
function gradientTwClass(label) {
  const map = { Optimistic: 'from-emerald-400 to-teal-400', Realistic: 'from-violet-400 to-fuchsia-400', Pessimistic: 'from-rose-400 to-orange-400', 'Black Swan': 'from-amber-400 to-red-400', Pivot: 'from-sky-400 to-cyan-400' };
  for (const k of Object.keys(map)) if ((label || '').toLowerCase().includes(k.toLowerCase())) return map[k];
  return map.Realistic;
}
const PERSONAS = {
  CTO:       { icon: Cpu,       color: 'text-violet-300',  bg: 'bg-violet-500/15',  label: 'CTO' },
  Investor:  { icon: Briefcase, color: 'text-emerald-300', bg: 'bg-emerald-500/15', label: 'Investor' },
  PM:        { icon: Target,    color: 'text-sky-300',     bg: 'bg-sky-500/15',     label: 'Product Manager' },
  Engineer:  { icon: Wand2,     color: 'text-fuchsia-300', bg: 'bg-fuchsia-500/15', label: 'Senior Engineer' },
  UX:        { icon: Users,     color: 'text-amber-300',   bg: 'bg-amber-500/15',   label: 'UX Researcher' },
  Consensus: { icon: Sparkles,  color: 'text-white',       bg: 'bg-gradient-to-r from-violet-500/20 to-pink-500/20', label: 'Consensus' },
};

const EXAMPLES_SINGLE = [
  { icon: Rocket, title: 'B2B SaaS pivot', text: 'We are an early-stage B2B SaaS doing AI-powered contract review at $2k ACV. Should we pivot upmarket to enterprise legal teams at $50k ACV or go horizontal into HR contracts?' },
  { icon: Cpu, title: 'Engineering tradeoff', text: 'Our 3-year-old Django monolith is hitting scaling limits at 5k RPS. Should we migrate to a microservices architecture in Go, or invest in vertical optimization + better caching of the monolith?' },
  { icon: TrendingUp, title: 'Scaling decision', text: 'Series A startup with $4M ARR growing 18% MoM. Hire a VP of Sales now, or wait 6 months to nail PLG motion first?' },
  { icon: Brain, title: 'AI moat strategy', text: 'Should we fine-tune our own 70B model on proprietary data, or build a thin wrapper on GPT-5 / Claude and compete on workflow + distribution?' },
];
const EXAMPLES_COMPARE = [
  { a: 'Build a vertical AI agent for healthcare scheduling targeting clinics ($10k ACV).', b: 'Build a horizontal AI workflow automation platform like Zapier for AI ($50/seat).' },
  { a: 'Acquire a smaller competitor with overlapping product for $3M cash + earn-out.', b: 'Build the same capability in-house with 3 engineers over 8 months.' },
  { a: 'Rewrite our Ruby monolith in Go for a 5x perf gain over 12 months.', b: 'Stay on Ruby and invest in caching + read replicas + better profiling for 1 quarter.' },
];

// Old ParallaxBackground is now provided globally via AmbientBackground in layout.js
function ParallaxBackground() { return null; }

// ============== Top bar ==============
function TopBar({ onOpenHistory, onNew, mode, setMode, isAuthed, user, stats, onSignIn, onSignOut, clerkEnabled, isStreaming }) {
  return (
    <header className="sticky top-0 z-30 glass-strong border-b border-white/5">
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 h-[72px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button onClick={onOpenHistory} variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" disabled={!isAuthed} title={isAuthed ? 'History' : 'Sign in to access history'}>
            <History className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2.5">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-[#050816] flex items-center justify-center shadow-lg shadow-[#00D9FF]/40 ring-1 ring-white/10">
              <img src="/favicon.png" alt="EchoForge AI logo" className="w-full h-full object-cover" />
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#00D9FF]/40 to-[#7C3AED]/40 blur-md opacity-60 -z-10" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight leading-none">EchoForge<span className="text-[#00D9FF]"> AI</span></div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5 flex items-center gap-1.5">
                <span className="inline-block w-1 h-1 rounded-full bg-[#22C55E] animate-pulseGlow" />Decision Intelligence OS
              </div>
            </div>
          </div>
        </div>
        <div className="hidden md:flex glass rounded-full p-1 border border-white/10">
          {['single', 'compare'].map((k) => (
            <button
              key={k}
              onClick={() => setMode(k)}
              className={`relative px-4 py-1.5 text-xs font-medium uppercase tracking-widest transition ${mode === k ? 'text-[#050816]' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {mode === k && <motion.div layoutId="modePill" className="absolute inset-0 rounded-full bg-gradient-to-r from-[#00D9FF] to-[#7C3AED] -z-10" transition={{ type: 'spring', duration: 0.45 }} />}
              {k === 'single' ? <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" />Forge</span> : <span className="flex items-center gap-1.5"><Swords className="w-3 h-3" />Compare</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {isStreaming && <div className="hidden lg:block"><AIStatusTicker active /></div>}
          <Button onClick={onNew} size="sm" className="bg-white/5 hover:bg-white/10 border border-white/10 text-foreground/90 gap-1.5">
            <Plus className="w-3.5 h-3.5" /> New
          </Button>
          <WorkspaceMenu isAuthed={isAuthed} user={user} stats={stats} onSignIn={onSignIn} onSignOut={onSignOut} clerkEnabled={clerkEnabled} />
        </div>
      </div>
    </header>
  );
}

// ============== Compose (single decision) ==============
function ComposeSingle({ onRun, isRunning }) {
  const [text, setText] = useState('');
  const [context, setContext] = useState('');
  const [showContext, setShowContext] = useState(false);

  return (
    <div className="relative min-h-[calc(100vh-72px)] flex flex-col items-center justify-center px-4 py-16">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative z-10 w-full max-w-3xl text-center mb-8">
        <Badge variant="outline" className="bg-violet-500/10 border-violet-500/30 text-violet-200 mb-5 px-3 py-1">
          <Sparkles className="w-3 h-3 mr-1.5" /> Streaming decision intelligence · 5 branches in parallel
        </Badge>
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] mb-5">
          <span className="gradient-text">Simulate the future</span><br />
          <span className="text-foreground/95">before you commit to it.</span>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          EchoForge generates branching alternate timelines for startup, engineering and product decisions — with
          confidence scores, risk heatmaps, black-swan events, and a multi-expert debate panel.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative z-10 w-full max-w-3xl">
        <div className="glass-strong rounded-2xl p-1.5 shadow-2xl shadow-violet-500/10">
          <div className="rounded-xl bg-background/60 p-5">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Describe the decision, scenario, or architecture choice you want to simulate..."
              className="min-h-[120px] resize-none bg-transparent border-0 text-base placeholder:text-muted-foreground/60 focus-visible:ring-0 px-0"
            />
            <AnimatePresence>
              {showContext && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <Separator className="my-3 bg-white/10" />
                  <Textarea value={context} onChange={(e) => setContext(e.target.value)}
                    placeholder="Optional: extra context (team size, revenue, stack, constraints)..."
                    className="min-h-[64px] resize-none bg-transparent border-0 text-sm placeholder:text-muted-foreground/60 focus-visible:ring-0 px-0" />
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex items-center justify-between pt-3 mt-2 border-t border-white/5">
              <button onClick={() => setShowContext((v) => !v)} className="text-xs text-muted-foreground hover:text-foreground transition flex items-center gap-1">
                <Plus className={`w-3 h-3 transition-transform ${showContext ? 'rotate-45' : ''}`} />
                {showContext ? 'Hide context' : 'Add context'}
              </button>
              <Button onClick={() => text.trim() && onRun(text.trim(), context.trim())} disabled={!text.trim() || isRunning}
                className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold px-5 shadow-lg shadow-violet-500/30">
                {isRunning ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Forging futures...</> : <><Zap className="w-4 h-4 mr-2" />Forge Alternate Futures</>}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-7">
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-3 text-center">Try a scenario</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {EXAMPLES_SINGLE.map((ex, i) => {
              const Icon = ex.icon;
              return (
                <motion.button key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.06 }}
                  onClick={() => setText(ex.text)}
                  whileHover={{ y: -2 }}
                  className="text-left glass rounded-xl p-3.5 hover:bg-white/5 transition group border border-white/5 hover:border-violet-500/40">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-violet-300 flex items-center justify-center shrink-0 group-hover:bg-violet-500/25 transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-foreground/95 mb-0.5">{ex.title}</div>
                      <div className="text-[11px] text-muted-foreground line-clamp-2 leading-snug">{ex.text}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-violet-300 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ============== Compose (compare two decisions) ==============
function ComposeCompare({ onRun, isRunning }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');

  return (
    <div className="relative min-h-[calc(100vh-72px)] flex flex-col items-center justify-center px-4 py-16">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative z-10 w-full max-w-5xl text-center mb-8">
        <Badge variant="outline" className="bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-200 mb-5 px-3 py-1">
          <Swords className="w-3 h-3 mr-1.5" /> Decision Comparison Mode
        </Badge>
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-5">
          <span className="gradient-text">Two futures, side by side.</span>
        </h1>
        <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Run two strategic decisions through EchoForge in parallel. Get a head-to-head verdict, hidden costs, and the
          one sentence you'd put on a board slide.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative z-10 w-full max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[{ side: 'A', val: a, set: setA, color: 'from-violet-600 to-fuchsia-600' }, { side: 'B', val: b, set: setB, color: 'from-sky-600 to-cyan-600' }].map((c) => (
            <div key={c.side} className="glass-strong rounded-2xl p-1.5 shadow-2xl">
              <div className="rounded-xl bg-background/60 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${c.color} flex items-center justify-center text-white font-bold text-xs`}>
                    {c.side}
                  </div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Decision {c.side}</div>
                </div>
                <Textarea value={c.val} onChange={(e) => c.set(e.target.value)} placeholder={`Describe decision ${c.side}...`}
                  className="min-h-[140px] resize-none bg-transparent border-0 text-sm placeholder:text-muted-foreground/60 focus-visible:ring-0 px-0" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-muted-foreground uppercase tracking-widest">Powered by parallel skeleton + branch detailing</div>
          <Button onClick={() => a.trim() && b.trim() && onRun(a.trim(), b.trim())} disabled={!a.trim() || !b.trim() || isRunning}
            className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-sky-600 hover:opacity-90 text-white font-semibold px-6 py-5 shadow-lg shadow-fuchsia-500/30">
            {isRunning ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Simulating both futures...</> : <><Swords className="w-4 h-4 mr-2" />Run Head-to-Head</>}
          </Button>
        </div>

        <div className="mt-7">
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-3 text-center">Try a comparison</div>
          <div className="grid grid-cols-1 gap-2">
            {EXAMPLES_COMPARE.map((ex, i) => (
              <motion.button key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.05 }}
                onClick={() => { setA(ex.a); setB(ex.b); }} whileHover={{ x: 2 }}
                className="text-left glass rounded-xl p-3 hover:bg-white/5 transition group border border-white/5 hover:border-fuchsia-500/40">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-start gap-2"><span className="text-violet-300 font-bold">A</span><span className="text-foreground/85 line-clamp-2 leading-snug">{ex.a}</span></div>
                  <div className="flex items-start gap-2"><span className="text-sky-300 font-bold">B</span><span className="text-foreground/85 line-clamp-2 leading-snug">{ex.b}</span></div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ============== Branch Node (custom React Flow node) ==============
function BranchNodeCard({ branch, selected, onClick, idx, total }) {
  const verdictStyle = VERDICT_STYLES[branch.verdict] || VERDICT_STYLES.caution;
  const loading = branch._loading;
  const grad = gradientCss(branch.label);
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.7, x: -30 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22, delay: idx * 0.05 }}
      whileHover={{ y: -3, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      style={{
        background: selected ? grad : 'rgba(24, 22, 38, 0.92)',
        borderColor: selected ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.08)',
        boxShadow: selected ? `0 0 40px ${gradientFor(branch.label)[0]}66, 0 0 80px ${gradientFor(branch.label)[1]}33` : '0 4px 24px rgba(0,0,0,0.45)',
      }}
      className="relative w-[260px] text-left p-3 rounded-2xl border backdrop-blur-md transition-shadow"
    >
      {/* shimmer for loading */}
      {loading && <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
        <motion.div className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
          animate={{ x: ['0%', '400%'] }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }} />
      </div>}

      <div className="flex items-center gap-2 mb-1.5">
        <span className={`inline-block w-1.5 h-1.5 rounded-full ${verdictStyle.dot}`} />
        <span className="text-[10px] uppercase tracking-widest text-white/85 font-medium">{branch.label}</span>
        <span className="ml-auto text-[10px] font-mono text-white/90">{Math.round(branch.probability)}%</span>
      </div>
      <div className="font-semibold text-sm leading-tight text-white">
        {branch.title || <span className="opacity-60">Forging...</span>}
      </div>
      {!loading && branch.metrics?.confidence != null && (
        <div className="mt-2 flex items-center gap-1.5">
          <Gauge className="w-3 h-3 text-white/70" />
          <span className="text-[10px] text-white/75">confidence {branch.metrics.confidence}</span>
        </div>
      )}
    </motion.button>
  );
}

// ============== Custom React Flow rendering (svg edges + absolute nodes) ==============
// We avoid heavy React Flow internals for tighter motion control; we draw with SVG edges.
function TimelineGraph({ simulation, selectedId, onSelect }) {
  const branches = simulation?.branches || [];
  const W = 920, H = Math.max(580, branches.length * 130 + 80);
  const rootX = 90, rootY = H / 2;
  const branchX = 520;
  const verticalGap = (H - 80) / Math.max(branches.length, 1);
  const nodePositions = branches.map((_, i) => ({ x: branchX, y: 40 + verticalGap * i + verticalGap / 2 }));

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* SVG edges layer */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 w-full h-full">
        <defs>
          {branches.map((b, i) => {
            const [c1, c2] = gradientFor(b.label);
            return (
              <linearGradient key={b.id} id={`edge-${b.id}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.9" />
                <stop offset="100%" stopColor={c2} stopOpacity={selectedId === b.id ? 1 : 0.65} />
              </linearGradient>
            );
          })}
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {branches.map((b, i) => {
          const p = nodePositions[i];
          const mx = (rootX + p.x) / 2;
          const path = `M${rootX + 50} ${rootY} C ${mx} ${rootY}, ${mx} ${p.y}, ${p.x - 6} ${p.y}`;
          const isSel = selectedId === b.id;
          return (
            <g key={b.id} filter={isSel ? 'url(#glow)' : undefined}>
              <path d={path} stroke={`url(#edge-${b.id})`} strokeWidth={isSel ? 2.5 : 1.5} fill="none"
                strokeDasharray="6 4" strokeLinecap="round" className={isSel || b._loading ? 'animate-dashflow' : ''} />
              {/* probability bubble */}
              <g transform={`translate(${mx} ${(rootY + p.y) / 2 - 4})`}>
                <rect x={-22} y={-10} width={44} height={20} rx={10} fill="rgba(20,18,32,0.95)" stroke="rgba(255,255,255,0.1)" />
                <text x={0} y={4} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#e9d5ff" fontWeight={600}>{Math.round(b.probability)}%</text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Root NOW node */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}
        className="absolute select-none"
        style={{ left: `${(rootX / W) * 100}%`, top: `${(rootY / H) * 100}%`, transform: 'translate(-50%, -50%)' }}
      >
        <div className="relative">
          <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 blur-xl opacity-60" />
          <div className="relative px-5 py-3 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white font-bold tracking-widest text-xs shadow-2xl shadow-violet-500/40">
            <Radio className="w-3 h-3 inline mr-1.5" />NOW
          </div>
        </div>
      </motion.div>

      {/* Branch nodes */}
      {branches.map((b, i) => {
        const p = nodePositions[i];
        return (
          <div key={b.id} className="absolute" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%`, transform: 'translate(0%, -50%)' }}>
            <BranchNodeCard branch={b} selected={selectedId === b.id} onClick={() => onSelect(b.id)} idx={i} total={branches.length} />
          </div>
        );
      })}

      <style jsx>{`
        @keyframes dashflow { to { stroke-dashoffset: -20; } }
        .animate-dashflow { animation: dashflow 1.2s linear infinite; }
      `}</style>
    </div>
  );
}

// ============== Metric bar + Risk heatmap ==============
function MetricBar({ label, value, color }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[11px]">
        <span className="text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="font-mono text-foreground/90">{v}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 1.1, ease: 'easeOut' }}
          className="h-full" style={{ background: color }} />
      </div>
    </div>
  );
}

function RiskHeatmap({ metrics, label }) {
  const grad = gradientFor(label);
  // Convert metric value (0-100) to heat color: low=green, mid=amber, high=red for risks (inverse for good metrics)
  const items = [
    { k: 'executionRisk', name: 'Execution risk', inverse: true },
    { k: 'techDebt', name: 'Tech debt', inverse: true },
    { k: 'engineeringComplexity', name: 'Eng. complexity', inverse: true },
    { k: 'scalability', name: 'Scalability', inverse: false },
    { k: 'marketScore', name: 'Market', inverse: false },
    { k: 'investorSentiment', name: 'Investor', inverse: false },
    { k: 'teamMorale', name: 'Team morale', inverse: false },
    { k: 'confidence', name: 'Confidence', inverse: false },
  ];
  const heat = (v, inverse) => {
    const n = Math.max(0, Math.min(100, Number(v) || 0));
    const score = inverse ? n : 100 - n; // higher score = worse (more red)
    const hue = 140 - (score / 100) * 140; // 140 green → 0 red
    return `hsl(${hue}, 70%, 45%)`;
  };
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {items.map((it) => {
        const v = metrics?.[it.k];
        if (v == null) return <div key={it.k} className="rounded-md aspect-square bg-white/5" />;
        const c = heat(v, it.inverse);
        return (
          <div key={it.k} className="group relative rounded-md aspect-square flex items-center justify-center text-[10px] font-mono text-white"
            style={{ background: c, boxShadow: `0 0 12px ${c}55` }}>
            <span>{Math.round(v)}</span>
            <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 bg-background border border-white/10 rounded px-2 py-0.5 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition z-20">
              {it.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============== Branch Detail Panel ==============
function BranchDetail({ branch, onDebate, isDebating }) {
  if (!branch) return null;
  const verdictStyle = VERDICT_STYLES[branch.verdict] || VERDICT_STYLES.caution;
  const loading = branch._loading;
  const gradClass = gradientTwClass(branch.label);

  return (
    <motion.div key={branch.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <Badge variant="outline" className={`${verdictStyle.bg} ${verdictStyle.text} ${verdictStyle.border} uppercase tracking-widest text-[10px]`}>{branch.label}</Badge>
          <Badge variant="outline" className="bg-white/5 border-white/10 text-foreground/80 font-mono text-[10px]">{Math.round(branch.probability)}% probability</Badge>
          {!loading && <Badge variant="outline" className={`${verdictStyle.bg} ${verdictStyle.text} ${verdictStyle.border} uppercase text-[10px]`}>Verdict: {branch.verdict}</Badge>}
          {loading && <Badge variant="outline" className="bg-violet-500/15 border-violet-500/30 text-violet-200 text-[10px] gap-1"><Loader2 className="w-3 h-3 animate-spin" />Detailing...</Badge>}
        </div>
        <h3 className={`text-2xl font-bold leading-tight bg-gradient-to-r ${gradClass} bg-clip-text text-transparent`}>
          {branch.title}
        </h3>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-3 rounded bg-white/5 overflow-hidden relative">
              <motion.div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                animate={{ x: ['-100%', '100%'] }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear', delay: i * 0.15 }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-foreground/85">{branch.narrative}</p>

          {/* Critical bottleneck callout */}
          {branch.criticalBottleneck && (
            <div className="rounded-lg p-3 border border-rose-500/30 bg-gradient-to-br from-rose-500/10 to-orange-500/5">
              <div className="text-[10px] uppercase tracking-widest text-rose-300 mb-1.5 flex items-center gap-1"><Flame className="w-3 h-3" />Critical bottleneck</div>
              <div className="text-sm text-foreground/95 leading-relaxed">{branch.criticalBottleneck}</div>
            </div>
          )}

          {/* Risk heatmap */}
          {branch.metrics && Object.keys(branch.metrics).length > 0 && (
            <div className="glass rounded-lg p-4 space-y-3">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1.5"><Gauge className="w-3 h-3" />Intelligence scorecard</div>
              <RiskHeatmap metrics={branch.metrics} label={branch.label} />
              <div className="space-y-2 pt-1">
                {[
                  { k: 'confidence', label: 'Confidence', c: '#10b981' },
                  { k: 'marketScore', label: 'Market', c: '#0ea5e9' },
                  { k: 'investorSentiment', label: 'Investor', c: '#a78bfa' },
                  { k: 'scalability', label: 'Scalability', c: '#22d3ee' },
                ].map((m) => (
                  branch.metrics[m.k] != null && <MetricBar key={m.k} label={m.label} value={branch.metrics[m.k]} color={m.c} />
                ))}
              </div>
            </div>
          )}

          {/* Timeline */}
          {Array.isArray(branch.timeline) && branch.timeline.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1"><Activity className="w-3 h-3" />Quarterly trajectory</div>
              <div className="relative pl-4 space-y-3 before:absolute before:left-[5px] before:top-1 before:bottom-1 before:w-px before:bg-gradient-to-b before:from-violet-500/60 before:to-transparent">
                {branch.timeline.map((t, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="relative">
                    <div className="absolute -left-[14px] top-1.5 w-2.5 h-2.5 rounded-full bg-violet-500 shadow shadow-violet-500/60" />
                    <div className="flex gap-3 text-sm">
                      <div className="font-mono text-xs text-violet-300/90 w-10 shrink-0 pt-0.5">{t.quarter}</div>
                      <div className="flex-1">
                        <div className="text-foreground/85">{t.event}</div>
                        {t.painPoint && <div className="text-[11px] text-rose-300/80 mt-0.5 italic"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.painPoint}</div>}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Outcomes grid */}
          {branch.outcomes && Object.keys(branch.outcomes).length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(branch.outcomes).map(([k, v]) => (
                <div key={k} className="glass rounded-lg p-3 text-xs">
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">{k}</div>
                  <div className="text-foreground/85 leading-relaxed">{v}</div>
                </div>
              ))}
            </div>
          )}

          {/* Black swans (only when present) */}
          {Array.isArray(branch.blackSwans) && branch.blackSwans.length > 0 && (
            <div className="rounded-lg p-3 border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-red-500/5">
              <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Black-swan events</div>
              <ul className="space-y-2 text-xs">
                {branch.blackSwans.map((s, i) => <li key={i} className="text-foreground/90 leading-relaxed flex gap-1.5"><span className="text-amber-400 shrink-0">⚠</span>{s}</li>)}
              </ul>
            </div>
          )}

          {/* Risks & Opps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="glass rounded-lg p-3">
              <div className="text-[10px] uppercase tracking-widest text-rose-300 mb-2 flex items-center gap-1"><ShieldAlert className="w-3 h-3" />Risks</div>
              <ul className="space-y-1.5 text-xs text-foreground/80">
                {(branch.risks || []).map((r, i) => <li key={i} className="flex gap-1.5"><span className="text-rose-400/70 shrink-0">→</span><span>{r}</span></li>)}
              </ul>
            </div>
            <div className="glass rounded-lg p-3">
              <div className="text-[10px] uppercase tracking-widest text-emerald-300 mb-2 flex items-center gap-1"><TrendingUp className="w-3 h-3" />Opportunities</div>
              <ul className="space-y-1.5 text-xs text-foreground/80">
                {(branch.opportunities || []).map((o, i) => <li key={i} className="flex gap-1.5"><span className="text-emerald-400/70 shrink-0">→</span><span>{o}</span></li>)}
              </ul>
            </div>
          </div>

          {/* Second-order effects */}
          {Array.isArray(branch.secondOrderEffects) && branch.secondOrderEffects.length > 0 && (
            <div className="rounded-lg p-3 border border-sky-500/30 bg-gradient-to-br from-sky-500/10 to-violet-500/5">
              <div className="text-[10px] uppercase tracking-widest text-sky-300 mb-2 flex items-center gap-1"><Layers className="w-3 h-3" />Second-order effects</div>
              <ul className="space-y-1.5 text-xs text-foreground/90">
                {branch.secondOrderEffects.map((s, i) => <li key={i} className="flex gap-1.5 leading-relaxed"><Eye className="w-3 h-3 text-sky-400 mt-0.5 shrink-0" />{s}</li>)}
              </ul>
            </div>
          )}

          {/* Pivot point */}
          {branch.keyDecision && (
            <div className="rounded-lg p-4 border border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/5">
              <div className="text-[10px] uppercase tracking-widest text-violet-300 mb-2 flex items-center gap-1"><GitBranch className="w-3 h-3" />Pivot point</div>
              <div className="text-sm text-foreground/95 font-medium leading-relaxed">{branch.keyDecision}</div>
            </div>
          )}

          <Button onClick={onDebate} disabled={isDebating}
            className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold py-6 text-sm shadow-lg shadow-violet-500/20">
            {isDebating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Convening expert panel...</> : <><MessageSquare className="w-4 h-4 mr-2" />Run 5-Expert Debate</>}
          </Button>
        </>
      )}
    </motion.div>
  );
}

// ============== Debate Panel ==============
function DebatePanel({ open, onClose, text, isStreaming, branch }) {
  const scrollerRef = useRef(null);
  useEffect(() => { if (scrollerRef.current) scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight; }, [text]);

  const turns = useMemo(() => {
    if (!text) return [];
    const re = /\[(CTO|Investor|PM|Engineer|UX|Consensus)\]/g;
    const parts = [];
    let lastIndex = 0;
    let m, lastTag = null;
    while ((m = re.exec(text)) !== null) {
      if (lastTag !== null) parts.push({ tag: lastTag, content: text.slice(lastIndex, m.index).trim() });
      lastTag = m[1];
      lastIndex = m.index + m[0].length;
    }
    if (lastTag !== null) parts.push({ tag: lastTag, content: text.slice(lastIndex).trim() });
    return parts.filter((p) => p.content.length > 0);
  }, [text]);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="!w-full sm:!max-w-2xl glass-strong border-l border-white/10 p-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-white/10">
          <SheetTitle className="flex items-center gap-2 text-base">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/30"><MessageSquare className="w-4 h-4 text-white" /></div>
            <div>
              <div className="text-sm font-semibold">Expert Panel Debate</div>
              {branch && <div className="text-[11px] text-muted-foreground font-normal">on &ldquo;{branch.title}&rdquo;</div>}
            </div>
          </SheetTitle>
        </SheetHeader>
        <div ref={scrollerRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-4 scrollbar-thin">
          {turns.length === 0 && isStreaming && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Convening CTO, Investor, PM, Engineer, UX Researcher...
            </div>
          )}
          {turns.map((t, i) => {
            const p = PERSONAS[t.tag] || PERSONAS.PM;
            const Icon = p.icon;
            const isLast = i === turns.length - 1;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
                className={`rounded-xl p-4 ${p.bg} border border-white/5 ${t.tag === 'Consensus' ? 'glow-purple' : ''}`}>
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-7 h-7 rounded-full ${p.bg} ${p.color} flex items-center justify-center border border-white/10`}><Icon className="w-3.5 h-3.5" /></div>
                  <div className={`text-xs font-bold uppercase tracking-widest ${p.color}`}>{p.label}</div>
                  {isLast && isStreaming && <div className="ml-auto flex gap-1">{[0,1,2].map((d) => <span key={d} className="w-1 h-1 rounded-full bg-white/60 animate-pulseGlow" style={{ animationDelay: `${d*0.15}s` }} />)}</div>}
                </div>
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">{t.content}</div>
              </motion.div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ============== History Sidebar ==============
function HistorySidebar({ open, onOpenChange, history, onSelect, currentId, onDelete, onNew }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-80 glass-strong border-r border-white/10 p-0 flex flex-col">
        <SheetHeader className="px-5 pt-6 pb-4 border-b border-white/10">
          <SheetTitle className="flex items-center gap-2 text-base"><History className="w-4 h-4 text-violet-300" />Simulation history</SheetTitle>
        </SheetHeader>
        <div className="p-3">
          <Button onClick={onNew} className="w-full justify-start gap-2 bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-200">
            <Plus className="w-4 h-4" /> New simulation
          </Button>
        </div>
        <ScrollArea className="flex-1 px-2 pb-4 scrollbar-thin">
          <div className="space-y-1.5">
            {history.length === 0 && <div className="text-xs text-muted-foreground px-3 py-6 text-center">No simulations yet</div>}
            {history.map((s) => {
              const active = currentId === s.id;
              return (
                <div key={s.id} className={`group rounded-lg p-3 text-xs cursor-pointer transition-all ${active ? 'bg-violet-500/15 border border-violet-500/40' : 'hover:bg-white/5 border border-transparent'}`} onClick={() => onSelect(s)}>
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-foreground/90 line-clamp-2 leading-snug">{s.userInput || s.scenario}</div>
                      <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-2">
                        <span className="font-mono">{new Date(s.createdAt).toLocaleDateString()}</span>
                        <span>·</span><span>{(s.branches || []).length} branches</span>
                      </div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-rose-400 shrink-0">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// ============== Simulation View (single) ==============
function SimulationView({ simulation, onBack, onDebate, isDebating, selectedBranchId, onSelectBranch, streamPhase }) {
  const branch = (simulation?.branches || []).find((b) => b.id === selectedBranchId) || (simulation?.branches || [])[0];

  const exportPDF = async () => {
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 40;
    let y = margin;
    const pageW = doc.internal.pageSize.getWidth();
    const wrap = (text, size = 11, gap = 4) => {
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(String(text || ''), pageW - margin * 2);
      lines.forEach((ln) => { if (y > 780) { doc.addPage(); y = margin; } doc.text(ln, margin, y); y += size + gap; });
    };
    doc.setTextColor(50, 50, 90); doc.setFontSize(20); doc.text('EchoForge AI — Simulation Report', margin, y); y += 28;
    doc.setTextColor(0); wrap(simulation.userInput || simulation.scenario, 12); y += 6;
    doc.setTextColor(90); wrap(`Horizon: ${simulation.horizon || ''}`, 10); y += 4;
    doc.setTextColor(0); wrap('Executive summary:', 13); wrap(simulation.executiveSummary, 11); y += 6;
    if (simulation.assumptions?.length) { wrap('Assumptions:', 13); simulation.assumptions.forEach((a) => wrap('• ' + a, 10)); y += 6; }
    (simulation.branches || []).forEach((b, i) => {
      if (y > 720) { doc.addPage(); y = margin; }
      doc.setTextColor(120, 50, 180); wrap(`${i + 1}. ${b.label} — ${b.title}  (${Math.round(b.probability)}%)`, 14);
      doc.setTextColor(0); wrap(b.narrative, 10); y += 4;
      if (b.criticalBottleneck) { doc.setTextColor(160,60,40); wrap('Critical bottleneck: ' + b.criticalBottleneck, 10); doc.setTextColor(0); }
      if (b.keyDecision) { wrap('Pivot point: ' + b.keyDecision, 10); }
      if (b.risks?.length) { wrap('Risks:', 11); b.risks.forEach((r) => wrap('  - ' + r, 10)); }
      if (b.opportunities?.length) { wrap('Opportunities:', 11); b.opportunities.forEach((o) => wrap('  - ' + o, 10)); }
      if (b.secondOrderEffects?.length) { wrap('Second-order effects:', 11); b.secondOrderEffects.forEach((s) => wrap('  - ' + s, 10)); }
      y += 8;
    });
    doc.save(`echoforge-${(simulation.id || 'report').slice(0, 8)}.pdf`);
  };

  if (!simulation) return null;

  return (
    <div className="min-h-[calc(100vh-72px)] px-4 md:px-8 py-6">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="max-w-[1600px] mx-auto mb-5 flex items-start gap-3 flex-wrap">
        <Button onClick={onBack} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground gap-1">
          <ChevronRight className="w-4 h-4 rotate-180" /> New
        </Button>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-violet-300 mb-1 flex items-center gap-1.5">
            Decision
            {streamPhase === 'skeleton' && <span className="text-amber-300 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Sketching skeleton...</span>}
            {streamPhase === 'detailing' && <span className="text-violet-300 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Detailing branches in parallel...</span>}
            {streamPhase === 'done' && <span className="text-emerald-300 flex items-center gap-1"><Sparkles className="w-3 h-3" />Complete</span>}
          </div>
          <div className="text-base font-semibold text-foreground/95 leading-tight">{simulation.userInput || simulation.scenario}</div>
          {simulation.executiveSummary && <div className="text-xs text-muted-foreground mt-1.5 max-w-3xl leading-relaxed">{simulation.executiveSummary}</div>}
        </div>
        <div className="flex gap-2">
          {simulation.horizon && <Badge variant="outline" className="bg-white/5 border-white/10 text-foreground/80 font-mono text-[10px]">{simulation.horizon}</Badge>}
          <Button onClick={exportPDF} variant="outline" size="sm" disabled={streamPhase !== 'done'} className="gap-1.5 bg-white/5 border-white/10 hover:bg-white/10">
            <Download className="w-3.5 h-3.5" /> Export PDF
          </Button>
        </div>
      </motion.div>

      <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_460px] gap-5">
        <Card className="glass border-white/5 overflow-hidden h-[600px] lg:h-[720px] relative">
          <div className="absolute top-3 left-4 z-10 text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
            <GitBranch className="w-3 h-3" /> Branching futures
          </div>
          {simulation.branches?.length > 0 ? (
            <TimelineGraph simulation={simulation} selectedId={selectedBranchId} onSelect={onSelectBranch} />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Generating skeleton...
            </div>
          )}
        </Card>

        <Card className="glass border-white/5 p-5 lg:p-6 h-[720px] overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 -mx-2 px-2 scrollbar-thin">
            {branch ? <BranchDetail branch={branch} onDebate={onDebate} isDebating={isDebating} /> : <div className="text-sm text-muted-foreground">Select a branch...</div>}
          </ScrollArea>
        </Card>
      </div>

      {simulation.assumptions?.length > 0 && (
        <div className="max-w-[1600px] mx-auto mt-5">
          <Card className="glass border-white/5 p-4">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Assumptions baked in</div>
            <div className="flex flex-wrap gap-2">
              {simulation.assumptions.map((a, i) => (
                <Badge key={i} variant="outline" className="bg-white/5 border-white/10 text-foreground/80 font-normal text-[11px] py-1 px-2.5">
                  <span className="text-violet-300 mr-1.5">·</span>{a}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ============== Compare View ==============
function CompareSideMini({ side, sim, status, selectedId, setSelected, decisionText }) {
  const color = side === 'A' ? 'from-violet-600 to-fuchsia-600' : 'from-sky-600 to-cyan-600';
  return (
    <Card className="glass border-white/5 p-4 flex flex-col h-[680px] overflow-hidden">
      <div className="flex items-center gap-2 mb-3 shrink-0">
        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center text-white font-bold text-xs`}>{side}</div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Decision {side}</div>
          <div className="text-sm font-semibold text-foreground/95 line-clamp-2 leading-tight">{decisionText}</div>
        </div>
        {status === 'skeleton' && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />}
        {status === 'detailing' && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-300" />}
        {status === 'done' && <Sparkles className="w-3.5 h-3.5 text-emerald-300" />}
      </div>
      {sim?.executiveSummary && <div className="text-xs text-muted-foreground mb-3 leading-relaxed line-clamp-3">{sim.executiveSummary}</div>}
      <div className="flex-1 overflow-hidden relative min-h-[300px]">
        {sim?.branches?.length > 0 && <TimelineGraph simulation={sim} selectedId={selectedId} onSelect={setSelected} />}
      </div>
      {sim?.branches?.length > 0 && selectedId && (
        <div className="shrink-0 mt-3 max-h-[230px] overflow-hidden">
          <ScrollArea className="h-[230px] pr-2 scrollbar-thin">
            <BranchMini branch={sim.branches.find((b) => b.id === selectedId)} />
          </ScrollArea>
        </div>
      )}
    </Card>
  );
}

function BranchMini({ branch }) {
  if (!branch) return null;
  const v = VERDICT_STYLES[branch.verdict] || VERDICT_STYLES.caution;
  const grad = gradientTwClass(branch.label);
  if (branch._loading) return <div className="text-xs text-muted-foreground flex gap-1 items-center"><Loader2 className="w-3 h-3 animate-spin" />Detailing...</div>;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className={`${v.bg} ${v.text} ${v.border} uppercase tracking-widest text-[10px]`}>{branch.label}</Badge>
        <Badge variant="outline" className="bg-white/5 border-white/10 font-mono text-[10px]">{Math.round(branch.probability)}%</Badge>
      </div>
      <h4 className={`text-sm font-bold bg-gradient-to-r ${grad} bg-clip-text text-transparent leading-tight`}>{branch.title}</h4>
      <p className="text-[11px] text-foreground/80 leading-relaxed line-clamp-4">{branch.narrative}</p>
      {branch.criticalBottleneck && (
        <div className="rounded p-2 border border-rose-500/30 bg-rose-500/5">
          <div className="text-[9px] uppercase tracking-widest text-rose-300 mb-0.5">Bottleneck</div>
          <div className="text-[11px] text-foreground/90">{branch.criticalBottleneck}</div>
        </div>
      )}
    </div>
  );
}

function DeltaPanel({ delta, decisionA, decisionB }) {
  if (!delta) {
    return (
      <Card className="glass-strong border-white/5 p-6 text-center">
        <Loader2 className="w-5 h-5 animate-spin mx-auto text-violet-300 mb-2" />
        <div className="text-xs text-muted-foreground">Computing strategic delta...</div>
      </Card>
    );
  }
  const winnerLabel = delta.winner === 'A' ? 'Decision A' : delta.winner === 'B' ? 'Decision B' : 'Depends';
  const winnerColor = delta.winner === 'A' ? 'from-violet-600 to-fuchsia-600' : delta.winner === 'B' ? 'from-sky-600 to-cyan-600' : 'from-amber-500 to-orange-500';
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="glass-strong border-white/5 p-5 space-y-5">
        <div className="flex items-start gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${winnerColor} flex items-center justify-center shadow-lg`}>
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Verdict</div>
              <div className="text-xl font-bold bg-gradient-to-r from-violet-300 via-fuchsia-300 to-sky-300 bg-clip-text text-transparent">{winnerLabel} wins</div>
            </div>
          </div>
          <div className="flex-1 min-w-[260px] text-sm text-foreground/90 leading-relaxed">{delta.winnerRationale}</div>
        </div>

        {delta.callout && (
          <div className="rounded-lg p-4 border border-white/10 bg-gradient-to-br from-violet-500/10 via-fuchsia-500/5 to-sky-500/10">
            <div className="text-[10px] uppercase tracking-widest text-violet-300 mb-1.5 flex items-center gap-1"><Award className="w-3 h-3" />Board-slide takeaway</div>
            <div className="text-base font-semibold text-foreground/95 italic leading-relaxed">&ldquo;{delta.callout}&rdquo;</div>
          </div>
        )}

        {Array.isArray(delta.topDivergences) && delta.topDivergences.length > 0 && (
          <div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Top divergences</div>
            <div className="space-y-1.5">
              {delta.topDivergences.map((d, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                  className="grid grid-cols-1 md:grid-cols-[160px_1fr_1fr_60px] gap-2 items-center text-xs glass rounded-lg p-2.5">
                  <div className="font-semibold text-foreground/95">{d.axis}</div>
                  <div className={`text-foreground/80 leading-snug ${d.edge === 'A' ? 'text-violet-200' : ''}`}>{d.a}</div>
                  <div className={`text-foreground/80 leading-snug ${d.edge === 'B' ? 'text-sky-200' : ''}`}>{d.b}</div>
                  <Badge variant="outline" className={`uppercase text-[10px] ${d.edge === 'A' ? 'bg-violet-500/15 border-violet-500/40 text-violet-200' : d.edge === 'B' ? 'bg-sky-500/15 border-sky-500/40 text-sky-200' : 'bg-white/5 border-white/10'}`}>
                    {d.edge === 'tie' ? 'tie' : `Edge ${d.edge}`}
                  </Badge>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {delta.hiddenCost && (
            <div className="rounded-lg p-3 border border-rose-500/30 bg-rose-500/5">
              <div className="text-[10px] uppercase tracking-widest text-rose-300 mb-1.5 flex items-center gap-1"><Flame className="w-3 h-3" />Hidden cost</div>
              <div className="text-sm text-foreground/90 leading-relaxed">{delta.hiddenCost}</div>
            </div>
          )}
          {delta.asymmetricBet && (
            <div className="rounded-lg p-3 border border-emerald-500/30 bg-emerald-500/5">
              <div className="text-[10px] uppercase tracking-widest text-emerald-300 mb-1.5 flex items-center gap-1"><TrendingUp className="w-3 h-3" />Asymmetric upside</div>
              <div className="text-sm text-foreground/90 leading-relaxed">{delta.asymmetricBet}</div>
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

function CompareView({ comparison, status, onBack }) {
  const [selA, setSelA] = useState(null);
  const [selB, setSelB] = useState(null);
  useEffect(() => { if (!selA && comparison?.simA?.branches?.[0]) setSelA(comparison.simA.branches[0].id); }, [comparison?.simA?.branches, selA]);
  useEffect(() => { if (!selB && comparison?.simB?.branches?.[0]) setSelB(comparison.simB.branches[0].id); }, [comparison?.simB?.branches, selB]);

  if (!comparison) return null;
  return (
    <div className="min-h-[calc(100vh-72px)] px-4 md:px-8 py-6">
      <div className="max-w-[1600px] mx-auto mb-5 flex items-center gap-3">
        <Button onClick={onBack} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground gap-1"><ChevronRight className="w-4 h-4 rotate-180" /> New</Button>
        <div className="text-base font-semibold flex items-center gap-2"><Swords className="w-4 h-4 text-fuchsia-300" />Head-to-head simulation</div>
      </div>

      <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CompareSideMini side="A" sim={comparison.simA} status={status.A} selectedId={selA} setSelected={setSelA} decisionText={comparison.decisionA} />
        <CompareSideMini side="B" sim={comparison.simB} status={status.B} selectedId={selB} setSelected={setSelB} decisionText={comparison.decisionB} />
      </div>

      <div className="max-w-[1600px] mx-auto mt-5">
        <DeltaPanel delta={comparison.delta} decisionA={comparison.decisionA} decisionB={comparison.decisionB} />
      </div>
    </div>
  );
}

// ============== Main App ==============
function useClerkUserSafe() {
  // Returns { user, isLoaded, isSignedIn, signOut, clerkEnabled }
  const [state, setState] = useState({ user: null, isLoaded: true, isSignedIn: false, signOut: () => {}, clerkEnabled: false });
  useEffect(() => {
    let cancelled = false;
    fetch('/api/me').then(r => r.json()).then((meta) => {
      if (cancelled) return;
      if (meta?.clerk) {
        // Clerk enabled -> dynamically import to read user state
        import('@clerk/nextjs').then((m) => {
          // We can't call hooks here; this just records that Clerk is enabled.
          setState((s) => ({ ...s, clerkEnabled: true }));
        }).catch(() => setState((s) => ({ ...s, clerkEnabled: false })));
      } else {
        setState((s) => ({ ...s, clerkEnabled: false }));
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return state;
}

function App() {
  const {
    simulations, currentSimulation, selectedBranchId, isSimulating, streamPhase, debateText, isDebating,
    comparison, compareStatus, isComparing, view,
    setSimulations, setCurrent, setSelectedBranch, resetCurrent,
    startStream, applyMeta, applySkeleton, applyBranch, finishStream, failStream,
    setIsDebating, appendDebate, resetDebate,
    startCompare, applyCompareEvent, finishCompare,
  } = useEchoStore();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [debateOpen, setDebateOpen] = useState(false);
  const [mode, setMode] = useState('single');
  const [authOpen, setAuthOpen] = useState(false);
  const [meta, setMeta] = useState({ authed: false, clerk: false, userId: null, user: null, stats: { futures: 0, active: 0, hours: 0 } });

  // Load /api/me on mount + on auth changes
  const loadMe = useCallback(async () => {
    try {
      const r = await fetch('/api/me');
      if (r.ok) {
        const d = await r.json();
        setMeta((m) => ({ ...m, ...d }));
      }
    } catch (_) {}
  }, []);

  // Hook into Clerk's useUser when enabled, so we can show real user name/avatar
  useEffect(() => {
    loadMe();
    let mod;
    let unsub;
    (async () => {
      if (!meta.clerk) return;
      try {
        mod = await import('@clerk/nextjs');
        // Poll the user (lightweight) since we can't use hooks inside a non-component
        const tick = async () => {
          try {
            const u = await mod.Clerk?.user;
            setMeta((m) => ({ ...m, user: u || null }));
          } catch (_) {}
        };
        tick();
        unsub = setInterval(tick, 4000);
      } catch (_) {}
    })();
    return () => { if (unsub) clearInterval(unsub); };
  }, [loadMe, meta.clerk]);

  const isAuthed = !!meta.authed;
  const clerkEnabled = !!meta.clerk;

  const loadHistory = useCallback(async () => {
    try { const r = await fetch('/api/simulations'); if (r.ok) setSimulations(await r.json()); } catch (e) {}
  }, [setSimulations]);
  useEffect(() => { loadHistory(); loadMe(); }, [loadHistory, loadMe, isAuthed]);

  // Generic NDJSON line reader
  async function readNDJSON(res, onEvent) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const ln of lines) {
        const t = ln.trim();
        if (!t) continue;
        onEvent(JSON.parse(t));
      }
    }
    if (buf.trim()) onEvent(JSON.parse(buf));
  }

  const runSimulation = async (scenario, context) => {
    startStream();
    const tId = toast.loading('Streaming alternate futures...', { description: 'Skeleton → parallel branch detailing' });
    try {
      const res = await fetch('/api/simulate-stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario, context }) });
      if (!res.ok || !res.body) throw new Error('stream failed');
      let completed = false;
      await readNDJSON(res, (evt) => {
        if (evt.type === 'meta') applyMeta(evt.data);
        else if (evt.type === 'skeleton') applySkeleton(evt.data.branches);
        else if (evt.type === 'branch') applyBranch(evt.data);
        else if (evt.type === 'done') {
          completed = true;
          finishStream(evt.data?.id);
        }
        else if (evt.type === 'error') throw new Error(evt.message);
      });
      if (!completed) throw new Error('Simulation stream ended before completion');
      toast.success('All branches detailed.', { id: tId, description: '5 futures generated in parallel' });
      loadHistory();
    } catch (e) {
      failStream(e.message);
      toast.error('Simulation failed', { id: tId, description: e.message });
    }
  };

  const runCompare = async (a, b) => {
    startCompare();
    applyCompareEvent({ type: 'meta', side: 'A', scenario: a, data: { scenario: a, userInput: a } });
    applyCompareEvent({ type: 'meta', side: 'B', scenario: b, data: { scenario: b, userInput: b } });
    const tId = toast.loading('Running head-to-head simulation...', { description: 'Streaming both decisions in parallel' });
    try {
      const res = await fetch('/api/compare-stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decisionA: a, decisionB: b }) });
      if (!res.ok || !res.body) throw new Error('stream failed');
      await readNDJSON(res, (evt) => {
        if (['meta', 'skeleton', 'branch', 'side-done', 'delta'].includes(evt.type)) applyCompareEvent(evt);
        else if (evt.type === 'error') throw new Error(evt.message);
      });
      finishCompare();
      toast.success('Head-to-head complete', { id: tId, description: 'Delta analysis ready' });
      loadHistory();
    } catch (e) {
      finishCompare();
      toast.error('Comparison failed', { id: tId, description: e.message });
    }
  };

  const runDebate = async () => {
    if (!currentSimulation || !selectedBranchId) return;
    setDebateOpen(true); setIsDebating(true); resetDebate();
    try {
      // For guest sims (not persisted), include the full simulation payload so the API can debate without DB lookup.
      const payload = isAuthed && currentSimulation?.id
        ? { simulationId: currentSimulation.id, branchId: selectedBranchId }
        : { simulationId: currentSimulation.id || 'guest', branchId: selectedBranchId, simulation: currentSimulation };
      const res = await fetch('/api/debate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok || !res.body) throw new Error('debate stream failed');
      const reader = res.body.getReader(); const decoder = new TextDecoder();
      while (true) { const { value, done } = await reader.read(); if (done) break; appendDebate(decoder.decode(value, { stream: true })); }
    } catch (e) { toast.error('Debate failed', { description: e.message }); }
    finally { setIsDebating(false); }
  };

  const onDeleteHistory = async (id) => {
    await fetch(`/api/simulations/${id}`, { method: 'DELETE' });
    loadHistory();
    if (currentSimulation?.id === id) resetCurrent();
    toast.success('Deleted');
  };
  const onSelectHistory = (s) => { setCurrent(s); setHistoryOpen(false); setMode('single'); };
  const onNew = () => { resetCurrent(); setHistoryOpen(false); };

  const branch = currentSimulation && (currentSimulation.branches || []).find((b) => b.id === selectedBranchId);

  const composing = (view === 'compose') || (!currentSimulation && !comparison);

  return (
    <div className="min-h-screen relative">
      <TopBar
        onOpenHistory={() => setHistoryOpen(true)}
        onNew={onNew}
        mode={mode}
        setMode={(m) => { setMode(m); resetCurrent(); }}
        isAuthed={isAuthed}
        user={meta.user}
        stats={meta.stats}
        onSignIn={() => setAuthOpen(true)}
        onSignOut={async () => {
          if (clerkEnabled) {
            try { const m = await import('@clerk/nextjs'); await m.Clerk?.signOut?.(); } catch (_) {}
          }
          loadMe();
          toast.success('Signed out');
        }}
        clerkEnabled={clerkEnabled}
        isStreaming={isSimulating || isComparing}
      />
      {(currentSimulation || comparison) && (
        <SystemBar simulation={currentSimulation || comparison?.simA} streamPhase={streamPhase} isStreaming={isSimulating || isComparing} />
      )}
      {!isAuthed && (currentSimulation || comparison) && (
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 pt-3">
          <div className="rounded-lg p-2.5 border border-[#00D9FF]/30 bg-[#00D9FF]/5 text-[11px] flex items-center gap-2 flex-wrap">
            <Lock className="w-3.5 h-3.5 text-[#00D9FF]" />
            <span className="text-foreground/85">Guest session · simulations live only in this tab. </span>
            <button onClick={() => setAuthOpen(true)} className="text-[#00D9FF] hover:underline font-semibold">Sign in to persist history, save reports, and unlock AI memory →</button>
          </div>
        </div>
      )}
      <HistorySidebar open={historyOpen} onOpenChange={setHistoryOpen} history={simulations} currentId={currentSimulation?.id} onSelect={onSelectHistory} onDelete={onDeleteHistory} onNew={onNew} />

      <AnimatePresence mode="wait">
        {composing && mode === 'single' && (
          <motion.div key="compose-single" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <ComposeSingle onRun={runSimulation} isRunning={isSimulating} />
          </motion.div>
        )}
        {composing && mode === 'compare' && (
          <motion.div key="compose-compare" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <ComposeCompare onRun={runCompare} isRunning={isComparing} />
          </motion.div>
        )}
        {!composing && view === 'timeline' && currentSimulation && (
          <motion.div key="timeline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <SimulationView simulation={currentSimulation} onBack={onNew} onDebate={runDebate} isDebating={isDebating} selectedBranchId={selectedBranchId} onSelectBranch={setSelectedBranch} streamPhase={streamPhase} />
          </motion.div>
        )}
        {!composing && view === 'compare' && comparison && (
          <motion.div key="comparev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <CompareView comparison={comparison} status={compareStatus} onBack={onNew} />
          </motion.div>
        )}
      </AnimatePresence>

      <DebatePanel open={debateOpen} onClose={() => setDebateOpen(false)} text={debateText} isStreaming={isDebating} branch={branch} />
      <AuthModal open={authOpen} onClose={() => { setAuthOpen(false); loadMe(); }} clerkEnabled={clerkEnabled} />
    </div>
  );
}

export default App;
