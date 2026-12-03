import {useLayoutEffect, useRef} from 'react';
import {choiceValue, type Outcome, type Path, type Scenario, type Snapshot} from './rules';

type Props = {scenario: Scenario; state: Snapshot; preview?: Path; alternatives: Path[]; blocked?: Outcome['blocked']; trails: boolean};

export function RoadDrawing({scenario, state, preview, alternatives, blocked, trails}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const repaint = useRef<() => void>(undefined);
  useLayoutEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const draw = () => {
      const width = surface.clientWidth, height = surface.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const pixelWidth = Math.max(1, Math.round(width * scale));
      const pixelHeight = Math.max(1, Math.round(height * scale));
      if (surface.width !== pixelWidth) surface.width = pixelWidth;
      if (surface.height !== pixelHeight) surface.height = pixelHeight;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const lane = Math.max(18, Math.min(36, width * .058));
      const bridge = scenario.roads.find(road => road.checks?.some(rule => rule.kind === 'span'));
      function line(from: string, to: string, color: string, weight: number, dash: number[] = []) {
        const a = scenario.stops.find(stop => stop.id === from);
        const b = scenario.stops.find(stop => stop.id === to);
        if (!a || !b) return;
        ctx!.beginPath();
        ctx!.lineWidth = weight;
        ctx!.lineCap = 'round';
        ctx!.strokeStyle = color;
        ctx!.setLineDash(dash);
        ctx!.moveTo(a.x * width / 100, a.y * height / 100);
        ctx!.lineTo(b.x * width / 100, b.y * height / 100);
        ctx!.stroke();
      }
      if (bridge) {
        const a = scenario.stops.find(stop => stop.id === bridge.from)!;
        const b = scenario.stops.find(stop => stop.id === bridge.to)!;
        const span = bridge.checks?.find(rule => rule.kind === 'span');
        const required = span?.kind === 'span' ? span.min : 4;
        const gap = (b.x - a.x) * width / 100 * (.56 + (required - 4) * .12);
        const start = (a.x + b.x) * width / 200 - gap / 2;
        const center = (a.y + b.y) * height / 200;
        ctx.fillStyle = '#4c9390';
        ctx.fillRect(start, 0, gap, height);
        ctx.fillStyle = '#a8cbac';
        for (let y = 10; y < height; y += 24) ctx.fillRect(start + 5, y, Math.max(2, gap - 10), 1);
        const length = gap * Math.min(1.2, choiceValue(scenario, state, 'span') / required);
        const post = choiceValue(scenario, state, 'support');
        ctx.fillStyle = '#ac8e62';
        if (post) {
          ctx.fillRect(start + gap / 2 - 4, center - lane * .74, 8, lane * 1.48);
          ctx.fillStyle = '#ead59a';
          ctx.fillRect(start + gap / 2 - 4, center - lane * .74, 8, 4);
        }
        ctx.fillStyle = choiceValue(scenario, state, 'strength') >= 3 ? '#876441' : '#d3ae68';
        ctx.fillRect(start - lane / 3, center - lane / 3, length + lane / 3, lane * 2 / 3);
        ctx.fillStyle = '#815d35';
        for (let x = start; x < start + length; x += 8) ctx.fillRect(x, center - lane / 3, 1, lane * 2 / 3);
        if (blocked?.road === bridge.id) {
          ctx.strokeStyle = '#eb9564'; ctx.lineWidth = 3;
          ctx.strokeRect(start - 2, center - lane / 2, Math.max(length, 12) + 2, lane);
        }
      }
      for (const road of scenario.roads) {
        if (road === bridge) continue;
        if (scenario.freeDraw) {
          line(road.from, road.to, '#96734d36', 1.5, [2, 7]);
          continue;
        }
        const weight = road.width === 1 ? lane * .71 : lane;
        line(road.from, road.to, '#a0ab83', weight + 7);
        line(road.from, road.to, '#e4dcb8', weight + 4);
        const tone = road.wet ? '#587780' : road.width === 1 ? '#67756a' : '#485e56';
        line(road.from, road.to, tone, weight);
      }
      for (const road of scenario.roads) {
        if (road === bridge) continue;
        const stopped = blocked?.road === road.id;
        const closed = road.closed || road.checks?.some(rule => rule.kind === 'choice' && state.choices[rule.control] !== rule.equals);
        const active = preview?.roads.includes(road.id);
        const offered = alternatives.some(path => path.roads.includes(road.id));
        if (scenario.freeDraw && !active && !offered) continue;
        line(road.from, road.to, stopped ? '#f09465' : active ? '#ffe08e' : offered ? '#cddce7' : closed ? '#e8a378' : '#cbd3b7',
          stopped || active ? 3.5 : offered ? 2.5 : 1.5, [5, 6]);
        if (road.oneWay) {
          const a = scenario.stops.find(stop => stop.id === road.from)!;
          const b = scenario.stops.find(stop => stop.id === road.to)!;
          const angle = Math.atan2((b.y - a.y) * height, (b.x - a.x) * width);
          ctx.save();
          ctx.translate((a.x + b.x) * width / 200, (a.y + b.y) * height / 200);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.setLineDash([]);
          ctx.strokeStyle = '#f4dda0'; ctx.lineWidth = 3;
          ctx.moveTo(-5, -6); ctx.lineTo(2, 0); ctx.lineTo(-5, 6);
          ctx.stroke();
          ctx.restore();
        }
      }
      alternatives.forEach((path, index) => {
        const branch = path.roads.find(id => alternatives.every(other => other === path || !other.roads.includes(id)));
        const road = scenario.roads.find(candidate => candidate.id === (branch ?? path.roads.at(-1)));
        if (!road || road === bridge) return;
        const a = scenario.stops.find(stop => stop.id === road.from)!;
        const b = scenario.stops.find(stop => stop.id === road.to)!;
        const x = (a.x + b.x) * width / 200;
        const y = (a.y + b.y) * height / 200;
        ctx.beginPath();
        ctx.setLineDash([]);
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fillStyle = path === preview ? '#ffe08e' : '#eef1e6';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#2e483f';
        ctx.stroke();
        ctx.fillStyle = '#263e34';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(index + 1), x, y + .5);
      });
      if (trails) {
        for (const run of state.runs) {
          if (!run.points) {
            run.stops.slice(1).forEach((to, index) => {
              line(run.stops[index], to, run.ink ?? '#ddb355', run.tread === 'circle' ? 4 : 6, [run.tread === 'circle' ? 1 : 5, 8]);
            });
            continue;
          }
          ctx.beginPath();
          ctx.setLineDash(run.tread === 'circle' ? [1, 6] : [5, 5]);
          ctx.lineCap = 'round';
          ctx.strokeStyle = run.ink ?? '#375a46';
          ctx.lineWidth = run.tread === 'circle' ? 4 : 6;
          run.points.forEach(({x, y}, index) => {
            if (index === 0) ctx.moveTo(x * width, y * height);
            else ctx.lineTo(x * width, y * height);
          });
          ctx.stroke();
        }
      }
    };
    repaint.current = draw;
    draw();
  }, [scenario, state, preview, alternatives, blocked, trails]);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => repaint.current?.());
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={canvas} className="workshop-roads" aria-hidden="true"/>;
}
