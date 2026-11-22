"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const subscribeNever = () => () => {};

// Reads false on the server and during hydration, so the first client render matches the HTML.
export function useHydrated() {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

export type Frame<S> = { scene: S; ms: number };

export function useDemo<S>(
  buildFrames: (reduced: boolean) => Frame<S>[],
  stageRef: RefObject<HTMLElement | null>,
) {
  const reduced = usePrefersReducedMotion();
  const [framesByMotion] = useState(() => ({
    animated: buildFrames(false),
    reduced: buildFrames(true),
  }));
  const frames = reduced ? framesByMotion.reduced : framesByMotion.animated;

  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const playing = userPlaying ?? !reduced;
  const [tick, setTick] = useState(0);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.35 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const frameIndex = tick % frames.length;
  const running = playing && inView && tabVisible;
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setTimeout(
      () => setTick((t) => t + 1),
      frames[frameIndex].ms,
    );
    return () => window.clearTimeout(timer.current);
  }, [running, frameIndex, frames]);

  return {
    scene: frames[frameIndex].scene,
    loopCount: Math.floor(tick / frames.length),
    playing,
    reduced,
    toggle: () => setUserPlaying(!playing),
  };
}

export function useCursorTargets<K extends string>(
  stageRef: RefObject<HTMLElement | null>,
) {
  const targets = useRef(new Map<K, HTMLElement>());
  const [layoutVersion, setLayoutVersion] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => setLayoutVersion((v) => v + 1));
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  const targetRef = (key: K) => (node: HTMLElement | null) => {
    if (node) targets.current.set(key, node);
    else targets.current.delete(key);
  };

  const pointOf = (key: K, xFraction = 0.5, yFraction = 0.5) => {
    const target = targets.current.get(key);
    const stage = stageRef.current;
    if (!target || !stage) return null;
    const targetBox = target.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    return {
      x: targetBox.left - stageBox.left + targetBox.width * xFraction,
      y: targetBox.top - stageBox.top + targetBox.height * yFraction,
    };
  };

  return { targetRef, pointOf, layoutVersion };
}
