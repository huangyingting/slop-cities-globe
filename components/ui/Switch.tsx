'use client';

type Props = { label: string; detail?: string; checked: boolean; onChange: (checked: boolean) => void };

export default function Switch({ label, detail, checked, onChange }: Props) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch-label">
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <span className="switch-track" aria-hidden><span className="switch-thumb" /></span>
    </button>
  );
}
