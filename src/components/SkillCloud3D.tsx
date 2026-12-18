import { useEffect, useMemo, useRef, useState } from 'react';
import { CLOUD_SKILLS } from '../data/portfolioData';

interface CloudPoint {
  x: number;
  y: number;
  z: number;
  label: string;
}

interface SkillCloud3DProps {
  skills?: string[];
  radius?: number;
  heightClass?: string;
  paused?: boolean;
  interactiveButtons?: boolean;
  activeSkill?: string;
  onSelectSkill?: (skill: string) => void;
}

function buildSpherePoints(labels: string[], radius: number): CloudPoint[] {
  const list = labels.length > 0 ? labels : CLOUD_SKILLS;
  return list.map((label, i) => {
    const phi = Math.acos(-1 + (2 * i + 1) / list.length);
    const theta = Math.sqrt(list.length * Math.PI) * phi;
    return {
      x: radius * Math.cos(theta) * Math.sin(phi),
      y: radius * Math.sin(theta) * Math.sin(phi),
      z: radius * Math.cos(phi),
      label,
    };
  });
}

export function SkillCloud3D({
  skills,
  radius = 115,
  heightClass = 'h-80',
  paused = false,
  interactiveButtons = false,
  activeSkill = '',
  onSelectSkill,
}: SkillCloud3DProps) {
  const labelsKey = useMemo(() => (skills && skills.length > 0 ? skills.join('|') : ''), [skills]);
  const [points, setPoints] = useState<CloudPoint[]>(() =>
    buildSpherePoints(skills && skills.length > 0 ? skills : CLOUD_SKILLS, radius)
  );

  useEffect(() => {
    setPoints(buildSpherePoints(skills && skills.length > 0 ? skills : CLOUD_SKILLS, radius));
  }, [labelsKey, radius]);

  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const angleRef = useRef({ x: 0.004, y: 0.006 });

  const rotatePoints = (ax: number, ay: number) => {
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);

    setPoints((prev) =>
      prev.map((p) => {
        const y1 = p.y * cosX - p.z * sinX;
        const z1 = p.z * cosX + p.y * sinX;
        const x1 = p.x * cosY - z1 * sinY;
        const z2 = z1 * cosY + p.x * sinY;
        return {
          ...p,
          x: x1,
          y: y1,
          z: z2,
        };
      })
    );
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (paused || prefersReduced) return;

    const timer = window.setInterval(() => {
      if (!draggingRef.current) {
        rotatePoints(angleRef.current.x, angleRef.current.y);
      }
    }, 32);

    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      const ay = dx * 0.008;
      const ax = -dy * 0.008;
      angleRef.current = { x: ax, y: ay };
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      rotatePoints(ax, ay);
    };

    const handlePointerUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        angleRef.current = { x: 0.004, y: 0.006 };
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  return (
    <div
      id="skill-cloud-stage"
      aria-label="Interactive 3D skill cloud"
      onPointerDown={(e) => {
        draggingRef.current = true;
        lastPosRef.current = { x: e.clientX, y: e.clientY };
      }}
      className={`relative mx-auto flex ${heightClass} w-full cursor-grab items-center justify-center overflow-hidden rounded-md border border-outline-subtle bg-surface-secondary select-none active:cursor-grabbing`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-48 w-48 rounded-full bg-primary/10 blur-2xl"
      />
      <div id="skill-cloud-items" className="relative h-full w-full">
        {points.map((p) => {
          const scale = (p.z + radius * 2) / (radius * 2.4);
          const opacity = Math.max(0.95, Math.min(1, (p.z + radius) / (radius * 1.6)));
          const isFront = p.z > 30;
          const isSelected = activeSkill === p.label;

          const baseClass = `absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-surface-card px-3 py-1 font-body text-label-md whitespace-nowrap shadow-sm transition-colors ${
            isSelected
              ? 'border-primary bg-primary-container text-primary'
              : isFront
                ? 'border-primary/70 text-primary'
                : 'border-primary/40 text-on-surface'
          }`;

          const style = {
            transform: `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`,
            opacity: opacity.toFixed(2),
            zIndex: Math.round(p.z + radius),
          };

          if (interactiveButtons) {
            return (
              <button
                key={p.label}
                type="button"
                style={style}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSkill?.(p.label);
                }}
                className={`${baseClass} cursor-pointer hover:border-primary hover:text-primary`}
              >
                {p.label}
              </button>
            );
          }

          return (
            <span key={p.label} style={style} className={`${baseClass} pointer-events-none`}>
              {p.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
