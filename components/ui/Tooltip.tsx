'use client';

import {
  cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
  type FocusEvent, type PointerEvent, type ReactElement, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

type Side = 'top' | 'bottom' | 'left' | 'right';
type Trigger = ReactElement<{
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
}>;
type Props = { label: ReactNode; keys?: string; side?: Side; children: Trigger };

const DELAY = 350; // ms, but none while moving from one control to the next
const GAP = 10;
const MARGIN = 8;
let lastClosed = 0;

/** Names a control on hover & keyboard focus, with its shortcut. Replaces the browser's `title`. */
export default function Tooltip({ label, keys, side = 'bottom', children }: Props) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const open = useCallback((element: HTMLElement, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAnchor(element), delay);
  }, []);
  const close = useCallback(() => {
    clearTimeout(timer.current);
    setAnchor((current) => {
      if (current) lastClosed = performance.now();
      return null;
    });
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!anchor) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [anchor, close]);

  useLayoutEffect(() => {
    if (!anchor || !box.current) return;
    const a = anchor.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = box.current;
    let at = side;
    if (at === 'bottom' && a.bottom + GAP + h > innerHeight - MARGIN) at = 'top';
    else if (at === 'top' && a.top - GAP - h < MARGIN) at = 'bottom';
    const x = at === 'left' ? a.left - GAP - w : at === 'right' ? a.right + GAP : a.left + a.width / 2 - w / 2;
    const y = at === 'top' ? a.top - GAP - h : at === 'bottom' ? a.bottom + GAP : a.top + a.height / 2 - h / 2;
    const left = Math.max(MARGIN, Math.min(innerWidth - w - MARGIN, x));
    box.current.style.left = `${left}px`;
    box.current.style.top = `${Math.max(MARGIN, Math.min(innerHeight - h - MARGIN, y))}px`;
    box.current.style.setProperty('--arrow', `${a.left + a.width / 2 - left}px`);
    box.current.dataset.side = at;
  }, [anchor, side, label]);

  const { props } = children;
  return (
    <>
      {cloneElement(children, {
        'aria-describedby': anchor ? id : props['aria-describedby'],
        onPointerEnter: (e: PointerEvent<HTMLElement>) => {
          props.onPointerEnter?.(e);
          if (e.pointerType !== 'touch') open(e.currentTarget, performance.now() - lastClosed < 300 ? 0 : DELAY);
        },
        onPointerLeave: (e: PointerEvent<HTMLElement>) => {
          props.onPointerLeave?.(e);
          close();
        },
        onPointerDown: (e: PointerEvent<HTMLElement>) => {
          props.onPointerDown?.(e);
          close();
        },
        onFocus: (e: FocusEvent<HTMLElement>) => {
          props.onFocus?.(e);
          if (e.currentTarget.matches(':focus-visible')) open(e.currentTarget, 0);
        },
        onBlur: (e: FocusEvent<HTMLElement>) => {
          props.onBlur?.(e);
          close();
        },
      })}
      {anchor && createPortal(
        <div ref={box} id={id} role="tooltip" className="tip">
          {label}
          {keys && <kbd>{keys}</kbd>}
        </div>,
        document.body,
      )}
    </>
  );
}
