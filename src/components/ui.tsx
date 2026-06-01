// src/components/ui.tsx
import type { ReactNode } from 'react';

export function Brand({ net }: { net: string }) {
  return (
    <div className="brand">
      <img src="/prak-icon.svg" alt="PRAK" />
      <span className="word">PRAK</span>
      <span className="net">{net}</span>
    </div>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="card">{children}</div>;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  busy,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  busy?: boolean;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}`}
      onClick={onClick}
      disabled={disabled || busy}
    >
      {busy ? <span className="spin" /> : children}
    </button>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

export function Banner({
  kind = 'info',
  children,
}: {
  kind?: 'info' | 'danger' | 'warn';
  children: ReactNode;
}) {
  return <div className={`banner banner-${kind}`}>{children}</div>;
}

export function short(addr: string): string {
  return addr.slice(0, 6) + '…' + addr.slice(-4);
}
