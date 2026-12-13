import { useEffect, useRef, useState } from 'react';
import { guestTalks, queueTarget, update, type GameState, type Target } from '../game/engine';
import { SCREEN_H, SCREEN_W } from '../game/layout';
import { hitTest, render } from '../game/render';

interface Props {
  game: GameState;
  paused: boolean;
  /** Called about ten times a second so the HUD can refresh. */
  onTick: () => void;
}

function useIntegerScale(): number {
  const calc = () => Math.max(1, Math.min(Math.floor((window.innerWidth - 32) / SCREEN_W), Math.floor((window.innerHeight - 190) / SCREEN_H)));
  const [scale, setScale] = useState(calc);
  useEffect(() => {
    const onResize = () => setScale(calc());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return scale;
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
  const scale = useIntegerScale();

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

  const toScene = (e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SCREEN_W, y: ((e.clientY - r.top) / r.height) * SCREEN_H };
  };

  return (
    <canvas
      ref={canvasRef}
      className="scene"
      width={SCREEN_W}
      height={SCREEN_H}
      style={{ width: SCREEN_W * scale, height: SCREEN_H * scale }}
      onMouseMove={(e) => {
        const p = toScene(e);
        hoverRef.current = hitTest(p.x, p.y);
        e.currentTarget.style.cursor = hoverRef.current ? 'pointer' : 'default';
      }}
      onMouseLeave={() => (hoverRef.current = null)}
      onPointerDown={(e) => {
        if (pausedRef.current) return;
        const p = toScene(e);
        const t = hitTest(p.x, p.y);
        if (!t) return;
        // Clicking a guest's table both sends the innkeeper over and gets them chatting.
        if (t.kind === 'table') guestTalks(game, t.index);
        queueTarget(game, t);
      }}
    />
  );
}
