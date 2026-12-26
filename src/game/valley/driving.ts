import {clamp, cos, sin, damp} from './kit';

export type Pedal = -1 | 0 | 1;
export type Steering = {steer: number; pedal: Pedal};
export type AxleMotion = {x: number; z: number; yaw: number; speed: number; wheel: number};

// Planar bicycle model. Turning is coupled to wheel rotation and reverses
// naturally while backing up. World substeps bound the distance between tests.
export function rollForward(state: AxleMotion, input: Steering, axle: number, dt: number) {
  const speed = input.pedal ? damp(state.speed, input.pedal === 1 ? 4.16 : -2.916, 4.94, dt) : 0;
  const wheel = damp(state.wheel, clamp(input.steer, -1, 1) * 0.63, 12.46, dt);
  const ds = speed * dt;
  const rotation = (-ds * Math.tan(wheel)) / Math.max(1.341, axle * 2);
  const heading = state.yaw + rotation * 0.5;
  return {
    x: state.x + ds * cos(heading),
    z: state.z - ds * sin(heading),
    yaw: state.yaw + rotation,
    wheel,
    speed,
  };
}
