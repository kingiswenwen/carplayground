import {describe, expect, it} from 'vitest';
import {
  dispatchMissions, dispatchPaths, isDispatchComplete, newDispatchSession,
  recordDispatchMove, tryDispatch, undoDispatchMove, type DispatchCar, type Stop,
} from '../src/domain/dispatch';

type Session = ReturnType<typeof newDispatchSession>;
type Route = ReturnType<typeof dispatchPaths>[number]['choice'];
function move(session: Session, car: DispatchCar, to: Stop, choice?: Route) {
  const mission = dispatchMissions[session.mission];
  const path = dispatchPaths(mission, session.positions[car]!, to).find(path => path.choice === choice)!;
  const result = tryDispatch(mission, session.positions, car, path);
  return {result, next: recordDispatchMove(session, car, result.visited.at(-1)!)};
}

describe('小镇调度', () => {
  it('入门车只有一条路，可以停好并撤回', () => {
    const start = newDispatchSession();
    const {next, result} = move(start, 'short', 'first');
    expect(result.visited).toEqual(['west', 'first']);
    expect(isDispatchComplete(dispatchMissions[0], next.positions)).toBe(true);
    expect(undoDispatchMove(next)).toEqual(start);
  });

  it('长车试短位或被占的长位，停在阻挡前且能单独撤回', () => {
    const start = newDispatchSession(1);
    const {next: shortParked} = move(start, 'short', 'large');
    const shortBay = move(shortParked, 'long', 'small');
    expect(shortBay.result.obstacle).toEqual({reason: 'too-short', approach: 'se', at: 'small'});
    const occupied = move(shortParked, 'long', 'large');
    expect(occupied.result.obstacle).toEqual({reason: 'occupied', approach: 'ne', at: 'large'});
    expect(occupied.next.positions).toEqual({short: 'large', long: 'ne'});
    expect(undoDispatchMove(occupied.next)).toEqual(shortParked);
    const {next: reassigned} = move(shortParked, 'short', 'small');
    const {next: complete} = move(reassigned, 'long', 'large');
    expect(isDispatchComplete(dispatchMissions[1], complete.positions)).toBe(true);
  });

  it('封路与等待车辆分别阻拦试跑，换路或换出发顺序都能完成', () => {
    const start = newDispatchSession(2);
    expect(move(start, 'short', 'small', 'middle').result.obstacle)
      .toEqual({reason: 'closed', approach: 'mid', at: 'east'});
    expect(move(start, 'short', 'small', 'lower').result.obstacle)
      .toEqual({reason: 'occupied', approach: 'west', at: 'sw'});
    expect(move(start, 'long', 'large', 'upper').result.obstacle)
      .toEqual({reason: 'occupied', approach: 'sw', at: 'west'});

    const {next: shortFirst} = move(start, 'short', 'small', 'upper');
    const {next: viaUpper} = move(shortFirst, 'long', 'large', 'upper');
    const {next: longFirst} = move(start, 'long', 'large', 'lower');
    const {next: viaLower} = move(longFirst, 'short', 'small', 'lower');
    expect(isDispatchComplete(dispatchMissions[2], viaUpper.positions)).toBe(true);
    expect(isDispatchComplete(dispatchMissions[2], viaLower.positions)).toBe(true);
    expect(viaUpper.moves[1]).not.toEqual(viaLower.moves[1]);
  });
});
