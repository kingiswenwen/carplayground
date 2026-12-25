import {World} from './world';
import type {Motor} from './motor';
import {makeDirt, type DirtState} from './stains';
import {friend} from './friends';
import {loadValue, originalToy, saveValue} from './trip';

/** A spot is attached to a specific body in its own local coordinates. */
export function carry(w: World, car: Motor) {
  const active = w.id === 'trail' || w.trip.mud > 0.01;
  const saved = loadValue<{dirt?: DirtState[]}>('places/H03/town/' + w.trip.model, {});
  const stages = Array.from({length: 12}, (_, i): DirtState => {
    if (w.trip.mud <= 0.01) return 3;
    const s = Array.isArray(saved.dirt) ? saved.dirt[i] : 0;
    return s === 1 || s === 2 || s === 3 ? s : 0;
  });
  const coat = active ? makeDirt(w.k, car, stages) : null;
  if (coat) w.beforeDraw.add(coat.sync);
  const actor =
    w.trip.guest && !['creek', 'draw', 'T03', 'T02', 'H02', 'H03'].includes(w.id)
      ? friend(w.k, car.body)
      : null;
  if (actor) {
    actor.root.position.set(
      w.trip.model === originalToy ? -1.31 : -0.257,
      w.trip.model === originalToy ? 1.115 : car.roof / car.group.scale.x + 0.016,
      0,
    );
    actor.root.rotation.y = 0.468;
    actor.root.scale.setScalar(0.556);
    w.update((t) => actor.animate(t, false, false, w.quiet));
  }
  return (dirty: boolean) => {
    if (!coat) return;
    coat.marks.forEach((m) => m.set(dirty ? 0 : 3));
    saveValue('places/H03/town/' + w.trip.model, null);
    w.trip.mud = dirty ? 1 : 0;
    w.moved();
  };
}
