import { useEffect, useState } from "react";

const WORDS = [
  "Reading the changes",
  "Comparing with before",
  "Checking the numbers",
  "Rewriting",
  "Polishing",
];
const INTERVAL_MS = 1500;

// A loading animation for refresh: it is one model call, so there are no real steps to show.
export function useRotatingWord(active: boolean): string {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setIndex((current) => Math.min(current + 1, WORDS.length - 1)),
      INTERVAL_MS,
    );
    return () => {
      clearInterval(timer);
      setIndex(0);
    };
  }, [active]);
  return WORDS[index];
}
