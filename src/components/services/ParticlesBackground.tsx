"use client";

import { useEffect, useRef } from "react";

export default function ParticlesBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: Particle[] = [];
    let animationFrameId: number;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles();
    };

    class Particle {
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      baseAlpha: number;
      currentAlpha: number;
      sway: number;
      swaySpeed: number;

      constructor() {
        this.x = Math.random() * canvas!.width;
        this.y = Math.random() * canvas!.height;
        this.size = Math.random() * 2 + 0.5; // Small stars/particles
        this.speedY = Math.random() * 0.5 + 0.1; // Drift slowly upwards
        this.speedX = (Math.random() - 0.5) * 0.2;
        this.baseAlpha = Math.random() * 0.5 + 0.1;
        this.currentAlpha = this.baseAlpha;
        this.sway = Math.random() * Math.PI * 2; // Random starting phase for sine wave
        this.swaySpeed = Math.random() * 0.02 + 0.01;
      }

      update() {
        // Move up
        this.y -= this.speedY;
        
        // Sway horizontally
        this.sway += this.swaySpeed;
        this.x += Math.sin(this.sway) * 0.5 + this.speedX;

        // Twinkle (alpha fluctuation)
        this.currentAlpha = this.baseAlpha + Math.sin(Date.now() * 0.002 + this.sway) * 0.2;
        if (this.currentAlpha < 0) this.currentAlpha = 0;
        
        // Wrap around when reaching top
        if (this.y < 0) {
          this.y = canvas!.height;
          this.x = Math.random() * canvas!.width;
        }
        
        // Wrap horizontally
        if (this.x > canvas!.width) this.x = 0;
        if (this.x < 0) this.x = canvas!.width;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        
        // Glowing red particle
        ctx.fillStyle = `rgba(255, 51, 51, ${this.currentAlpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `rgba(255, 51, 51, ${this.currentAlpha})`;
        
        ctx.fill();
        ctx.closePath();
      }
    }

    const initParticles = () => {
      particles = [];
      const numParticles = Math.floor((window.innerWidth * window.innerHeight) / 15000); // Responsive density
      for (let i = 0; i < numParticles; i++) {
        particles.push(new Particle());
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particles.forEach((particle) => {
        particle.update();
        particle.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    // Initialize
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
    animate();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-[-1]"
    />
  );
}
