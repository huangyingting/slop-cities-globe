'use client';

import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
};

export default function Slider({ label, value, min, max, step, format, onChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const share = (value - min) / (max - min);

  const set = (next: number) => {
    const snapped = Math.max(min, Math.min(max, min + Math.round((next - min) / step) * step));
    const rounded = Number(snapped.toFixed(4));
    if (rounded !== value) onChange(rounded);
  };
  const follow = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    set(min + ((e.clientX - r.left) / r.width) * (max - min));
  };
  const onKey = (e: KeyboardEvent) => {
    const by: Record<string, number> = {
      ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 5, PageDown: -step * 5,
      Home: min - value, End: max - value,
    };
    if (!(e.key in by)) return;
    e.preventDefault();
    e.nativeEvent.stopPropagation();
    set(value + by[e.key]);
  };

  return (
    <div className="slider">
      <div className="slider-head">
        <span>{label}</span>
        <output>{format(value)}</output>
      </div>
      <div
        className="slider-hit"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          follow(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && follow(e)}
      >
        <div ref={track} className="slider-track">
          <div className="slider-fill" style={{ width: `${share * 100}%` }} />
          <div className="slider-thumb" style={{ left: `${share * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
