import {Flag, RotateCcw} from 'lucide-react';
import type {Jump} from './ramp';

export function RampPanel({history, onLaunch}: {history: Jump[]; onLaunch: (force: number) => void}) {
  const last = history.at(-1);
  return (
    <div className="jump-panel">
      <div className="jump-trials" aria-label="刚才的试跳">
        {history.map((run, i) => (
          <div
            key={i}
            className={run.sand ? 'sand' : 'road'}
            aria-label={`第${i + 1}次，${run.sand ? '沙地' : '硬路'}，弹簧压了${Math.round(run.pull / 1.25)}%`}
          >
            <span style={{width: Math.max(3, (100 * run.pull) / 125) + '%'}} />
            <Flag size={17} fill="currentColor" style={{left: ((run.landing + 1.78) / 7.59) * 92 + '%'}} />
          </div>
        ))}
      </div>
      <div className="jump-launch" role="group" aria-label="选弹簧的力气，试试看">
        {[30, 65, 107].map((value, i) => (
          <button
            type="button"
            key={value}
            onClick={() => onLaunch(value)}
            aria-label={['轻轻一弹', '中等力气', '用力一弹'][i]}
          >
            {[0, 1, 2].map((j) => (
              <i key={j} data-lit={j <= i} />
            ))}
          </button>
        ))}
        {last && (
          <button type="button" onClick={() => onLaunch(last.pull)} aria-label="用上一次的力气">
            <RotateCcw />
          </button>
        )}
      </div>
    </div>
  );
}
