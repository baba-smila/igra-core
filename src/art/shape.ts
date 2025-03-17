import { DrawingContext } from '@core/runtime/types/DrawingContext.js';

// LOW: Add more shapes

export type Shape =
  | 'circle'
  | 'triangle'
  | 'square'
  | 'pentagon'
  | 'hexagon'
  | 'heptagon'
  | 'octagon'
  | 'nonagon'
  | 'decagon';

export const Shapes: Shape[] = [
  'circle',
  'triangle',
  'square',
  'pentagon',
  'hexagon',
  'heptagon',
  'octagon',
  'nonagon',
  'decagon',
];

export function drawShape(
  context: DrawingContext,
  shape: Shape,
  radius: number,
) {
  switch (shape) {
    case 'circle':
      drawCircle(context, radius);
      break;
    case 'square':
      drawSquare(context, radius);
      break;
    case 'triangle':
      drawPolygon(context, 3, radius);
      break;
    case 'pentagon':
      drawPolygon(context, 5, radius);
      break;
    case 'hexagon':
      drawPolygon(context, 6, radius);
      break;
    case 'heptagon':
      drawPolygon(context, 7, radius);
      break;
    case 'octagon':
      drawPolygon(context, 8, radius);
      break;
    case 'nonagon':
      drawPolygon(context, 9, radius);
      break;
    case 'decagon':
      drawPolygon(context, 10, radius);
      break;
  }
}

function drawCircle({ d2 }: DrawingContext, radius: number) {
  d2.beginPath();
  d2.arc(0, 0, radius, 0, 2 * Math.PI);
  d2.fill();
}

export function drawPolygon(
  { d2 }: DrawingContext,
  sides: number,
  radius: number,
) {
  if (sides < 3) return; // A polygon must have at least 3 sides

  const angle = (2 * Math.PI) / sides; // The angle between each vertex

  d2.beginPath();
  for (let i = 0; i < sides; i++) {
    const px = radius * Math.cos(i * angle);
    const py = radius * Math.sin(i * angle);
    d2.lineTo(px, py);
  }
  d2.closePath();
  d2.fill();
}

function drawSquare({ d2 }: DrawingContext, radius: number) {
  const sideLength = radius * Math.sqrt(2); // Calculate the side length of the square
  const halfSide = sideLength / 2;

  // p.rect(halfSide, halfSide, sideLength, sideLength);
  d2.fillRect(halfSide, halfSide, sideLength, sideLength);
}
