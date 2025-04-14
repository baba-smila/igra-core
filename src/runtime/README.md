# IGRAjs Runtime System

This directory contains the runtime system for IGRAjs, which manages the execution of sketches, animation loops, and rendering processes.

## Core Files

- `dbuffer.ts` - Double buffering utilities for smooth rendering and transitions
- `index.ts` - Main exports for the runtime system
- `rcontrol.ts` - Runtime control utilities for managing sketch execution
- `sketch.ts` - Base sketch definition and management

## Subdirectories

### `class/`
Core classes for the runtime system, including sketch base classes and runtime managers.

### `projection/`
Projection mapping tools for mapping content to various surfaces and geometries.

### `types/`
Type definitions specific to the runtime system.

## Key Components

### Sketch System

The sketch system provides the foundation for creating and running visual sketches:

- Standardized lifecycle hooks (setup, update, draw, cleanup)
- Parameter management for interactive controls
- Asset loading and management
- Event handling for user interactions

### Runtime Control

The runtime control system manages the execution flow of sketches:

- Animation loop management with configurable frame rates
- Time tracking and delta time calculation
- Pause/resume functionality
- Performance monitoring

### Projection Mapping

The projection mapping system enables mapping content onto complex surfaces:

- Surface definition and manipulation
- Control point interaction
- Content transformation and perspective correction
- Support for various surface types (quads, lines, bezier curves)

## Usage Example

```typescript
import { defineSketch, createRuntime } from '@igrajs/core/runtime';

// Define a sketch
const mySketch = defineSketch({
  name: 'Example Sketch',
  
  setup({ canvas, params }) {
    // Setup canvas and parameters
    canvas.width = 800;
    canvas.height = 600;
    
    params.defineNumber('speed', { min: 0, max: 10, value: 5 });
  },
  
  update({ time, params }) {
    // Update logic based on time and parameters
    this.position = Math.sin(time * 0.001 * params.speed);
  },
  
  draw({ ctx, canvas }) {
    // Draw to canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'blue';
    
    const x = canvas.width / 2 + this.position * 100;
    const y = canvas.height / 2;
    
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, Math.PI * 2);
    ctx.fill();
  }
});

// Create and start the runtime
const runtime = createRuntime({
  sketch: mySketch,
  autoStart: true
});
```