# IGRAjs Extensions

This directory contains extensions for built-in JavaScript/TypeScript types and Web APIs, enhancing their functionality for creative coding use cases within the IGRAjs framework.

## Core Files

- `Canvas.ts` - Extensions for HTML Canvas element
- `CanvasRenderingContext2D.ts` - Extensions for Canvas 2D rendering context
- `HTMLImageElement.ts` - Extensions for HTML image elements
- `HTMLVideoElement.ts` - Extensions for HTML video elements
- `MediaStream.ts` - Extensions for media streams
- `array.ts` - Extensions for Array objects
- `index.ts` - Main exports for the extensions module
- `number.ts` - Extensions for Number objects
- `string.ts` - Extensions for String objects

## Key Features

### Canvas Extensions

Enhanced capabilities for canvas elements and rendering contexts:

- **Advanced Drawing**: Additional drawing methods for common patterns and shapes
- **Color Manipulation**: Color blending, conversion, and gradient utilities
- **Path Operations**: Extended path manipulation and creation functions
- **Image Processing**: Filter effects, transformations, and composition operations

### Media Extensions

Extended functionality for image and video elements:

- **Capture Methods**: Easily capture frames from videos as images
- **Processing Pipelines**: Apply processing steps to images and video frames
- **Metadata Access**: Extract and utilize media metadata
- **Stream Manipulation**: Utilities for working with media streams

### Primitive Extensions

Utility methods added to primitive types:

- **Array Extensions**: Additional array manipulation and transformation methods
- **Number Extensions**: Mathematical operations and formatting utilities
- **String Extensions**: Pattern matching, transformation, and parsing utilities

## Usage Example

```typescript
import '@igra/core/extensions';
import { defineSketch } from '@igra/core';

export default defineSketch({
  name: 'Extensions Demo',
  
  setup({ canvas }) {
    // Canvas is already extended with IGRAjs extensions
    canvas.setSize(800, 600);
  },
  
  draw({ ctx, time, canvas }) {
    // Clear with extended method
    ctx.clearWithColor('#111122');
    
    // Use extended drawing methods
    ctx.fillCircle(canvas.width / 2, canvas.height / 2, 100);
    
    // Use extended gradient methods
    const gradient = ctx.createHSLGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, 200,
      [
        { offset: 0, h: time % 360, s: 80, l: 50 },
        { offset: 1, h: (time + 180) % 360, s: 80, l: 50 }
      ]
    );
    
    ctx.fillStyle = gradient;
    ctx.fillRoundedRect(100, 100, 600, 400, 20);
    
    // Use array extensions
    const points = Array.range(0, 10).map(i => {
      const angle = i * Math.PI * 2 / 10;
      return {
        x: canvas.width / 2 + Math.cos(angle + time * 0.001) * 150,
        y: canvas.height / 2 + Math.sin(angle + time * 0.001) * 150
      };
    });
    
    // Use extended path methods
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Use number extensions
    const hue = (time * 0.1).cyclic(0, 360);
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    
    // Draw text with pixel-perfect positioning
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillPixelPerfectText('IGRAjs Extensions', canvas.width / 2, 50);
  }
});
```