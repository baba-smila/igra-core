// import numeric from './numeric.js';
// type Point = [number, number];

// function round(num: number): number {
//   return Math.round(num * 10000000000) / 10000000000;
// }

// function getNormalizationCoefficients(
//   srcPts: number[],
//   dstPts: number[],
//   isInverse: boolean,
// ): number[] {
//   if (isInverse) {
//     [srcPts, dstPts] = [dstPts, srcPts];
//   }
//   const r1 = [
//     srcPts[0],
//     srcPts[1],
//     1,
//     0,
//     0,
//     0,
//     -dstPts[0] * srcPts[0],
//     -dstPts[0] * srcPts[1],
//   ];
//   const r2 = [
//     0,
//     0,
//     0,
//     srcPts[0],
//     srcPts[1],
//     1,
//     -dstPts[1] * srcPts[0],
//     -dstPts[1] * srcPts[1],
//   ];
//   const r3 = [
//     srcPts[2],
//     srcPts[3],
//     1,
//     0,
//     0,
//     0,
//     -dstPts[2] * srcPts[2],
//     -dstPts[2] * srcPts[3],
//   ];
//   const r4 = [
//     0,
//     0,
//     0,
//     srcPts[2],
//     srcPts[3],
//     1,
//     -dstPts[3] * srcPts[2],
//     -dstPts[3] * srcPts[3],
//   ];
//   const r5 = [
//     srcPts[4],
//     srcPts[5],
//     1,
//     0,
//     0,
//     0,
//     -dstPts[4] * srcPts[4],
//     -dstPts[4] * srcPts[5],
//   ];
//   const r6 = [
//     0,
//     0,
//     0,
//     srcPts[4],
//     srcPts[5],
//     1,
//     -dstPts[5] * srcPts[4],
//     -dstPts[5] * srcPts[5],
//   ];
//   const r7 = [
//     srcPts[6],
//     srcPts[7],
//     1,
//     0,
//     0,
//     0,
//     -dstPts[6] * srcPts[6],
//     -dstPts[6] * srcPts[7],
//   ];
//   const r8 = [
//     0,
//     0,
//     0,
//     srcPts[6],
//     srcPts[7],
//     1,
//     -dstPts[7] * srcPts[6],
//     -dstPts[7] * srcPts[7],
//   ];

//   const matA = [r1, r2, r3, r4, r5, r6, r7, r8];
//   const matB = dstPts;
//   let matC;

//   try {
//     matC = numeric.inv(numeric.dotMMsmall(numeric.transpose(matA), matA));
//   } catch (e) {
//     console.log(e);
//     return [1, 0, 0, 0, 1, 0, 0, 0];
//   }

//   const matD = numeric.dotMMsmall(matC, numeric.transpose(matA));
//   const matX = numeric.dotMV(matD, matB);
//   for (let i = 0; i < matX.length; i++) {
//     matX[i] = round(matX[i]);
//   }
//   matX[8] = 1;

//   return matX;
// }

// class PerspT {
//   srcPts: number[];
//   dstPts: number[];
//   coeffs: number[];
//   coeffsInv: number[];

//   constructor(srcPts: number[], dstPts: number[]) {
//     if (typeof window !== 'undefined') {
//       return new PerspT(srcPts, dstPts);
//     }

//     this.srcPts = srcPts;
//     this.dstPts = dstPts;
//     this.coeffs = getNormalizationCoefficients(this.srcPts, this.dstPts, false);
//     this.coeffsInv = getNormalizationCoefficients(
//       this.srcPts,
//       this.dstPts,
//       true,
//     );
//   }

//   transform(x: number, y: number): Point {
//     const coordinates: Point = [
//       (this.coeffs[0] * x + this.coeffs[1] * y + this.coeffs[2]) /
//         (this.coeffs[6] * x + this.coeffs[7] * y + 1),
//       (this.coeffs[3] * x + this.coeffs[4] * y + this.coeffs[5]) /
//         (this.coeffs[6] * x + this.coeffs[7] * y + 1),
//     ];
//     return coordinates;
//   }

//   transformInverse(x: number, y: number): Point {
//     const coordinates: Point = [
//       (this.coeffsInv[0] * x + this.coeffsInv[1] * y + this.coeffsInv[2]) /
//         (this.coeffsInv[6] * x + this.coeffsInv[7] * y + 1),
//       (this.coeffsInv[3] * x + this.coeffsInv[4] * y + this.coeffsInv[5]) /
//         (this.coeffsInv[6] * x + this.coeffsInv[7] * y + 1),
//     ];
//     return coordinates;
//   }
// }

// export default PerspT;
// // function round(num){
// //     return Math.round(num*10000000000)/10000000000;
// // }

// // function getNormalizationCoefficients(srcPts, dstPts, isInverse){
// //     if(isInverse){
// //         let tmp = dstPts;
// //         dstPts = srcPts;
// //         srcPts = tmp;
// //     }
// //     let r1 = [srcPts[0], srcPts[1], 1, 0, 0, 0, -1*dstPts[0]*srcPts[0], -1*dstPts[0]*srcPts[1]];
// //     let r2 = [0, 0, 0, srcPts[0], srcPts[1], 1, -1*dstPts[1]*srcPts[0], -1*dstPts[1]*srcPts[1]];
// //     let r3 = [srcPts[2], srcPts[3], 1, 0, 0, 0, -1*dstPts[2]*srcPts[2], -1*dstPts[2]*srcPts[3]];
// //     let r4 = [0, 0, 0, srcPts[2], srcPts[3], 1, -1*dstPts[3]*srcPts[2], -1*dstPts[3]*srcPts[3]];
// //     let r5 = [srcPts[4], srcPts[5], 1, 0, 0, 0, -1*dstPts[4]*srcPts[4], -1*dstPts[4]*srcPts[5]];
// //     let r6 = [0, 0, 0, srcPts[4], srcPts[5], 1, -1*dstPts[5]*srcPts[4], -1*dstPts[5]*srcPts[5]];
// //     let r7 = [srcPts[6], srcPts[7], 1, 0, 0, 0, -1*dstPts[6]*srcPts[6], -1*dstPts[6]*srcPts[7]];
// //     let r8 = [0, 0, 0, srcPts[6], srcPts[7], 1, -1*dstPts[7]*srcPts[6], -1*dstPts[7]*srcPts[7]];

// //     let matA = [r1, r2, r3, r4, r5, r6, r7, r8];
// //     let matB = dstPts;
// //     let matC;

// //     try{
// //         matC = numeric.inv(numeric.dotMMsmall(numeric.transpose(matA), matA));
// //     }catch(e){
// //         console.log(e);
// //         return [1,0,0,0,1,0,0,0];
// //     }

// //     let matD = numeric.dotMMsmall(matC, numeric.transpose(matA));
// //     let matX = numeric.dotMV(matD, matB);
// //     for(let i = 0; i < matX.length; i++) {
// //         matX[i] = round(matX[i]);
// //     }
// //     matX[8] = 1;

// //     return matX;
// // }

// // function PerspT(srcPts, dstPts){
// //     if( (typeof window !== 'undefined' && window === this) || this === undefined) {
// //         return new PerspT(srcPts, dstPts);
// //     }

// //     this.srcPts = srcPts;
// //     this.dstPts = dstPts;
// //     this.coeffs = getNormalizationCoefficients(this.srcPts, this.dstPts, false);
// //     this.coeffsInv = getNormalizationCoefficients(this.srcPts, this.dstPts, true);

// //     return this;
// // }

// // PerspT.prototype = {
// //     transform: function(x,y) {
// //         let coordinates = [];
// //         coordinates[0] = (this.coeffs[0]*x + this.coeffs[1]*y + this.coeffs[2]) / (this.coeffs[6]*x + this.coeffs[7]*y + 1);
// //         coordinates[1] = (this.coeffs[3]*x + this.coeffs[4]*y + this.coeffs[5]) / (this.coeffs[6]*x + this.coeffs[7]*y + 1);
// //         return coordinates;
// //     },

// //     transformInverse: function(x,y) {
// //         let coordinates = [];
// //         coordinates[0] = (this.coeffsInv[0]*x + this.coeffsInv[1]*y + this.coeffsInv[2]) / (this.coeffsInv[6]*x + this.coeffsInv[7]*y + 1);
// //         coordinates[1] = (this.coeffsInv[3]*x + this.coeffsInv[4]*y + this.coeffsInv[5]) / (this.coeffsInv[6]*x + this.coeffsInv[7]*y + 1);
// //         return coordinates;
// //     }
// // };

// // export default PerspT;
