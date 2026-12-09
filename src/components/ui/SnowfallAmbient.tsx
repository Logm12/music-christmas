"use client";

import React, { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
  isGoldMote: boolean;
}

/**
 * Subtle Christmas snowfall & winter frost motes.
 * - Strictly decorative (`aria-hidden`, `pointer-events-none`).
 * - Respects `prefers-reduced-motion: reduce` by rendering static frost motes with zero animation loop.
 * - Pauses automatically when tab is hidden.
 */
export function SnowfallAmbient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = window.innerWidth;
    let height = window.innerHeight;
    let animationId: number | null = null;
    let flakes: Snowflake[] = [];

    const createFlakes = (count: number): Snowflake[] =>
      Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.1 + Math.random() * 2.1,
        speedY: 0.28 + Math.random() * 0.55,
        driftX: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.16 + Math.random() * 0.28,
        isGoldMote: index % 6 === 0,
      }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 22 : 38;
      flakes = createFlakes(targetCount);
    };

    const drawFrame = (animate: boolean) => {
      context.clearRect(0, 0, width, height);
      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

      for (const flake of flakes) {
        if (animate) {
          flake.phase += 0.012;
          flake.y += flake.speedY;
          flake.x += flake.driftX + Math.sin(flake.phase) * 0.24;

          if (flake.y > height + 8) {
            flake.y = -8;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + 8) flake.x = -8;
          if (flake.x < -8) flake.x = width + 8;
        }

        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        if (flake.isGoldMote) {
          context.fillStyle = isDark
            ? `rgba(225, 191, 123, ${flake.opacity})`
            : `rgba(199, 163, 94, ${flake.opacity * 0.85})`;
        } else {
          context.fillStyle = isDark
            ? `rgba(255, 250, 240, ${flake.opacity})`
            : `rgba(18, 59, 48, ${flake.opacity * 0.45})`;
        }
        context.fill();
      }
    };

    const stopLoop = () => {
      if (animationId !== null) {
        window.cancelAnimationFrame(animationId);
        animationId = null;
      }
    };

    const startLoop = () => {
      stopLoop();
      if (motionQuery.matches || document.hidden) {
        drawFrame(false);
        return;
      }
      const tick = () => {
        drawFrame(true);
        animationId = window.requestAnimationFrame(tick);
      };
      animationId = window.requestAnimationFrame(tick);
    };

    resize();
    startLoop();

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    const handleMotionChange = () => startLoop();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      stopLoop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
