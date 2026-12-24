import { useEffect, useRef } from "react";

export default function BioCanvas() {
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
    let time = 0;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    // Neural ambient constellation nodes spanning entire viewport
    const PARTICLE_COUNT = 78;
    const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 41.79) % 100) / 100,
      vx: Math.sin(i * 12.7) * 0.00016,
      vy: Math.cos(i * 9.3) * 0.00013,
      r: 1.0 + (i % 4) * 0.52,
      hue: i % 3 === 0 ? "45, 212, 191" : i % 3 === 1 ? "34, 211, 238" : "129, 140, 248",
      phase: i * 0.7,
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

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - rect.left) / Math.max(rect.width, 1);
      pointer.ty = (e.clientY - rect.top) / Math.max(rect.height, 1);
    }

    function drawFrame() {
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      const pxShift = (pointer.x - 0.5) * 28;
      const pyShift = (pointer.y - 0.5) * 20;

      ctx.clearRect(0, 0, width, height);

      // 1) Volumetric background light blooms across full viewport
      const blooms = [
        { cx: width * 0.54 + pxShift * 0.7, cy: height * 0.4 + pyShift * 0.7, r: Math.max(width, height) * 0.48, color: "rgba(20, 184, 166, 0.22)" },
        { cx: width * 0.16 - pxShift * 0.4, cy: height * 0.78 - pyShift * 0.4, r: Math.max(width, height) * 0.42, color: "rgba(6, 182, 212, 0.15)" },
        { cx: width * 0.88 + pxShift * 0.5, cy: height * 0.22 - pyShift * 0.4, r: Math.max(width, height) * 0.4, color: "rgba(56, 189, 248, 0.14)" },
        { cx: width * 0.82, cy: height * 0.86, r: Math.max(width, height) * 0.42, color: "rgba(99, 102, 241, 0.18)" },
      ];
      for (const b of blooms) {
        const g = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.r);
        g.addColorStop(0, b.color);
        g.addColorStop(1, "rgba(2, 8, 14, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // 2) Ambient neural network constellation
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -0.04) p.x = 1.04;
          if (p.x > 1.04) p.x = -0.04;
          if (p.y < -0.04) p.y = 1.04;
          if (p.y > 1.04) p.y = -0.04;
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x * width + pxShift * 0.35;
        const ay = a.y * height + pyShift * 0.35;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.x * width + pxShift * 0.35;
          const by = b.y * height + pyShift * 0.35;
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.18;
            ctx.strokeStyle = `rgba(94, 234, 212, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        const cx = p.x * width + pxShift * 0.35;
        const cy = p.y * height + pyShift * 0.35;
        const twinkle = 0.45 + 0.55 * Math.sin(time * 1.4 + p.phase);
        ctx.fillStyle = `rgba(${p.hue}, ${(0.25 + twinkle * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Sculptural 3D Bioluminescent DNA Double Helix bridging hero & auth card
      const helixCenterX = width * 0.56 + pxShift * 0.9;
      const helixTop = -height * 0.1;
      const helixSpan = height * 1.22;
      const helixRadius = Math.min(width * 0.125, 165);
      const tilt = -0.32;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const RUNGS = 38;

      const drawList = [];
      for (let i = 0; i < RUNGS; i++) {
        const t = i / (RUNGS - 1);
        const yLocal = helixTop + t * helixSpan - height * 0.5;
        const angle = t * Math.PI * 4.4 + time * 0.52;
        const z1 = Math.cos(angle);
        const x1L = Math.sin(angle) * helixRadius;
        const z2 = -z1;
        const x2L = -x1L;

        // Rotate in 2D canvas plane for diagonal editorial angle
        const x1 = helixCenterX + x1L * cosT - yLocal * sinT;
        const y1 = height * 0.5 + x1L * sinT + yLocal * cosT + pyShift * 0.6;
        const x2 = helixCenterX + x2L * cosT - yLocal * sinT;
        const y2 = height * 0.5 + x2L * sinT + yLocal * cosT + pyShift * 0.6;

        drawList.push({ type: "rung", x1, y1, x2, y2, zAvg: (z1 + z2) * 0.5, z1, z2, i });
        drawList.push({ type: "node", x: x1, y: y1, z: z1, color: "45, 212, 191" }); // teal
        drawList.push({ type: "node", x: x2, y: y2, z: z2, color: "56, 189, 248" }); // sky/cyan
      }

      drawList.sort((a, b) => (a.z ?? a.zAvg) - (b.z ?? b.zAvg));

      for (const item of drawList) {
        if (item.type === "rung") {
          const depthAlpha = 0.08 + Math.abs(item.z1) * 0.16;
          const rg = ctx.createLinearGradient(item.x1, item.y1, item.x2, item.y2);
          rg.addColorStop(0, `rgba(45, 212, 191, ${depthAlpha.toFixed(3)})`);
          rg.addColorStop(0.5, `rgba(165, 243, 252, ${(depthAlpha * 0.45).toFixed(3)})`);
          rg.addColorStop(1, `rgba(56, 189, 248, ${depthAlpha.toFixed(3)})`);
          ctx.strokeStyle = rg;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(item.x1, item.y1);
          ctx.lineTo(item.x2, item.y2);
          ctx.stroke();
        } else {
          const norm = (item.z + 1) * 0.5; // 0 (back) .. 1 (front)
          const radius = 2.4 + norm * 4.8;
          const alpha = 0.22 + norm * 0.72;

          // Outer glow halo
          const glow = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, radius * 3.8);
          glow.addColorStop(0, `rgba(${item.color}, ${(alpha * 0.55).toFixed(3)})`);
          glow.addColorStop(1, `rgba(${item.color}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(item.x, item.y, radius * 3.8, 0, Math.PI * 2);
          ctx.fill();

          // Specular core bead
          ctx.fillStyle = `rgba(${item.color}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(item.x, item.y, radius, 0, Math.PI * 2);
          ctx.fill();

          if (norm > 0.55) {
            ctx.fillStyle = `rgba(255, 255, 255, ${((norm - 0.55) * 1.4).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(item.x - radius * 0.28, item.y - radius * 0.28, radius * 0.34, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (!prefersReduced) {
        time += 0.016;
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    resize();
    drawFrame();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
