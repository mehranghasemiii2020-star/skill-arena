<<<<<<< HEAD
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface IntegrityStats {
  tabSwitchCount: number;
  totalAwaySeconds: number;
  pasteEventsCount: number;
  maxPastedChars: number;
}

export function useIntegrityTracker(
  enabled: boolean,
  initialStats?: Partial<IntegrityStats>
) {
  const [stats, setStats] = useState<IntegrityStats>({
    tabSwitchCount: initialStats?.tabSwitchCount ?? 0,
    totalAwaySeconds: initialStats?.totalAwaySeconds ?? 0,
    pasteEventsCount: initialStats?.pasteEventsCount ?? 0,
    maxPastedChars: initialStats?.maxPastedChars ?? 0,
  });

  const awaySinceRef = useRef<number | null>(null);
  const statsRef = useRef<IntegrityStats>(stats);
  statsRef.current = stats;

  const markAwayStart = useCallback(() => {
    if (!enabled) return;
    if (awaySinceRef.current === null) {
      awaySinceRef.current = Date.now();
      setStats((prev) => ({
        ...prev,
        tabSwitchCount: prev.tabSwitchCount + 1,
      }));
    }
  }, [enabled]);

  const markAwayEnd = useCallback(() => {
    if (awaySinceRef.current !== null) {
      const elapsedSec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
      awaySinceRef.current = null;
      if (elapsedSec > 0) {
        setStats((prev) => ({
          ...prev,
          totalAwaySeconds: prev.totalAwaySeconds + elapsedSec,
        }));
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markAwayStart();
      } else {
        markAwayEnd();
      }
    };

    const handleWindowBlur = () => {
      markAwayStart();
    };

    const handleWindowFocus = () => {
      markAwayEnd();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [enabled, markAwayEnd, markAwayStart]);

  const handlePasteCapture = useCallback(
    (e: React.ClipboardEvent<HTMLElement>) => {
      if (!enabled) return;
      const pastedText = e.clipboardData?.getData('text') ?? '';
      const len = pastedText.length;

      setStats((prev) => ({
        ...prev,
        pasteEventsCount: prev.pasteEventsCount + 1,
        maxPastedChars: Math.max(prev.maxPastedChars, len),
      }));
    },
    [enabled]
  );

  const getCurrentStatsSnapshot = useCallback((): IntegrityStats => {
    let extraAwaySec = 0;
    if (awaySinceRef.current !== null) {
      extraAwaySec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
    }
    return {
      ...statsRef.current,
      totalAwaySeconds: statsRef.current.totalAwaySeconds + extraAwaySec,
    };
  }, []);

  return {
    stats,
    handlePasteCapture,
    getCurrentStatsSnapshot,
  };
=======
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface IntegrityStats {
  tabSwitchCount: number;
  totalAwaySeconds: number;
  pasteEventsCount: number;
  maxPastedChars: number;
}

export function useIntegrityTracker(
  enabled: boolean,
  initialStats?: Partial<IntegrityStats>
) {
  const [stats, setStats] = useState<IntegrityStats>({
    tabSwitchCount: initialStats?.tabSwitchCount ?? 0,
    totalAwaySeconds: initialStats?.totalAwaySeconds ?? 0,
    pasteEventsCount: initialStats?.pasteEventsCount ?? 0,
    maxPastedChars: initialStats?.maxPastedChars ?? 0,
  });

  const awaySinceRef = useRef<number | null>(null);
  const statsRef = useRef<IntegrityStats>(stats);
  statsRef.current = stats;

  const markAwayStart = useCallback(() => {
    if (!enabled) return;
    if (awaySinceRef.current === null) {
      awaySinceRef.current = Date.now();
      setStats((prev) => ({
        ...prev,
        tabSwitchCount: prev.tabSwitchCount + 1,
      }));
    }
  }, [enabled]);

  const markAwayEnd = useCallback(() => {
    if (awaySinceRef.current !== null) {
      const elapsedSec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
      awaySinceRef.current = null;
      if (elapsedSec > 0) {
        setStats((prev) => ({
          ...prev,
          totalAwaySeconds: prev.totalAwaySeconds + elapsedSec,
        }));
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markAwayStart();
      } else {
        markAwayEnd();
      }
    };

    const handleWindowBlur = () => {
      markAwayStart();
    };

    const handleWindowFocus = () => {
      markAwayEnd();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [enabled, markAwayEnd, markAwayStart]);

  const handlePasteCapture = useCallback(
    (e: React.ClipboardEvent<HTMLElement>) => {
      if (!enabled) return;
      const pastedText = e.clipboardData?.getData('text') ?? '';
      const len = pastedText.length;

      setStats((prev) => ({
        ...prev,
        pasteEventsCount: prev.pasteEventsCount + 1,
        maxPastedChars: Math.max(prev.maxPastedChars, len),
      }));
    },
    [enabled]
  );

  const getCurrentStatsSnapshot = useCallback((): IntegrityStats => {
    let extraAwaySec = 0;
    if (awaySinceRef.current !== null) {
      extraAwaySec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
    }
    return {
      ...statsRef.current,
      totalAwaySeconds: statsRef.current.totalAwaySeconds + extraAwaySec,
    };
  }, []);

  return {
    stats,
    handlePasteCapture,
    getCurrentStatsSnapshot,
  };
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}