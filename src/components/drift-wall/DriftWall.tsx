import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './DriftWall.css';

export interface DriftWallItem {
  image: string;
  title?: string;
  href?: string;
}

export interface DriftWallProps {
  items?: DriftWallItem[];
  columns?: number;
  tileWidth?: number;
  tileHeight?: number;
  gap?: number;
  radius?: number;
  tilt?: number;
  turn?: number;
  roll?: number;
  perspective?: number;
  depth?: number;
  speed?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  variance?: number;
  parallax?: number;
  paused?: boolean;
  pauseOnHover?: boolean;
  lift?: number;
  fade?: number;
  dim?: number;
  grayscale?: boolean;
  overlayColor?: string;
  className?: string;
  style?: CSSProperties;
  onTileClick?: (item: DriftWallItem, colIndex: number, itemIndex: number, event?: React.MouseEvent) => void;
}

interface ColumnMeta {
  copyHeight: number;
  copies: number;
}

const DEFAULT_ITEMS: DriftWallItem[] = Array.from({ length: 15 }, (_, i) => {
  const ids = [1015, 1025, 1039, 1043, 1044, 1050, 1062, 1069, 1074, 1080, 1084, 106, 110, 133, 164];
  return {
    image: `https://picsum.photos/id/${ids[i % ids.length]}/600/400`,
    title: `Tile ${i + 1}`,
    href: undefined
  };
});

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const columnFactor = (index: number, variance: number): number => {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1;
  return 1 + variance * pseudo;
};

const DriftWall = ({
  items = DEFAULT_ITEMS,
  columns = 5,
  tileWidth = 200,
  tileHeight = 132,
  gap = 18,
  radius = 14,
  tilt = 16,
  turn = -14,
  roll = 0,
  perspective = 1200,
  depth = 120,
  speed = 42,
  direction = 'up',
  variance = 0.45,
  parallax = 0.6,
  paused = false,
  pauseOnHover = false,
  lift = 64,
  fade = 0.6,
  dim = 0.55,
  grayscale = false,
  overlayColor = '#000000ff',
  className = '',
  style,
  onTileClick
}: DriftWallProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);

  const offsetsRef = useRef<number[]>([]);
  const velocitiesRef = useRef<number[]>([]);
  const hoveredColRef = useRef<number>(-1);
  const wallHoveredRef = useRef<boolean>(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pointerDampedRef = useRef({ x: 0, y: 0 });
  const lastTsRef = useRef<number | null>(null);

  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const activeTile = useRef<HTMLElement | null>(null);
  const [reduced, setReduced] = useState(prefersReducedMotion);

  const isHorizontal = direction === 'left' || direction === 'right';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const columnItems = useMemo<DriftWallItem[][]>(() => {
    const cols: DriftWallItem[][] = Array.from({ length: columns }, () => []);
    items.forEach((item, i) => cols[i % columns].push(item));
    return cols.map(col => (col.length ? col : items.slice(0, 1)));
  }, [items, columns]);

  const columnMeta = useMemo<ColumnMeta[]>(() => {
    const unit = isHorizontal ? tileWidth + gap : tileHeight + gap;
    const targetDimension = isHorizontal ? containerSize.width : containerSize.height;
    return columnItems.map(col => {
      const copyHeight = Math.max(unit, col.length * unit);
      const copies = Math.max(2, Math.ceil((targetDimension * 2.2) / copyHeight) + 1);
      return { copyHeight, copies };
    });
  }, [columnItems, tileHeight, tileWidth, gap, containerSize, isHorizontal]);

  useLayoutEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerSize({
        width: entry.contentRect.width || 800,
        height: entry.contentRect.height || 600
      });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const baseVelocities = useMemo<number[]>(() => {
    const dirSign = direction === 'up' || direction === 'left' ? 1 : -1;
    return columnItems.map((_, c) => {
      const altSign = c % 2 === 0 ? 1 : -1;
      return speed * columnFactor(c, variance) * dirSign * altSign;
    });
  }, [columnItems, speed, direction, variance]);

  const userScrollTimeRef = useRef<{ [colIndex: number]: number }>({});
  const scrollVelocityRef = useRef<number[]>([]);
  const layoutKeyRef = useRef('');

  const release = useCallback(() => {
    activeTile.current?.classList.remove('is-active');
    activeTile.current = null;
    hoveredColRef.current = -1;
  }, []);

  // Preserve live scroll positions across minor container resizes (e.g. mobile address bar).
  useLayoutEffect(() => {
    const key = `${columnMeta.length}:${isHorizontal}`;
    if (layoutKeyRef.current !== key) {
      layoutKeyRef.current = key;
      offsetsRef.current = columnMeta.map((meta, c) => meta.copyHeight * ((c * 0.37) % 1));
      scrollVelocityRef.current = columnMeta.map(() => 0);
      velocitiesRef.current = columnItems.map(() => 0);
      release();
    } else {
      offsetsRef.current = columnMeta.map((meta, c) => {
        const prev = offsetsRef.current[c] ?? meta.copyHeight * ((c * 0.37) % 1);
        return ((prev % meta.copyHeight) + meta.copyHeight) % meta.copyHeight;
      });
    }
  }, [columnMeta, columnItems, isHorizontal, release]);

  const applyPlaneTransform = useCallback(
    (px: number, py: number) => {
      const plane = planeRef.current;
      if (!plane) return;
      plane.style.transform =
        `translate(-50%, -50%) scale(1.25) ` +
        `rotateX(${tilt + py}deg) rotateY(${turn + px}deg) rotateZ(${roll}deg) ` +
        `translateZ(${-depth}px)`;
    },
    [tilt, turn, roll, depth]
  );

  // Leave ordinary vertical scrolling to the page so the invitation below is reachable.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || reduced || paused) return;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented || !(event.target instanceof Element)) return;
      if (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      const column = event.target.closest<HTMLElement>('.drift-wall__col');
      if (!column) return;
      const index = Number(column.dataset.colIndex);
      event.preventDefault();
      const impulse = Math.max(-600, Math.min(600, (event.deltaX || event.deltaY) * 5));
      scrollVelocityRef.current[index] = (scrollVelocityRef.current[index] || 0) + impulse;
      userScrollTimeRef.current[index] = performance.now();
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [reduced, paused]);

  useLayoutEffect(() => {
    const applyTrackOffsets = () => {
      for (let c = 0; c < trackRefs.current.length; c++) {
        const el = trackRefs.current[c];
        const meta = columnMeta[c];
        if (el && meta) {
          el.style.transform = isHorizontal
            ? `translate3d(${-(offsetsRef.current[c] ?? 0)}px, 0, 0)`
            : `translate3d(0, ${-(offsetsRef.current[c] ?? 0)}px, 0)`;
        }
      }
    };

    applyPlaneTransform(pointerDampedRef.current.x, pointerDampedRef.current.y);
    applyTrackOffsets();
    if (reduced || paused) return;

    let inView = true;
    const container = containerRef.current;
    const stop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTsRef.current = null;
    };

    const animate = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, Math.max(0, ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;

      if (parallax > 0) {
        const maxTilt = parallax * 8;
        const targetX = pointerRef.current.x * maxTilt;
        const targetY = -pointerRef.current.y * maxTilt;
        const damp = 1 - Math.exp(-dt / 0.12);
        pointerDampedRef.current.x += (targetX - pointerDampedRef.current.x) * damp;
        pointerDampedRef.current.y += (targetY - pointerDampedRef.current.y) * damp;
        applyPlaneTransform(pointerDampedRef.current.x, pointerDampedRef.current.y);
      }

      for (let c = 0; c < trackRefs.current.length; c++) {
        const meta = columnMeta[c];
        if (!meta) continue;
        const hoverPaused = wallHoveredRef.current && pauseOnHover;
        const factor = hoverPaused || hoveredColRef.current === c ? 0 : 1;
        const target = baseVelocities[c] * factor;

        const ease = 1 - Math.exp(-dt / (target === 0 ? 0.16 : 0.28));
        velocitiesRef.current[c] += (target - velocitiesRef.current[c]) * ease;

        const isUserScrolling = ts - (userScrollTimeRef.current[c] || -Infinity) < 600;
        if (isUserScrolling) {
          const friction = Math.exp(-dt / 0.18);
          scrollVelocityRef.current[c] = (scrollVelocityRef.current[c] || 0) * friction;

          let next = (offsetsRef.current[c] ?? 0) + (scrollVelocityRef.current[c] || 0) * dt;
          next = ((next % meta.copyHeight) + meta.copyHeight) % meta.copyHeight;
          offsetsRef.current[c] = next;
        } else {
          scrollVelocityRef.current[c] = 0;
          let next = (offsetsRef.current[c] ?? 0) + velocitiesRef.current[c] * dt;
          next = ((next % meta.copyHeight) + meta.copyHeight) % meta.copyHeight;
          offsetsRef.current[c] = next;
        }

        const el = trackRefs.current[c];
        if (el) {
          el.style.transform = isHorizontal
            ? `translate3d(${-(offsetsRef.current[c] ?? 0)}px, 0, 0)`
            : `translate3d(0, ${-(offsetsRef.current[c] ?? 0)}px, 0)`;
        }
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    const syncRunning = () => {
      if (inView && !document.hidden) {
        if (rafRef.current === null) rafRef.current = requestAnimationFrame(animate);
      } else {
        stop();
      }
    };

    const io = container && 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          syncRunning();
        })
      : null;
    if (io && container) io.observe(container);
    document.addEventListener('visibilitychange', syncRunning);
    syncRunning();

    return () => {
      stop();
      io?.disconnect();
      document.removeEventListener('visibilitychange', syncRunning);
    };
  }, [baseVelocities, columnMeta, pauseOnHover, parallax, reduced, paused, isHorizontal, applyPlaneTransform]);

  // Hover affects just one tile. Avoid re-rendering every copy on pointer moves.
  const activate = useCallback((tile: HTMLElement, index: number) => {
    if (activeTile.current === tile) return;
    release();
    activeTile.current = tile;
    tile.classList.add('is-active');
    hoveredColRef.current = index;
  }, [release]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      if (parallax > 0 && !reduced) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          pointerRef.current = {
            x: (e.clientX - rect.left) / rect.width - 0.5,
            y: (e.clientY - rect.top) / rect.height - 0.5
          };
        }
      }
      const tile = e.target instanceof Element ? (e.target.closest('[data-tile-id]') as HTMLElement | null) : null;
      if (tile) activate(tile, Number(tile.dataset.col));
      else release();
    },
    [activate, parallax, reduced, release]
  );

  const handlePointerLeaveWall = useCallback((): void => {
    wallHoveredRef.current = false;
    pointerRef.current = { x: 0, y: 0 };
    release();
  }, [release]);

  const cssVars = useMemo<CSSProperties>(
    () =>
      ({
        '--dw-tile-w': `${tileWidth}px`,
        '--dw-tile-h': `${tileHeight}px`,
        '--dw-gap': `${gap}px`,
        '--dw-radius': `${radius}px`,
        '--dw-perspective': `${perspective}px`,
        '--dw-lift': `${lift}px`,
        '--dw-dim': dim,
        '--dw-gray': grayscale ? 1 : 0,
        '--dw-overlay': overlayColor,
        '--dw-edge': `${Math.max(0, (1 - fade) * 100)}%`,
        ...style
      }) as CSSProperties,
    [tileWidth, tileHeight, gap, radius, perspective, lift, dim, grayscale, overlayColor, fade, style]
  );

  const renderTile = (item: DriftWallItem, id: string, colIndex: number, itemIndex: number) => {
    const inner = (
      <span className="drift-wall__inner">
        <img src={item.image} alt={item.title ?? ''} loading="lazy" decoding="async" draggable={false} />
        <span className="drift-wall__overlay" aria-hidden="true" />
      </span>
    );
    const commonProps = {
      className: 'drift-wall__tile',
      'data-tile-id': id,
      'data-col': colIndex,
      style: isHorizontal ? {
        width: `calc(var(--dw-tile-w) + var(--dw-gap))`,
        height: `calc(var(--dw-tile-h) + var(--dw-gap))`
      } : undefined,
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        release();
        onTileClick?.(item, colIndex, itemIndex, e);
      },
      onFocus: (event: React.FocusEvent<HTMLElement>) => activate(event.currentTarget, colIndex),
      onBlur: release
    };
    if (item.href) {
      return (
        <a key={id} href={item.href} target="_blank" rel="noreferrer noopener" {...commonProps}>
          {inner}
        </a>
      );
    }
    return (
      <button key={id} type="button" tabIndex={-1} onMouseDown={event => event.preventDefault()}
        aria-label={item.title ?? 'tile'} {...commonProps}>
        {inner}
      </button>
    );
  };

  const rootClass = ['drift-wall', reduced ? 'drift-wall--reduced' : '', className].filter(Boolean).join(' ');

  return (
    <div
      ref={containerRef}
      className={rootClass}
      style={cssVars}
      onPointerMove={handlePointerMove}
      onPointerEnter={e => {
        if (e.pointerType !== 'touch') wallHoveredRef.current = true;
      }}
      onPointerLeave={handlePointerLeaveWall}
      onPointerCancel={handlePointerLeaveWall}
      role="group"
      aria-label="Drifting wall of tiles"
    >
      <div
        ref={planeRef}
        className="drift-wall__plane"
        style={{
          // Centre a fixed overscan area, independent of the length of the repeated tracks.
          width: isHorizontal ? '160%' : 'max-content',
          height: isHorizontal ? 'max-content' : '160%',
          flexDirection: isHorizontal ? 'column' : 'row'
        }}
      >
        {columnItems.map((col, c) => {
          const meta = columnMeta[c];
          const copies = Array.from({ length: meta?.copies || 2 });
          return (
            <div
              className="drift-wall__col"
              key={`col-${c}`}
              data-col-index={c}
              onPointerEnter={e => {
                if (e.pointerType !== 'touch') hoveredColRef.current = c;
              }}
              onPointerLeave={() => {
                if (hoveredColRef.current === c) {
                  hoveredColRef.current = -1;
                }
              }}
              style={isHorizontal ? {
                width: 'auto',
                height: 'calc(var(--dw-tile-h) + var(--dw-gap))',
                display: 'flex'
              } : undefined}
            >
              <div
                className="drift-wall__track"
                style={isHorizontal ? {
                  display: 'flex',
                  flexShrink: 0,
                  flexDirection: 'row'
                } : undefined}
                ref={el => {
                  trackRefs.current[c] = el;
                }}
              >
                {copies.map((_, copyIndex) =>
                  col.map((item, itemIndex) => renderTile(item, `${c}-${copyIndex}-${itemIndex}`, c, itemIndex))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DriftWall;
