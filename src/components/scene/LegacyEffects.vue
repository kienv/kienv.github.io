<template>
  <canvas
    v-if="enabled && !reducedMotion"
    ref="canvasRef"
    aria-hidden="true"
    class="legacy-effect-canvas"
  />
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import type { LegacyEffectType } from '@/types/onboard';

const props = defineProps<{
  enabled: boolean;
  effectType: LegacyEffectType;
  reducedMotion: boolean;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
let rafId: number | null = null;
let paused = false;

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startLoop() {
  stopLoop();
  const canvas = canvasRef.value;
  if (!canvas || !props.enabled || props.reducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();

  const count = props.effectType === 'Bar' ? 24 : 36;
  const dots: Dot[] = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.6,
    vy:
      props.effectType === 'Star'
        ? 0.4 + Math.random() * 0.9
        : (Math.random() - 0.5) * 0.6,
    size: props.effectType === 'Box' ? 8 + (i % 10) : 2 + (i % 4),
    alpha: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  }));

  let t = 0;
  const tick = () => {
    if (!paused && canvasRef.value) {
      t += 0.02;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < -20) d.x = canvas.width + 20;
        if (d.x > canvas.width + 20) d.x = -20;
        if (d.y < -20) d.y = canvas.height + 20;
        if (d.y > canvas.height + 20) d.y = -20;

        const pulse = 0.5 + 0.5 * Math.sin(t + d.phase);
        ctx.save();
        if (props.effectType === 'Firefly') {
          ctx.fillStyle = `rgba(255, 243, 176, ${(d.alpha * pulse).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (props.effectType === 'Particle') {
          ctx.fillStyle = `rgba(255, 255, 255, ${(d.alpha * 0.7).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (props.effectType === 'Star') {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(d.alpha * pulse).toFixed(2)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 16, d.y - 10);
          ctx.stroke();
        } else if (props.effectType === 'Bar') {
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.12 + pulse * 0.14).toFixed(2)})`;
          const barH = 20 + pulse * 90;
          ctx.fillRect(d.x, canvas.height - barH, 10, barH);
        } else {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(d.alpha * 0.45).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(d.x, d.y, d.size * 2, d.size * 2);
        }
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(tick);
  };

  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('resize', resize);
  };
}

let cleanupResize: (() => void) | undefined;

function handleVisibility() {
  paused = document.hidden;
}

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibility);
  cleanupResize = startLoop();
});

watch(
  () => [props.enabled, props.effectType, props.reducedMotion],
  () => {
    cleanupResize?.();
    cleanupResize = startLoop();
  },
);

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibility);
  cleanupResize?.();
  stopLoop();
});
</script>

<style scoped>
.legacy-effect-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
