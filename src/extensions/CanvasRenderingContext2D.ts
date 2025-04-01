declare global {
  interface CanvasRenderingContext2D {
    invertY(): void;
    invertX(): void;
    rotateByDeg(deg: number): void;
  }

  interface OffscreenCanvasRenderingContext2D
    extends CanvasRenderingContext2D {}
}

if (typeof CanvasRenderingContext2D !== 'undefined') {
  const D2 = CanvasRenderingContext2D.prototype;
  const OffsetD2 = OffscreenCanvasRenderingContext2D.prototype;
  D2.rotateByDeg = OffsetD2.rotateByDeg = function (deg: number) {
    this.rotate((deg * Math.PI) / 180);
  };

  D2.invertY = OffsetD2.invertY = function () {
    this.scale(1, -1);
    this.translate(0, -this.canvas.height);
  };

  D2.invertX = OffsetD2.invertX = function () {
    this.scale(-1, 1);
    this.translate(-this.canvas.width, 0);
  };
}
