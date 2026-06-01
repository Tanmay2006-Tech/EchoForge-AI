// Server-side auth helper. Returns userId if Clerk is configured and the
// request is authenticated; otherwise null (guest mode).

export const CLERK_ENABLED = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

export async function getServerUserId() {
  if (!CLERK_ENABLED) return null;
  try {
    const mod = await import('@clerk/nextjs/server');
    const a = mod.auth();
    // auth() may be a thenable in newer Clerk versions
    const resolved = a && typeof a.then === 'function' ? await a : a;
    return resolved?.userId || null;
  } catch (_) {
    return null;
  }
}
