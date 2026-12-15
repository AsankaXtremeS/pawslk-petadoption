import { FaPaw as PawPrint } from 'react-icons/fa';

/**
 * Full-screen loading screen for React Suspense (auth pages). CSS-only
 * animation, so it doesn't pull framer-motion into the first page load.
 */
export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 min-h-screen w-full flex flex-col items-center justify-center bg-background z-[100]">
      <div className="text-primary mb-4 motion-safe:animate-paw-pulse">
        <PawPrint size={64} />
      </div>
      <p className="text-muted-foreground font-medium motion-safe:animate-pulse">
        Loading Paws...
      </p>
    </div>
  );
}

/**
 * In-page placeholder while a page chunk loads: keeps the header on screen.
 * Full viewport height so the footer stays below the fold and doesn't jump
 * when the page arrives (that jump was counted as layout shift / CLS).
 */
export function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[100dvh]" role="status" aria-label="Loading">
      <PawPrint className="h-10 w-10 text-primary/40 motion-safe:animate-pulse" />
    </div>
  );
}
