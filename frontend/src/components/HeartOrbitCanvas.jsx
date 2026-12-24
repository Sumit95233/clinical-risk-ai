import { useEffect, useRef } from "react";

/**
 * Restrained, cinema-grade atmospheric effects around the transparent 3D heart:
 * subtle internal lub-dub core warmth, soft floating dust embers, and one
 * whisper-thin precision ring that complements (never fights) the sculpture.
 */
export default function HeartOrbitCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let t = 0;

    // Sparse delicate warm-pearl & soft-teal bokeh embers rising gently
    const embers = Array.from({ length: 22 }, (_, i) => ({
      x: 0.2 + ((i * 53.7) % 60) / 100,
      y: 0.14 + ((i * 37.3) % 72) / 100,
      r: 0.8 + (i % 3) * 0.75,
      speedY: 0.008 + (i % 4) * 0.004,
      drift: 0.01 + (i % 5) * 0.005,
      phase: i * 1.37,
      color: i % 3 === 0 ? "253, 186, 156" : i % 3 === 1 ? "153, 246, 228" : "224, 242, 254",
    }));

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function frame() {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const base = Math.min(width, height);

      // Gentle physiological double-beat cycle (~2.8s calm rhythm)
      const cycle = (t % 2.8) / 2.8;
      const beat1 = Math.exp(-Math.pow((cycle - 0.14) / 0.048, 2));
      const beat2 = 0.6 * Math.exp(-Math.pow((cycle - 0.28) / 0.056, 2));
      const intensity = beat1 + beat2;

      ctx.globalCompositeOperation = "lighter";

      // 1) Soft internal warm-coral heartbeat warmth radiating from heart core
      const glowR = base * (0.28 + intensity * 0.06);
      const core = ctx.createRadialGradient(cx, cy + base * 0.02, 0, cx, cy + base * 0.02, glowR);
      core.addColorStop(0, `rgba(255, 178, 150, ${(0.14 + intensity * 0.14).toFixed(3)})`);
      core.addColorStop(0.55, `rgba(94, 234, 212, ${(0.05 + intensity * 0.04).toFixed(3)})`);
      core.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy + base * 0.02, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 2) One whisper-thin fading heartbeat ripple
      const rippleR = base * (0.24 + cycle * 0.26);
      const rippleAlpha = Math.sin(cycle * Math.PI) * (1 - cycle) * 0.18;
      if (rippleAlpha > 0.005) {
        ctx.strokeStyle = `rgba(153, 246, 228, ${rippleAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3) Slow floating ambient light embers (cinema depth, zero tangle)
      for (const e of embers) {
        const yNorm = ((e.y - t * e.speedY) % 1 + 1) % 1;
        const xNorm = e.x + Math.sin(t * 0.45 + e.phase) * e.drift;
        const dist = Math.hypot(xNorm - 0.5, yNorm - 0.5);
        if (dist > 0.45) continue;
        const edgeFade = Math.max(0, 1 - dist / 0.45);
        const twinkle = 0.45 + 0.55 * Math.sin(t * 1.4 + e.phase);
        const alpha = edgeFade * twinkle * 0.55;
        const ex = xNorm * width;
        const ey = yNorm * height;

        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, e.r * 4.2);
        g.addColorStop(0, `rgba(${e.color}, ${alpha.toFixed(3)})`);
        g.addColorStop(1, `rgba(${e.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey, e.r * 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";

      if (!prefersReduced) {
        t += 0.016;
        rafId = requestAnimationFrame(frame);
      }
    }

    resize();
    frame();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none h-full w-full"
    />
  );
}
