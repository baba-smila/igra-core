# IGRAjs 2D WebGL Rendering

This directory contains the WebGL accelerated 2D rendering system for IGRAjs. It provides high-performance rendering capabilities for creative coding by leveraging WebGL for hardware acceleration while maintaining a familiar 2D API.

## Core Files

- `CanvasWebGLRenderingContext.ts` - WebGL implementation of the Canvas2D rendering context
- `GLGradient.ts` - WebGL gradient implementation for hardware-accelerated gradients
- `GLPath2D.ts` - Path implementation for WebGL rendering
- `GLPattern.ts` - Pattern implementation for WebGL rendering
- `GLText.ts` - Text rendering implementation using WebGL
- `GLTransform.ts` - Matrix transformation utilities for WebGL rendering
- `Shader.ts` - Shader management and compilation utilities
- `Texture.ts` - Texture management for WebGL rendering
- `WebGLState.ts` - State management for WebGL context
- `index.ts` - Main exports for the d2gl module

## Subdirectories

### `shaders/`
Contains GLSL shader implementations used by the WebGL rendering system.

## Key Features

### Hardware Acceleration

The d2gl system provides hardware-accelerated rendering through WebGL:

- **Performance**: Significantly faster rendering for complex scenes
- **Canvas API Compatibility**: API similar to the standard Canvas2D API for easy adoption
- **Advanced Graphics**: Hardware-accelerated effects, gradients, and blending modes

### Advanced Rendering Capabilities

Beyond standard Canvas2D functionality:

- **Custom Shaders**: Support for custom GLSL shaders
- **Texture Manipulation**: Advanced texture operations and effects
- **Accelerated Transforms**: Fast matrix transformations
- **Batched Rendering**: Optimized batching for improved performance

## Usage Example

```typescript
import { createD2GL } from '@igra/core/d2gl';

// Create a WebGL-accelerated 2D context
const canvas = document.createElement('canvas');
canvas.width = 800;
canvas.height = 600;
document.body.appendChild(canvas);

// Get the WebGL-accelerated context
const ctx = createD2GL(canvas);

// Use it like a regular 2D context, but with accelerated performance
function draw(time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Create gradient (hardware-accelerated)
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, 'red');
  gradient.addColorStop(0.5, 'green');
  gradient.addColorStop(1, 'blue');
  
  ctx.fillStyle = gradient;
  
  // Draw many shapes efficiently
  for (let i = 0; i < 1000; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const size = 5 + Math.random() * 20;
    
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  
  requestAnimationFrame(draw);
}

draw(0);
```

## Integration with Sketches

The d2gl system integrates with IGRAjs sketches for improved performance:

```typescript
import { defineSketch } from '@igra/core';

export default defineSketch({
  name: 'Hardware Accelerated Sketch',
  
  setup({ canvas, useWebGL }) {
    // Enable WebGL acceleration
    this.useWebGL = true;
  },
  
  draw({ ctx, time, canvas }) {
    // Drawing with hardware acceleration
    // The context is automatically a WebGL-accelerated context
    // when this.useWebGL is true
    
    // ... drawing code ...
  }
});
```