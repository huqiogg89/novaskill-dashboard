"use client";

import * as React from "react";

interface Particle {
  x: number;
  y: number;
  r: number;
  v: number;
  o: number;
}

/**
 * Full-viewport ambient particles and subtle radial glow matching light/dark themes.
 * Adapted from AdPulse AmbientGridBackground without architectural grid lines.
 */
export function AmbientParticlesBackground() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let particles: Particle[] = [];
    let raf = 0;

    const setSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const make = (randomY: boolean): Particle => ({
      x: Math.random() * canvas.width,
      y: randomY ? Math.random() * canvas.height : canvas.height + Math.random() * 40,
      r: Math.random() * 1.1 + 0.8,
      v: Math.random() * 0.28 + 0.08,
      o: Math.random() * 0.36 + 0.18,
    });

    const init = () => {
      particles = [];
      const area = Math.max(1, canvas.width * canvas.height);
      const count = Math.min(110, Math.floor(area / 12000));
      for (let i = 0; i < count; i++) {
        particles.push(make(true));
      }
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = document.documentElement.classList.contains("dark");
      const rgb = isDark ? "244,244,245" : "17,17,19";

      for (const p of particles) {
        if (animate) {
          p.y -= p.v;
          if (p.y < -8) {
            const next = make(false);
            p.x = next.x;
            p.y = next.y;
            p.r = next.r;
            p.v = next.v;
            p.o = next.o;
          }
        }
        ctx.fillStyle = `rgba(${rgb},${p.o})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animate) {
        raf = requestAnimationFrame(() => drawFrame(true));
      }
    };

    const onResize = () => {
      setSize();
      init();
      if (reducedMotion) {
        drawFrame(false);
      }
    };

    const themeObserver = new MutationObserver(() => {
      if (reducedMotion) {
        drawFrame(false);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    setSize();
    init();
    window.addEventListener("resize", onResize);

    if (reducedMotion) {
      drawFrame(false);
    } else {
      raf = requestAnimationFrame(() => drawFrame(true));
    }

    return () => {
      window.removeEventListener("resize", onResize);
      themeObserver.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle monochrome top/center glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 50% at 50% 24%, color-mix(in srgb, var(--text-primary) 5%, transparent), transparent 70%)",
        }}
      />
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
      />
    </div>
  );
}
