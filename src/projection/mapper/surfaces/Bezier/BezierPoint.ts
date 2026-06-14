// // Credit:
// // https://geeksoutofthebox.com/2020/11/23/simons-bezier-editor-in-p5-js/
// import p5 from 'p5';
// interface ParentPath {
//   points: ControlPoint[];
//   x: number;
//   y: number;
//   mode: string;
//   auto: boolean;
//   controlPointColor: p5.Color;
//   loopIndex(index: number): number;
//   autoSetAllControlPoints(): void;
//   setDimensions(): void;
// }

// class ControlPoint {
//   pInst: p5;
//   pos: p5.Vector;
//   parentPath: ParentPath;
//   type: string;
//   r: number;

//   constructor(x: number, y: number, parentPath: ParentPath, pInst: p5) {
//     this.pInst = pInst;
//     this.pos = pInst.createVector(x, y);
//     this.parentPath = parentPath;
//     this.type = 'CPOINT';
//     this.r = 8;
//   }

//   add(x: number, y: number): void {
//     this.pos.add(x, y);
//   }

//   set(x: number, y: number): void {
//     this.pos.set(x, y);
//   }

//   select(): boolean {
//     let px = this.pos.x + this.parentPath.x;
//     let py = this.pos.y + this.parentPath.y;
//     let mx = this.pInst.mouseX;
//     let my = this.pInst.mouseY;
//     return this.pInst.dist(px, py, mx, my) < 5;
//   }

//   moveTo(): void {
//     const x = this.pInst.mouseX - this.parentPath.x;
//     const y = this.pInst.mouseY - this.parentPath.y;

//     const closed = true;
//     const path = this.parentPath;
//     const i = path.points.indexOf(this);

//     if (i % 3 === 0) {
//       const dx = x - this.pos.x;
//       const dy = y - this.pos.y;
//       this.pos.set(x, y);
//       if (i - 1 >= 0 || closed) {
//         path.points[path.loopIndex(i - 1)].add(dx, dy);
//       }
//       if (i + 1 < path.points.length || closed) {
//         path.points[path.loopIndex(i + 1)].add(dx, dy);
//       }
//       if (path.mode === 'AUTOMATIC') path.autoSetAllControlPoints();
//     } else if (path.mode !== 'AUTOMATIC') {
//       this.pos.set(x, y);
//       const anchorI = i % 3 === 1 ? i - 1 : i + 1;
//       const otherI = i % 3 === 1 ? i - 2 : i + 2;
//       if ((otherI >= 0 && otherI < path.points.length) || closed) {
//         const anchor = path.points[path.loopIndex(anchorI)].pos;
//         const other = path.points[path.loopIndex(otherI)].pos;
//         if (path.mode === 'ALIGNED') {
//           const dist = p5.Vector.dist(anchor, other);
//           const disp = p5.Vector.sub(anchor, this.pos);
//           disp.setMag(dist);
//           other.set(p5.Vector.add(anchor, disp));
//         } else if (path.mode === 'MIRRORED') {
//           other.set(p5.Vector.lerp(anchor, this.pos, -1));
//         }
//       }
//     }
//     path.setDimensions();
//   }

//   isAnchor(): boolean {
//     const i = this.parentPath.points.indexOf(this);
//     return i % 3 === 0;
//   }

//   displayControlCircle(strokeC: p5.Color = this.pInst.color(255, 0, 0)): void {
//     const i = this.parentPath.points.indexOf(this);
//     this.pInst.stroke(strokeC);
//     this.pInst.strokeWeight(2);
//     if (i % 3 === 0) {
//       this.displayCircle(strokeC, this.r);
//     } else if (!this.parentPath.auto) {
//       let col = this.parentPath.controlPointColor;
//       this.displayCircle(col, this.r - 2);
//     }
//   }

//   displayCircle(col: p5.Color, r: number): void {
//     this.pInst.noFill();
//     this.pInst.stroke(col);
//     this.pInst.ellipse(this.pos.x, this.pos.y, r * 2);
//     this.pInst.noStroke();
//     this.pInst.fill(col);
//     this.pInst.ellipse(this.pos.x, this.pos.y, r);
//   }
// }

// export default ControlPoint;
