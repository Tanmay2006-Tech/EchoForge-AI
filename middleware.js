// Conditional Clerk middleware: enabled only when keys are configured.
import { NextResponse } from 'next/server';

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;

let clerkMw = null;
try {
  if (hasClerk) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { clerkMiddleware } = require('@clerk/nextjs/server');
    clerkMw = clerkMiddleware();
  }
} catch (_) {
  clerkMw = null;
}

export default function middleware(req) {
  if (clerkMw) return clerkMw(req);
  return NextResponse.next();
}

export const config = {
  // Run on all routes except static files and Next internals
  matcher: ['/((?!_next|.*\\..*).*)', '/(api|trpc)(.*)'],
};
