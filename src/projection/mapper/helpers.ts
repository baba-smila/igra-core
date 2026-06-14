// import p5 from 'p5';

// export interface Point {
//   x: number;
//   y: number;
// }

// export interface Offset {
//   x: number;
//   y: number;
// }

// export function inside(
//   point: Point,
//   polygon: Point[],
//   offset: Offset,
// ): boolean {
//   // ray-casting algorithm based on
//   // https://wrf.ecse.rpi.edu/Research/Short_Notes/pnpoly.html/pnpoly.html

//   const x = point.x,
//     y = point.y;

//   let inside = false;
//   for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
//     const xi = polygon[i].x + offset.x,
//       yi = polygon[i].y + offset.y;
//     const xj = polygon[j].x + offset.x,
//       yj = polygon[j].y + offset.y;

//     const intersect =
//       yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
//     if (intersect) inside = !inside;
//   }

//   return inside;
// }

// export function getRandomizedColor(
//   id: number,
//   type: string | null,
//   p5: p5,
// ): any {
//   const shapeOffset = type ? type[0].charCodeAt(0) : 2;
//   const offset = (1 + id) * 88 + shapeOffset * 80;
//   // a kind of wack hash function (?) for randomized color
//   // based on parent (so all 4 control points are same color)
//   p5.colorMode(p5.HSB, 255);
//   const col = p5.color(offset % 255, 255, 255);
//   p5.colorMode(p5.RGB, 255);
//   return col;
// }

// export function getPercent(p5: p5, seconds: number = 1): number {
//   seconds = p5.constrain(seconds, 0.1, 100);
//   // 60 frames / second
//   const per = (p5.frameCount / (60 * seconds)) % 1;
//   // console.log(frameCount / (60*seconds), per)
//   return per;
// }

// export function getPercentWave(
//   p5: p5,
//   seconds: number = 1,
//   offset: number = 0,
// ): number {
//   seconds = p5.constrain(seconds, 0.01, 100);
//   const per =
//     0.5 + 0.5 * p5.sin((p5.frameCount / (60 * seconds)) * 2 * p5.PI + offset);
//   return per;
// }
