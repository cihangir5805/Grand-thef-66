export async function lockLandscapeAndFullscreen(): Promise<boolean> {
  try {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && docEl.requestFullscreen) {
      await docEl.requestFullscreen().catch(() => {});
    }
  } catch {
    // Fullscreen unsupported or blocked
  }

  try {
    const ori = screen.orientation as unknown as {
      lock?: (orientation: string) => Promise<void>;
    };
    if (ori && typeof ori.lock === 'function') {
      await ori.lock('landscape');
      return true;
    }
  } catch {
    // Orientation lock unsupported in current browser context
  }
  return false;
}

export function isPortraitMobile(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.innerHeight <= window.innerWidth) return false;
  const hasTouch =
    'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  return window.innerWidth < 960 || hasTouch;
}

