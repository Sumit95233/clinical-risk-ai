import { useEffect, useRef } from "react";

/**
 * 60fps 3D-projected rotating gyroscopic rings, comet sparks, and lub-dub
 * sonar pulses locked to the exact center of the frosted-glass heart sculpture.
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

    // 3 tilted 3D orbital energy rings gracefully framing the heart sculpture
    const rings = [
      { rx: 0.44, ry: 0.145, tilt: -0.44, speed: 0.56, color: "94, 234, 212", trail: 1.6, phase: 0.2 },
      { rx: 0.39, ry: 0.125, tilt: 0.48, speed: -0.44, color: "253, 168, 138", trail: 1.45, phase: 2.3 },
      { rx: 0.48, ry: 0.095, tilt: -0.08, speed: 0.32, color: "125, 211, 252", trail: 1.25, phase: 4.1 },
    ];

    // Delicate warm coral & pearl-teal orbiting embers
    const motes = Array.from({ length: 34 }, (_, i) => ({
      orbit: 0.24 + ((i * 37) % 28) / 100,
      angle: (i / 34) * Math.PI * 2,
      speed: (0.14 + (i % 5) * 0.045) * (i % 2 === 0 ? 1 : -1),
      tilt: ((i % 7) - 3) * 0.22,
      yAmp: 0.08 + (i % 4) * 0.065,
      size: 1.0 + (i % 3) * 0.75,
      color: i % 3 === 0 ? "253, 186, 156" : i % 3 === 1 ? "94, 234, 212" : "186, 230, 253",
      twinkle: i * 1.1,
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

    function projectRingPoint(ring, angle, cx, cy, base) {
      const lx = Math.cos(angle) * base * ring.rx;
      const ly = Math.sin(angle) * base * ring.ry;
      const z = Math.sin(angle); // -1 (behind heart) .. +1 (in front)
      const cosT = Math.cos(ring.tilt);
      const sinT = Math.sin(ring.tilt);
      return {
        x: cx + lx * cosT - ly * sinT,
        y: cy + lx * sinT + ly * cosT,
        z,
      };
    }

    function drawHeartbeatPulse(cx, cy, base) {
      // Realistic calm double-beat cycle (~2.8s poetic rhythm)
      const cycle = (t % 2.8) / 2.8;
      const beat1 = Math.exp(-Math.pow((cycle - 0.14) / 0.045, 2));
      const beat2 = 0.65 * Math.exp(-Math.pow((cycle - 0.28) / 0.055, 2));
      const intensity = beat1 + beat2;

      // Inner warm-coral living core glow
      const glowR = base * (0.28 + intensity * 0.09);
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
      core.addColorStop(0, `rgba(255, 168, 138, ${(0.22 + intensity * 0.22).toFixed(3)})`);
      core.addColorStop(0.5, `rgba(94, 234, 212, ${(0.08 + intensity * 0.08).toFixed(3)})`);
      core.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating specular light sheen sweeping around the glass sculpture
      const sheenAngle = t * 0.55;
      const sx = cx + Math.cos(sheenAngle) * base * 0.16;
      const sy = cy + Math.sin(sheenAngle) * base * 0.11;
      const sheen = ctx.createRadialGradient(sx, sy, 0, sx, sy, base * 0.22);
      sheen.addColorStop(0, "rgba(224, 252, 255, 0.14)");
      sheen.addColorStop(0.5, "rgba(253, 186, 156, 0.05)");
      sheen.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(sx, sy, base * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Soft expanding sonar ripple rings triggered on each beat
      const ripples = [cycle, (cycle + 0.5) % 1];
      for (const p of ripples) {
        const radius = base * (0.19 + p * 0.36);
        const alpha = (1 - p) * (1 - p) * 0.24;
        ctx.strokeStyle = `rgba(153, 246, 228, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawRingArc(ring, cx, cy, base, frontPass) {
      const steps = 96;
      // Full whisper-fine orbital track
      for (let i = 0; i < steps; i++) {
        const a0 = (i / steps) * Math.PI * 2;
        const a1 = ((i + 1) / steps) * Math.PI * 2;
        const p0 = projectRingPoint(ring, a0, cx, cy, base);
        const p1 = projectRingPoint(ring, a1, cx, cy, base);
        const isFront = (p0.z + p1.z) * 0.5 >= 0;
        if (isFront !== frontPass) continue;
        const alpha = frontPass ? 0.22 + Math.abs(p0.z) * 0.28 : 0.06 + (1 - Math.abs(p0.z)) * 0.05;
        ctx.strokeStyle = `rgba(${ring.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = frontPass ? 1.45 : 0.9;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      // Luminous orbiting comet trail + glowing head bead
      const head = ring.phase + t * ring.speed;
      const tailSegments = 36;
      for (let i = 0; i < tailSegments; i++) {
        const frac = i / tailSegments;
        const a0 = head - ring.trail * (1 - frac);
        const a1 = head - ring.trail * (1 - (i + 1) / tailSegments);
        const p0 = projectRingPoint(ring, a0, cx, cy, base);
        const p1 = projectRingPoint(ring, a1, cx, cy, base);
        const isFront = (p0.z + p1.z) * 0.5 >= 0;
        if (isFront !== frontPass) continue;
        const alpha = Math.pow(frac, 2.1) * (frontPass ? 0.92 : 0.3);
        ctx.strokeStyle = `rgba(${ring.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = (frontPass ? 2.6 : 1.4) * (0.4 + frac * 0.8);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      const hp = projectRingPoint(ring, head, cx, cy, base);
      if ((hp.z >= 0) === frontPass) {
        const hr = frontPass ? 13 : 7;
        const hg = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, hr);
        hg.addColorStop(0, `rgba(255, 255, 255, ${frontPass ? 0.95 : 0.4})`);
        hg.addColorStop(0.35, `rgba(${ring.color}, ${frontPass ? 0.85 : 0.25})`);
        hg.addColorStop(1, `rgba(${ring.color}, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, hr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawMotes(cx, cy, base, frontPass) {
      for (const m of motes) {
        const a = m.angle + t * m.speed;
        const z = Math.sin(a);
        const isFront = z >= 0;
        if (isFront !== frontPass) continue;
        const lx = Math.cos(a) * base * m.orbit;
        const ly = Math.sin(a) * base * m.yAmp;
        const x = cx + lx * Math.cos(m.tilt) - ly * Math.sin(m.tilt);
        const y = cy + lx * Math.sin(m.tilt) + ly * Math.cos(m.tilt);
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + m.twinkle);
        const alpha = (frontPass ? 0.5 + pulse * 0.45 : 0.16 + pulse * 0.16);
        const r = m.size * (frontPass ? 1.25 : 0.8);

        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.8);
        g.addColorStop(0, `rgba(${m.color}, ${alpha.toFixed(3)})`);
        g.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function frame() {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const base = Math.min(width, height);

      // Slowly wobble ring inclinations so the whole gyroscope feels truly 3D
      rings[0].tilt = -0.42 + Math.sin(t * 0.25) * 0.12;
      rings[1].tilt = 0.48 + Math.cos(t * 0.22) * 0.14;
      rings[2].tilt = -0.06 + Math.sin(t * 0.18 + 1.2) * 0.18;

      ctx.globalCompositeOperation = "lighter";
      for (const r of rings) drawRingArc(r, cx, cy, base, false);
      drawMotes(cx, cy, base, false);
      drawHeartbeatPulse(cx, cy, base);
      for (const r of rings) drawRingArc(r, cx, cy, base, true);
      drawMotes(cx, cy, base, true);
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
