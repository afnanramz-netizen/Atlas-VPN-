import React, { useEffect, useRef, useState } from 'react';

export type Button3DVariant = 'neon' | 'dark' | 'light' | 'emerald' | 'danger';
export type Button3DSize = 'xs' | 'sm' | 'md' | 'icon';

interface Button3DProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Button3DVariant;
  size?: Button3DSize;
  tiltIntensity?: number;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<Button3DVariant, string> = {
  neon: 'btn-3d-neon',
  dark: 'btn-3d-dark',
  light: 'btn-3d-light',
  emerald: 'btn-3d-emerald',
  danger: 'btn-3d-danger',
};

const SIZE_CLASSES: Record<Button3DSize, string> = {
  xs: 'rounded-lg px-3 py-1.5 text-xs font-semibold',
  sm: 'rounded-xl px-3.5 py-2 text-xs font-semibold',
  md: 'rounded-xl px-4 py-2.5 text-sm font-semibold',
  icon: 'h-9 w-9 rounded-xl p-0 flex items-center justify-center',
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    document.documentElement.classList.contains('reduce-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Tactile 3D button with pointer-reactive tilt, extruded hardware skirt,
 * and physical click compression impulse.
 */
export function Button3D({
  variant = 'light',
  size = 'sm',
  tiltIntensity = 9,
  className = '',
  disabled = false,
  onClick,
  onPointerMove,
  onPointerLeave,
  children,
  type = 'button',
  ...rest
}: Button3DProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [clickImpulse, setClickImpulse] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (disabled || e.pointerType === 'touch' || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * tiltIntensity).toFixed(2)),
      ry: Number((nx * tiltIntensity).toFixed(2)),
    });
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    setTilt({ rx: 0, ry: 0 });
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && !prefersReducedMotion()) {
      setClickImpulse(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setClickImpulse(false);
      }, 150);
    }
    onClick?.(e);
  };

  const hasTilt = tilt.rx !== 0 || tilt.ry !== 0;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        hasTilt && !clickImpulse
          ? {
              transform: `perspective(650px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`,
            }
          : undefined
      }
      className={`btn-3d inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${clickImpulse ? 'is-pressed' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface Card3DProps {
  children: React.ReactNode;
  className?: string;
  tiltIntensity?: number;
  dark?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * 3D Perspective Container with specular highlight tracking and plinth elevation.
 */
export function Card3D({
  children,
  className = '',
  tiltIntensity = 5,
  dark = false,
  onClick,
  ariaLabel,
}: Card3DProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number } | null>(
    null
  );
  const [pressed, setPressed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number((-(py - 0.5) * tiltIntensity).toFixed(2)),
      ry: Number(((px - 0.5) * tiltIntensity).toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const handlePointerLeave = () => {
    setTilt(null);
  };

  const handleClick = () => {
    if (!onClick) return;
    if (!prefersReducedMotion()) {
      setPressed(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setPressed(false), 150);
    }
    onClick();
  };

  const baseElevation = dark ? 'atlas-dark-stage' : 'atlas-3d-panel';
  const style: React.CSSProperties = {
    transformStyle: 'preserve-3d',
    transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms ease',
    transform: pressed
      ? 'perspective(900px) translateY(3px) scale(0.992)'
      : tilt
        ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
        : undefined,
  };

  const sheenOverlay = tilt ? (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-150"
      style={{
        background: dark
          ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(0, 255, 135, 0.14) 0%, transparent 55%)`
          : `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(0, 230, 118, 0.11) 0%, transparent 58%)`,
      }}
    />
  ) : null;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={ariaLabel}
        style={style}
        className={`relative overflow-hidden text-left cursor-pointer ${baseElevation} ${className}`}
      >
        {sheenOverlay}
        <div className="relative z-10">{children}</div>
      </button>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={style}
      className={`relative overflow-hidden ${baseElevation} ${className}`}
    >
      {sheenOverlay}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

interface Switch3DProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
}

/**
 * Physical 3D rocker toggle switch with recessed track and raised 3D cap.
 */
export function Switch3D({ id, checked, onChange, ariaLabel }: Switch3DProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      style={{
        boxShadow: checked
          ? 'inset 0 2px 5px rgba(4, 36, 22, 0.35), 0 2px 0 #10B981'
          : 'inset 0 2px 5px rgba(7, 31, 21, 0.14), 0 2px 0 #CBEAD7',
      }}
      className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150 cursor-pointer active:translate-y-[1px] ${
        checked
          ? 'border-[#059669] bg-gradient-to-b from-[#00E676] to-[#00C868]'
          : 'border-[#B8DEC7] bg-gradient-to-b from-[#E3F3EA] to-[#F3FAF6]'
      }`}
    >
      <span
        style={{
          boxShadow: checked
            ? '0 2px 0 #020805, 0 3px 6px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(167, 243, 208, 0.4)'
            : '0 2px 0 #94BFA6, 0 3px 5px rgba(7, 31, 21, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
        }}
        className={`inline-block h-5 w-5 transform rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-6 bg-gradient-to-b from-[#153D2C] to-[#071510]'
            : 'translate-x-0.5 bg-gradient-to-b from-white to-[#ECFDF5]'
        }`}
      />
    </button>
  );
}
