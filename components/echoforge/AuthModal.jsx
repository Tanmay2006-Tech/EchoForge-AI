'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Shield, Zap, Lock, Mail, ChevronRight, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AuthModal({ open, onClose, clerkEnabled }) {
  const [mode, setMode] = useState('signin');
  const [ClerkSignIn, setClerkSignIn] = useState(null);
  const [ClerkSignUp, setClerkSignUp] = useState(null);
  useEffect(() => {
    if (!clerkEnabled || !open) return;
    import('@clerk/nextjs').then((m) => { setClerkSignIn(() => m.SignIn); setClerkSignUp(() => m.SignUp); }).catch(() => {});
  }, [open, clerkEnabled]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          {/* backdrop */}
          <motion.div className="absolute inset-0 bg-[#050816]/85 backdrop-blur-2xl" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          {/* sparkles backdrop accents */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.4, 0.6, 0.4] }} transition={{ duration: 6, repeat: Infinity }}
              className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full blur-[100px]" style={{ background: 'radial-gradient(circle, #00D9FF 0%, transparent 70%)' }} />
            <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }} transition={{ duration: 7, repeat: Infinity, delay: 1 }}
              className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full blur-[100px]" style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }} />
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            className="relative w-full max-w-md"
          >
            <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-[#00D9FF]/40 via-[#7C3AED]/40 to-transparent blur-md opacity-70" />
            <div className="relative glass-strong rounded-2xl border border-white/10 overflow-hidden">
              <button onClick={onClose} className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition">
                <X className="w-4 h-4" />
              </button>
              <div className="px-6 pt-6 pb-4">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#050816] flex items-center justify-center shadow-lg shadow-cyan-500/30 ring-1 ring-white/10">
                    <img src="/favicon.png" alt="EchoForge AI logo" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[#00D9FF]">Workspace access</div>
                    <div className="text-base font-bold">{mode === 'signin' ? 'Sign in to EchoForge' : 'Create your workspace'}</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[{ Icon: Zap, t: 'Persist futures' }, { Icon: Lock, t: 'AI memory' }, { Icon: Shield, t: 'Save reports' }].map(({ Icon, t }, i) => (
                    <div key={i} className="rounded-lg p-2 bg-white/5 border border-white/5 text-center">
                      <Icon className="w-3.5 h-3.5 mx-auto text-[#00D9FF] mb-1" />
                      <div className="text-[10px] text-foreground/80">{t}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 pb-6">
                {clerkEnabled ? (
                  <div className="clerk-shell rounded-xl overflow-hidden bg-[#0B1020] border border-white/5">
                    {mode === 'signin' && ClerkSignIn && (
                      <ClerkSignIn appearance={{
                        baseTheme: undefined,
                        variables: { colorPrimary: '#00D9FF', colorBackground: 'transparent', colorText: '#F8FAFC', colorInputBackground: 'rgba(255,255,255,0.04)', colorInputText: '#F8FAFC', borderRadius: '0.625rem' },
                        elements: { rootBox: 'w-full', card: 'shadow-none bg-transparent w-full', headerTitle: 'hidden', headerSubtitle: 'hidden', socialButtonsBlockButton: 'bg-white/5 border border-white/10 hover:bg-white/10 text-foreground' },
                      }} routing="hash" />
                    )}
                    {mode === 'signup' && ClerkSignUp && (
                      <ClerkSignUp appearance={{
                        variables: { colorPrimary: '#00D9FF', colorBackground: 'transparent', colorText: '#F8FAFC', colorInputBackground: 'rgba(255,255,255,0.04)', colorInputText: '#F8FAFC', borderRadius: '0.625rem' },
                        elements: { rootBox: 'w-full', card: 'shadow-none bg-transparent w-full', headerTitle: 'hidden', headerSubtitle: 'hidden' },
                      }} routing="hash" />
                    )}
                    {(!ClerkSignIn || !ClerkSignUp) && (
                      <div className="p-6 text-center text-xs text-muted-foreground">Loading secure session…</div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl p-4 border border-[#FF5A7A]/30 bg-[#FF5A7A]/5 text-sm">
                    <div className="flex items-center gap-2 text-[#FF5A7A] font-semibold mb-1"><Lock className="w-4 h-4" />Authentication offline</div>
                    <div className="text-foreground/80 text-xs leading-relaxed">
                      Clerk keys are not yet wired to this environment. Add <code className="text-[#00D9FF]">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code className="text-[#00D9FF]">CLERK_SECRET_KEY</code> in your Vercel environment, redeploy, and authenticated workspaces will activate automatically.
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <a href="https://dashboard.clerk.com" target="_blank" rel="noopener noreferrer" className="text-xs flex items-center justify-between gap-1 rounded-lg px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 transition">
                        Open Clerk dashboard <ChevronRight className="w-3 h-3" />
                      </a>
                      <button onClick={onClose} className="text-xs rounded-lg px-3 py-2 bg-[#00D9FF]/10 hover:bg-[#00D9FF]/20 border border-[#00D9FF]/40 text-[#00D9FF]">
                        Continue as guest
                      </button>
                    </div>
                  </div>
                )}
                <div className="mt-4 text-center text-[11px] text-muted-foreground">
                  {mode === 'signin' ? (
                    <button onClick={() => setMode('signup')} className="hover:text-foreground">Need an account? <span className="text-[#00D9FF]">Create workspace</span></button>
                  ) : (
                    <button onClick={() => setMode('signin')} className="hover:text-foreground">Already in? <span className="text-[#00D9FF]">Sign in</span></button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
