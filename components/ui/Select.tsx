'use client';

import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

export type Option<T extends string> = {
  value: T;
  label: string;
  detail?: string;
  icon?: ReactNode;
  group?: string;
  disabled?: boolean;
};
type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  icon?: ReactNode;
  className?: string;
  /** What the button shows instead of the chosen option's label */
  display?: string;
};

const MARGIN = 10;
const GAP = 8;

/** A listbox in the game's own style, with the keyboard behaviour of the system's select */
export default function Select<T extends string>({ label, value, options, onChange, icon, className = '', display }: Props<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const chosen = options.find((o) => o.value === value);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  }, []);
  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    close();
    if (option.value !== value) onChange(option.value);
  };

  // Next to the button, on the side with more room
  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) return;
    const place = () => {
      const b = button.current?.getBoundingClientRect();
      const l = list.current;
      if (!b || !l) return;
      const below = innerHeight - b.bottom - GAP - MARGIN;
      const above = b.top - GAP - MARGIN;
      l.style.minWidth = `${b.width}px`;
      l.style.maxHeight = 'none';
      const up = l.scrollHeight > below && above > below;
      l.style.maxHeight = `${Math.min(640, up ? above : below)}px`;
      l.style.left = `${Math.max(MARGIN, Math.min(innerWidth - l.offsetWidth - MARGIN, b.left))}px`;
      l.style.top = `${up ? b.top - GAP - l.offsetHeight : b.bottom + GAP}px`;
      l.dataset.up = String(up);
    };
    place();
    list.current.focus({ preventScroll: true });
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: globalThis.PointerEvent) => {
      const target = e.target as Node;
      if (!list.current?.contains(target) && !button.current?.contains(target)) close(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open, close]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, id]);

  const step = (from: number, by: number) => {
    for (let i = from + by; i >= 0 && i < options.length; i += by) if (!options[i].disabled) return i;
    return from;
  };

  // The game listens for keys on the window: none of those pressed here may reach it
  const onListKey = (e: KeyboardEvent) => {
    e.nativeEvent.stopPropagation();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowDown': setActive((i) => step(i, 1)); break;
      case 'ArrowUp': setActive((i) => step(i, -1)); break;
      case 'Home': setActive(step(-1, 1)); break;
      case 'End': setActive(step(options.length, -1)); break;
      case 'Enter': case ' ': choose(active); break;
      case 'Escape': close(); break;
      case 'Tab': close(); return;
      default: {
        if (e.key.length !== 1) return;
        const now = performance.now();
        typed.current.text = (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase();
        typed.current.at = now;
        const match = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typed.current.text));
        if (match >= 0) setActive(match);
      }
    }
    e.preventDefault();
  };
  const onButtonKey = (e: KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    e.nativeEvent.stopPropagation();
    show();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`select ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${label}: ${display ?? chosen?.label ?? ''}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={onButtonKey}
      >
        {icon ?? chosen?.icon}
        <span className="select-value">{display ?? chosen?.label ?? label}</span>
        <ChevronDown className="select-arrow" aria-hidden />
      </button>
      {open && createPortal(
        <div
          ref={list}
          id={id}
          className="select-list"
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onListKey}
          onKeyUp={(e) => e.nativeEvent.stopPropagation()}
        >
          {options.map((option, i) => (
            <div key={option.value} role="presentation">
              {option.group && option.group !== options[i - 1]?.group && <div className="select-group" role="presentation">{option.group}</div>}
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled}
                className={`select-option ${i === active ? 'is-active' : ''}`}
                onPointerMove={() => !option.disabled && setActive(i)}
                onClick={() => choose(i)}
              >
                {option.icon}
                <span className="select-label">
                  {option.label}
                  {option.detail && <small>{option.detail}</small>}
                </span>
                {option.value === value && <Check className="select-check" aria-hidden />}
              </div>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
