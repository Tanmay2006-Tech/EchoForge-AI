'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, User as UserIcon, LogOut, Settings, Sparkles, Clock, Activity, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

function Initials({ name }) {
  const initials = (name || 'Guest').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-[#00D9FF] to-[#7C3AED] flex items-center justify-center text-[10px] font-bold text-[#050816] shadow-lg shadow-cyan-500/30">
      {initials}
      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-[#050816]" />
    </div>
  );
}

export default function WorkspaceMenu({ isAuthed, user, stats, onSignIn, onSignOut, clerkEnabled }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = (e) => { if (!e.target.closest('.workspace-pop')) setOpen(false); };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const displayName = isAuthed ? (user?.firstName || user?.username || 'You') : 'Guest';
  const wsName = isAuthed ? `${displayName}’s Workspace` : 'Guest Session';

  return (
    <div className="relative workspace-pop">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-white/5 transition border border-transparent hover:border-white/10"
      >
        <Initials name={displayName} />
        <div className="hidden md:block text-left">
          <div className="text-[11px] font-semibold leading-none">{wsName}</div>
          <div className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">{isAuthed ? 'Authenticated' : 'Ephemeral session'}</div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-[calc(100%+8px)] w-72 glass-strong rounded-xl border border-white/10 shadow-2xl shadow-cyan-500/10 p-3 z-50"
          >
            <div className="flex items-center gap-3 p-2">
              <Initials name={displayName} />
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{wsName}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-widest">{isAuthed ? user?.primaryEmailAddress?.emailAddress || 'workspace' : 'ephemeral · in-memory'}</div>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <div className="rounded-lg p-2 bg-white/5 border border-white/5">
                <div className="text-[9px] uppercase tracking-widest text-muted-foreground flex items-center gap-1"><Sparkles className="w-2.5 h-2.5" />Futures</div>
                <div className="text-base font-bold text-[#00D9FF]">{stats?.futures ?? 0}</div>
              </div>
              <div className="rounded-lg p-2 bg-white/5 border border-white/5">
                <div className="text-[9px] uppercase tracking-widest text-muted-foreground flex items-center gap-1"><Activity className="w-2.5 h-2.5" />Active</div>
                <div className="text-base font-bold text-[#7C3AED]">{stats?.active ?? 0}</div>
              </div>
              <div className="rounded-lg p-2 bg-white/5 border border-white/5">
                <div className="text-[9px] uppercase tracking-widest text-muted-foreground flex items-center gap-1"><Clock className="w-2.5 h-2.5" />Saved h</div>
                <div className="text-base font-bold text-[#22C55E]">{stats?.hours ?? 0}</div>
              </div>
            </div>
            {!isAuthed && (
              <div className="mt-3 rounded-lg p-2.5 border border-[#00D9FF]/30 bg-[#00D9FF]/5 text-[11px] text-foreground/85 leading-relaxed">
                <Lock className="w-3 h-3 inline mr-1 text-[#00D9FF]" />
                Guest mode — simulations exist only in this session. Sign in to persist history, save reports, and enable AI memory.
              </div>
            )}
            <div className="mt-3 space-y-1">
              {isAuthed ? (
                <>
                  <button className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-white/5 text-xs text-foreground/85"><Settings className="w-3.5 h-3.5" />Settings</button>
                  <button onClick={onSignOut} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[#FF5A7A]/10 text-xs text-[#FF5A7A]"><LogOut className="w-3.5 h-3.5" />Sign out</button>
                </>
              ) : (
                <Button onClick={() => { onSignIn(); setOpen(false); }} className="w-full bg-gradient-to-r from-[#00D9FF] to-[#7C3AED] hover:opacity-95 text-[#050816] font-bold text-xs">
                  <UserIcon className="w-3.5 h-3.5 mr-1.5" />{clerkEnabled ? 'Sign in to EchoForge' : 'Auth setup required'}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
