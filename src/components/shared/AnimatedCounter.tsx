"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

export default function AnimatedCounter({ 
  value, 
  duration = 1800 
}: { 
  value: string; 
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const [count, setCount] = useState(0);

  const cleanVal = typeof value === 'string' ? value.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim() : String(value || '');
  const numberMatch = cleanVal.match(/[\d.]+/);
  const number = numberMatch ? parseFloat(numberMatch[0]) : 0;
  const suffix = cleanVal.replace(/[\d.]+/, "");

  useEffect(() => {
    if (isInView && number > 0) {
      let startTimestamp: number | null = null;
      let animationFrameId: number;

      const step = (timestamp: number) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const elapsed = timestamp - startTimestamp;
        const progress = Math.min(elapsed / duration, 1);
        
        // Smooth easeOutCubic
        const ease = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(ease * number));

        if (progress < 1) {
          animationFrameId = window.requestAnimationFrame(step);
        } else {
          setCount(number);
        }
      };

      animationFrameId = window.requestAnimationFrame(step);

      return () => {
        if (animationFrameId) {
          window.cancelAnimationFrame(animationFrameId);
        }
      };
    }
  }, [isInView, number, duration]);

  return (
    <span ref={ref} className="inline-block tabular-nums">
      {count}
      {suffix}
    </span>
  );
}
