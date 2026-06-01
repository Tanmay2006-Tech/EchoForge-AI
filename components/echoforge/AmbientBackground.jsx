'use client';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

export default function AmbientBackground() {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 50, damping: 25 });
  const sy = useSpring(my, { stiffness: 50, damping: 25 });
  // glow follower
  const glowX = useTransform(sx, [0, 1], ['0%', '100%']);
  const glowY = useTransform(sy, [0, 1], ['0%', '100%']);
  // parallax for orbs
  const ox1 = useTransform(sx, [0, 1], [-20, 20]);
  const oy1 = useTransform(sy, [0, 1], [-20, 20]);
  const ox2 = useTransform(sx, [0, 1], [25, -25]);
  const oy2 = useTransform(sy, [0, 1], [25, -25]);

  useEffect(() => {
    const onMove = (e) => {
      mx.set(e.clientX / window.innerWidth);
      my.set(e.clientY / window.innerHeight);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [mx, my]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* base */}
      <div className="absolute inset-0" style={{ background: '#050816' }} />
      {/* atmospheric orbs */}
      <motion.div style={{ x: ox1, y: oy1 }} className="absolute top-[8%] left-[12%] w-[640px] h-[640px] rounded-full blur-[140px] opacity-60"
        animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="w-full h-full rounded-full" style={{ background: 'radial-gradient(circle, #00D9FF 0%, transparent 70%)' }} />
      </motion.div>
      <motion.div style={{ x: ox2, y: oy2 }} className="absolute bottom-[6%] right-[10%] w-[560px] h-[560px] rounded-full blur-[140px] opacity-60"
        animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 1 }}>
        <div className="w-full h-full rounded-full" style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }} />
      </motion.div>
      <motion.div style={{ x: ox1, y: oy2 }} className="absolute top-[42%] right-[30%] w-[360px] h-[360px] rounded-full blur-[120px] opacity-40"
        animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }}>
        <div className="w-full h-full rounded-full" style={{ background: 'radial-gradient(circle, #FF5A7A 0%, transparent 70%)' }} />
      </motion.div>

      {/* mouse-reactive radial light */}
      <motion.div
        className="absolute inset-0 mix-blend-screen opacity-70"
        style={{
          background: useTransform([glowX, glowY], ([x, y]) => `radial-gradient(600px circle at ${x} ${y}, rgba(0, 217, 255, 0.10), transparent 55%)`),
        }}
      />

      {/* grid overlay */}
      <div className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,217,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(0,217,255,0.10) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
        }}
      />

      {/* noise texture (SVG inline) */}
      <div className="absolute inset-0 opacity-[0.06] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.6'/></svg>\")" }}
      />

      {/* vignette */}
      <div className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 40%, rgba(5,8,22,0.85) 100%)' }}
      />
    </div>
  );
}
