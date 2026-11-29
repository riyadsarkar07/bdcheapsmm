"use client";

import { useEffect, useRef } from "react";
import styles from "./overview.module.css";

export function ChangeHighlight({ value, children, className = "" }: { value: string; className?: string; children: React.ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  const previous = useRef(value);
  useEffect(() => {
    const node = element.current;
    if (!node || previous.current === value) return;
    previous.current = value;
    node.classList.add(styles.changed);
    const timer = window.setTimeout(() => node.classList.remove(styles.changed), 250);
    return () => { window.clearTimeout(timer); node.classList.remove(styles.changed); };
  }, [value]);
  return <div ref={element} className={`min-w-0 rounded-lg ${className}`}>{children}</div>;
}
