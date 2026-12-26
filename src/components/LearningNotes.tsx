import {activityIdea} from '../domain/learning';
import {isToy} from '../game/playroom/shelf';
import type {SessionRecord} from '../services/storage';

export function LearningNotes({records}: {records: readonly SessionRecord[]}) {
  const recent = records
    .filter(
      (r) => r.toy && isToy(r.toy) && r.summary && (r.state === 'completed' || r.state === 'participated'),
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 3);
  if (!recent.length) return null;
  return (
    <section className="parent-card full-width learning-notes">
      <h2>从小镇玩到家里</h2>
      <p>选一个孩子刚玩过的场景，让孩子先猜一猜，再动手试。下面只记录游戏里发生的事。</p>
      <div>
        {recent.map((r) => {
          const item = activityIdea(r.toy!, r.book);
          return (
            <article key={r.id}>
              <small>
                {new Date(r.startedAt).toLocaleDateString('zh-CN')} · {item.title}
              </small>
              <h3>{item.skill}</h3>
              <p>{r.summary}</p>
              <strong>一起试试</strong>
              <p>{item.tryAtHome}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
