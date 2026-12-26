import {
  Apple,
  Backpack,
  CircleDot,
  CakeSlice,
  CarFront,
  CircleDashed,
  CircleHelp,
  Droplets,
  File,
  FlagTriangleRight,
  Flower2,
  Flashlight,
  Leaf,
  Link2,
  Milk,
  MoveRight,
  Rabbit,
  Ship,
  Sparkles,
  Star,
  Sun,
  Umbrella,
  Volleyball,
  Bubbles,
  RectangleHorizontal,
} from 'lucide-react';
import type {Clue} from '../../domain/experiments';

// Match the icons to the real objects. A hollow ring stays visible until that
// particular object changes state. Shape and fill work without reading a number.
const shapes = {
  apple: Apple,
  bag: Backpack,
  cake: CakeSlice,
  ball: Volleyball,
  rabbit: Rabbit,
  water: Milk,
  paper: File,
  star: Star,
  leaf: Leaf,
  sun: Sun,
  flower: Flower2,
  plank: RectangleHorizontal,
  car: CarFront,
  waterDrop: Droplets,
  soap: Bubbles,
  shine: Sparkles,
  wheel: CircleDot,
  flag: FlagTriangleRight,
  boat: Ship,
  umbrella: Umbrella,
  link: Link2,
  lamp: Flashlight,
  arrow: MoveRight,
  question: CircleHelp,
};
const faces = {duck: '🐥', bear: '🐻', dinosaur: '🦕'};
export function Clues({items}: {items: Clue[]}) {
  return (
    <span className="town-clues" aria-hidden="true">
      {items.map(({icon, filled, selected}, i) => {
        const Shape = icon in shapes ? shapes[icon as keyof typeof shapes] : CircleDashed;
        return (
          <span key={i} data-token={icon} data-filled={filled} data-selected={selected}>
            {icon in faces ? faces[icon as keyof typeof faces] : <Shape size={21} strokeWidth={2.6} />}
          </span>
        );
      })}
    </span>
  );
}
