'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Brain, Activity, GitBranch, Users, Target, Layers, Sparkles, Radio } from 'lucide-react';

const MSGS = [
  { icon: Cpu, text: 'Calibrating risk engine', color: '#00D9FF' },
  { icon: Brain, text: 'Modeling investor sentiment', color: '#7C3AED' },
  { icon: Activity, text: 'Computing execution volatility', color: '#FF5A7A' },
  { icon: GitBranch, text: 'Generating alternate timelines', color: '#00D9FF' },
  { icon: Users, text: 'Multi-agent consensus stabilizing', color: '#7C3AED' },
  { icon: Target, text: 'Forecasting Q3 inflection points', color: '#22C55E' },
  { icon: Layers, text: 'Tracing second-order effects', color: '#a78bfa' },
  { icon: Sparkles, text: 'Cross-referencing market comps', color: '#00D9FF' },
  { icon: Radio, text: 'Decision intelligence engine online', color: '#22C55E' },
];

export default function AIStatusTicker({ active = false, compact = false }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setI((v) => (v + 1) % MSGS.length), 1800);
    return () => clearInterval(t);
  }, [active]);
  if (!active) return null;
  const m = MSGS[i];
  const Icon = m.icon;
  return (
    <div className={`inline-flex items-center gap-2 rounded-full glass border border-white/10 ${compact ? 'px-2.5 py-1' : 'px-3 py-1.5'}`}>
      <span className="relative inline-flex h-2 w-2">
        <span className="animate-ping absolute inset-0 rounded-full opacity-75" style={{ background: m.color }} />
        <span className="relative rounded-full h-2 w-2" style={{ background: m.color, boxShadow: `0 0 10px ${m.color}` }} />
      </span>
      <AnimatePresence mode="wait">
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35 }}
          className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide"
          style={{ color: m.color }}
        >
          <Icon className="w-3 h-3" />
          {m.text}
          <span className="opacity-50">…</span>
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
