import { useState, useEffect, useMemo } from 'react';
import { NeuropathyZonePoint } from '@/lib/types';

type AnimationPhase = 'reveal' | 'clear' | 'whole' | 'overlay';

interface AnimationState {
  animationPhase: AnimationPhase;
  revealIndex: number;
  overlayIndex: number;
  activeZoneId: string | null;
  auraReady: boolean;
}

const ANIMATION_TIMING = {
  STEP_BASE_MS: 280,
  TOTAL_REVEAL_MS: 3000,
  LAST_ZONE_HOLD_MS: 1200,
  CLEAR_DELAY_MS: 500,
  WHOLE_DISPLAY_MS: 1800,
  OVERLAY_COMPLETE_HOLD_MS: 1200,
  AURA_FADE_IN_MS: 1400,
} as const;

export function useNeuropathyAnimation(zones: NeuropathyZonePoint[], debugZoneId?: string | null) {
  const [revealIndex, setRevealIndex] = useState(0);
  const [animationPhase, setAnimationPhase] = useState<AnimationPhase>('reveal');
  const [overlayIndex, setOverlayIndex] = useState(0);
  const [auraReady, setAuraReady] = useState(false);

  // Extract reveal order from zones
  const revealOrder = useMemo(() => {
    return zones
      .map(z => z.zone)
      .filter((zone): zone is string => zone !== undefined)
      .filter((zone, index, arr) => arr.indexOf(zone) === index) // unique zones
      .filter(zone => zone !== 'whole_body'); // exclude whole body from animation
  }, [zones]);

  const stepMs = Math.max(ANIMATION_TIMING.STEP_BASE_MS,
    Math.floor(ANIMATION_TIMING.TOTAL_REVEAL_MS / Math.max(1, revealOrder.length)));

  // Update animated zone when animation changes to show tooltip during animation
  // Note: This effect is defined after sortedZones is declared

  const activeZoneId = useMemo(() => {
    if (animationPhase === 'reveal' && revealIndex > 0 && revealOrder.length > 0) {
      return revealOrder[Math.min(revealIndex - 1, revealOrder.length - 1)];
    } else if (animationPhase === 'overlay' && overlayIndex > 0 && revealOrder.length > 0) {
      return revealOrder[Math.min(overlayIndex - 1, revealOrder.length - 1)];
    } else if (animationPhase === 'whole') {
      return 'whole_body';
    }
    return null;
  }, [animationPhase, revealIndex, revealOrder, overlayIndex]);

  useEffect(() => {
    if (revealOrder.length === 0) return;
    setRevealIndex(0);
    setOverlayIndex(0);
    setAnimationPhase('reveal');
  }, [zones, revealOrder.length]);

  // Animation effect: reveal -> clear -> whole -> overlay -> loop
  useEffect(() => {
    if (revealOrder.length === 0) return;

    if (animationPhase === 'reveal') {
      if (revealIndex >= revealOrder.length) {
        const holdTimer = setTimeout(() => setAnimationPhase('clear'), ANIMATION_TIMING.LAST_ZONE_HOLD_MS);
        return () => clearTimeout(holdTimer);
      }
      const timer = setTimeout(() => setRevealIndex((prev) => prev + 1), stepMs);
      return () => clearTimeout(timer);
    }

    if (animationPhase === 'clear') {
      const timer = setTimeout(() => setAnimationPhase('whole'), ANIMATION_TIMING.CLEAR_DELAY_MS);
      return () => clearTimeout(timer);
    }

    if (animationPhase === 'whole') {
      const timer = setTimeout(() => {
        setOverlayIndex(0);
        setAnimationPhase('overlay');
      }, ANIMATION_TIMING.WHOLE_DISPLAY_MS);
      return () => clearTimeout(timer);
    }

    if (animationPhase === 'overlay') {
      if (overlayIndex >= revealOrder.length) {
        const resetTimer = setTimeout(() => {
          setRevealIndex(0);
          setOverlayIndex(0);
          setAnimationPhase('reveal');
        }, ANIMATION_TIMING.OVERLAY_COMPLETE_HOLD_MS);
        return () => clearTimeout(resetTimer);
      }
      const timer = setTimeout(() => setOverlayIndex((prev) => prev + 1), stepMs);
      return () => clearTimeout(timer);
    }

    return;
  }, [animationPhase, revealIndex, revealOrder.length, stepMs, overlayIndex]);

  // Handle aura effects
  useEffect(() => {
    if (animationPhase === 'whole') {
      setAuraReady(false);
      const timer = setTimeout(() => setAuraReady(true), ANIMATION_TIMING.AURA_FADE_IN_MS);
      return () => clearTimeout(timer);
    }

    if (animationPhase === 'overlay') {
      setAuraReady(true);
      return;
    }

    setAuraReady(false);
  }, [animationPhase]);

  return {
    animationPhase,
    revealIndex,
    overlayIndex,
    activeZoneId,
    auraReady,
    revealOrder,
    setRevealIndex,
    setAnimationPhase,
    setOverlayIndex,
  };
}
