import { DrawingContext } from '@igrajs/core/types/DrawingContext.js';

// TODO: Add more shapes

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
  dContext: DrawingContext,
  shape: Shape,
  radius: number,
) {
  switch (shape) {
    case 'circle':
      drawCircle(dContext, radius);
      break;
    case 'square':
      drawSquare(dContext, radius);
      break;
    case 'triangle':
      drawPolygon(dContext, 3, radius);
      break;
    case 'pentagon':
      drawPolygon(dContext, 5, radius);
      break;
    case 'hexagon':
      drawPolygon(dContext, 6, radius);
      break;
    case 'heptagon':
      drawPolygon(dContext, 7, radius);
      break;
    case 'octagon':
      drawPolygon(dContext, 8, radius);
      break;
    case 'nonagon':
      drawPolygon(dContext, 9, radius);
      break;
    case 'decagon':
      drawPolygon(dContext, 10, radius);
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
