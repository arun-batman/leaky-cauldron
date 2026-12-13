import { useEffect, useRef, useState } from 'react';
import { guestTalks, queueTarget, update, type GameState, type Target } from '../game/engine';
import { ART_SCALE } from '../game/layout';
import { hitTest, render } from '../game/render';

interface Props {
  game: GameState;
  paused: boolean;
  /** Called about ten times a second so the HUD can refresh. */
  onTick: () => void;
}

/**
 * Largest canvas size that fits the parent element while keeping the scene's
 * aspect ratio, so the pub fills the window on any screen shape.
 */
function useFitSize(ref: React.RefObject<HTMLCanvasElement | null>, sceneW: number, sceneH: number) {
  const [size, setSize] = useState({ w: sceneW * ART_SCALE, h: sceneH * ART_SCALE });
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const fit = () => {
      const scale = Math.min(parent.clientWidth / sceneW, parent.clientHeight / sceneH);
      setSize({ w: Math.floor(sceneW * scale), h: Math.floor(sceneH * scale) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [ref, sceneW, sceneH]);
  return size;
}

export default function GameCanvas({ game, paused, onTick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef<Target | null>(null);
  const pausedRef = useRef(paused);
  const tickRef = useRef(onTick);
  useEffect(() => {
    pausedRef.current = paused;
    tickRef.current = onTick;
  }, [paused, onTick]);
  const { width: sceneW, height: sceneH } = game.layout;
  const size = useFitSize(canvasRef, sceneW, sceneH);

  useEffect(() => {
    const ctx = canvasRef.current!.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let sinceTick = 0;
    let animTime = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        update(game, dt);
        animTime += dt;
      }
      render(ctx, game, animTime, hoverRef.current);
      sinceTick += dt;
      if (sinceTick > 0.1) {
        sinceTick = 0;
        tickRef.current();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [game]);

  const toScene = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * game.layout.width, y: ((e.clientY - r.top) / r.height) * game.layout.height };
  };

  return (
    <canvas
      ref={canvasRef}
      className="scene"
      width={sceneW * ART_SCALE}
      height={sceneH * ART_SCALE}
      style={{ width: size.w, height: size.h }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return; // no hover highlight on touch screens
        const p = toScene(e);
        hoverRef.current = hitTest(game.layout, p.x, p.y);
        e.currentTarget.style.cursor = hoverRef.current ? 'pointer' : 'default';
      }}
      onPointerLeave={() => (hoverRef.current = null)}
      onPointerDown={(e) => {
        if (pausedRef.current) return;
        const p = toScene(e);
        const t = hitTest(game.layout, p.x, p.y);
        if (!t) return;
        // Tapping a guest's table both sends the innkeeper over and gets them chatting.
        if (t.kind === 'table') guestTalks(game, t.index);
        queueTarget(game, t);
      }}
    />
  );
}
