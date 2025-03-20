import { mapRange } from '@tweakpane/core';
import { ColorParam, RGBA } from './style/index.js';
import '@core/extensions/index.js';

export type GradientPoints = Record<number, RGBA>;

export class Gradient {
  constructor(
    private d2: CanvasRenderingContext2D,
    points: Record<number, ColorParam>,
  ) {
    this.points = Object.fromEntries(
      Object.entries(points)
        .map(
          ([key, value]) =>
            [parseFloat(key).decimalRound(3), RGBA.resolve(value)] as [
              number,
              RGBA,
            ],
        )
        .sort(([a], [b]) => a - b),
    );
  }

  points: GradientPoints;

  invert() {
    const inverted: GradientPoints = {};

    Object.entries(this.points).forEach(([key, value]) => {
      inverted[key] = value;
    });

    return new Gradient(this.d2, inverted);
  }

  mirror() {
    return this.concat(this.invert());
  }

  double() {
    return this.concat(this);
  }

  concat(...gradients: Gradient[]) {
    const total = 1 + gradients.length;
    const perGrad = 1 / total;

    let gradEntries: [string, ColorParam][] = [];

    // Add this gradient
    gradEntries.push.apply(
      gradEntries,
      Object.entries(this.points).map(([offset, color]) => [
        mapRange(parseFloat(offset), 0, 1, 0, perGrad),
        color,
      ]),
    );

    // Add the other gradients
    for (let i = 1; i <= gradients.length; i++) {
      const gradient = gradients[i - 1];
      gradEntries.push.apply(
        gradEntries,
        Object.entries(gradient.points).map(([offset, color]) => [
          mapRange(
            parseFloat(offset),
            0,
            1,
            i * perGrad,
            i * perGrad + perGrad,
          ), //(1 / total) * (i + 1) + parseFloat(offset) / total,
          color,
        ]),
      );
    }

    return new Gradient(this.d2, Object.fromEntries(gradEntries));
  }

  mapOffsets(map: (offset: number) => number) {
    const mapped: GradientPoints = {};

    Object.entries(this.points).forEach(([key, value]) => {
      mapped[map(parseFloat(key))] = value;
    });

    return new Gradient(this.d2, mapped);
  }

  canvasGradient(options: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  }) {
    const { x = 0, y = 0, width = 0, height = 0 } = options;

    if (!width && !height) throw new Error('Width or height must be defined');

    const gradient = this.d2.createLinearGradient(0, 0, width, height);

    Object.entries(this.points)
      .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
      .forEach(([key, color]) => {
        let offset = parseFloat(key.toString());
        gradient.addColorStop(offset, color.string);
      });

    return gradient;
  }
}
