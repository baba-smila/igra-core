declare global {
  interface CanvasRenderingContext2D {
    invertY(): void;
    invertX(): void;
    rotateByDeg(deg: number): void;
  }
}

if (typeof CanvasRenderingContext2D !== 'undefined') {
  CanvasRenderingContext2D.prototype.rotateByDeg = function (deg: number) {
    this.rotate((deg * Math.PI) / 180);
  };

  CanvasRenderingContext2D.prototype.invertY = function () {
    this.scale(1, -1);
    this.translate(0, -this.canvas.height);
  };

  CanvasRenderingContext2D.prototype.invertX = function () {
    this.scale(-1, 1);
    this.translate(-this.canvas.width, 0);
  };
}
