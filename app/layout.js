import './globals.css';
import { Providers } from './providers';
import { Toaster } from 'sonner';
import AmbientBackground from '@/components/echoforge/AmbientBackground';

export const metadata = {
  title: 'EchoForge AI — Decision Intelligence Operating System',
  description: 'AI-powered alternate reality simulation engine for founders, CTOs and product leaders.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function Shell({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
      </head>
      <body className="bg-background text-foreground antialiased">
        <AmbientBackground />
        <Providers>{children}</Providers>
        <Toaster theme="dark" position="bottom-right" richColors />
      </body>
    </html>
  );
}

export default function RootLayout({ children }) {
  if (hasClerk) {
    // Lazy import only when keys exist to avoid Clerk evaluating env at build time without config.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { ClerkProvider } = require('@clerk/nextjs');
    return (
      <ClerkProvider
        appearance={{
          variables: {
            colorPrimary: '#00D9FF',
            colorBackground: '#0B1020',
            colorText: '#F8FAFC',
            colorInputBackground: 'rgba(255,255,255,0.04)',
            colorInputText: '#F8FAFC',
            borderRadius: '0.625rem',
          },
        }}
      >
        <Shell>{children}</Shell>
      </ClerkProvider>
    );
  }
  return <Shell>{children}</Shell>;
}
