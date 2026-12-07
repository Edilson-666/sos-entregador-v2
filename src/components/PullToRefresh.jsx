import React, { useState, useRef } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const THRESHOLD = 70;
const MAX_PULL = 110;

/**
 * Lightweight pull-to-refresh using native touch events.
 * Triggers `onRefresh` when the user pulls down at the top of the page.
 */
export default function PullToRefresh({ onRefresh, children, className }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(null);

  const onTouchStart = (e) => {
    if (refreshing) return;
    if (window.scrollY > 0) { startY.current = null; return; }
    startY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e) => {
    if (startY.current == null || refreshing) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) {
      if (dragging) setDragging(false);
      if (pull) setPull(0);
      return;
    }
    if (!dragging) setDragging(true);
    setPull(Math.min(dy * 0.5, MAX_PULL));
  };

  const onTouchEnd = async () => {
    if (startY.current == null) return;
    const reached = pull >= THRESHOLD;
    startY.current = null;
    setDragging(false);
    if (reached && !refreshing) {
      setRefreshing(true);
      setPull(THRESHOLD);
      try {
        await onRefresh?.();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  return (
    <div className={className} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <div
        style={{ height: refreshing ? THRESHOLD : pull }}
        className={cn("flex items-center justify-center overflow-hidden", !dragging && "transition-[height] duration-200")}
      >
        <RefreshCw className={cn("w-5 h-5 text-muted-foreground", (pull >= THRESHOLD || refreshing) && "animate-spin")} />
      </div>
      {children}
    </div>
  );
}