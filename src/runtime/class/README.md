# IGRAjs Runtime Classes

This directory contains the core classes that power the runtime system in IGRAjs, managing the execution, lifecycle, and state of sketches.

## Core Files

- `SketchContext.ts` - Context object that provides access to drawing surfaces, parameters, and utilities during sketch execution
- `SketchLife.ts` - Handles sketch lifecycle events (setup, update, draw, cleanup)
- `SketchRuntime.ts` - The main runtime system for executing sketches, managing animation frames and timing
- `SketchStore.ts` - Storage system for sketch states, parameters, and configurations
- `UI.ts` - User interface components for runtime control and interaction
- `index.ts` - Main exports for the runtime classes

## Key Components

### Sketch Context

The `SketchContext` class provides the execution environment for sketches:

- **Canvas Access**: Provides access to drawing surfaces and rendering contexts
- **Parameter Management**: Access to sketch parameters and controls
- **Time Management**: Provides timing information for animations
- **Resource Management**: Access to loaded assets and resources
- **Event Handling**: Manages user input events within sketches

### Sketch Lifecycle

The `SketchLife` class manages the lifecycle of sketches:

- **Initialization**: Handles sketch setup and preparation
- **Execution**: Controls the update and draw cycles
- **Parameter Updates**: Manages parameter changes and updates
- **Cleanup**: Handles proper resource cleanup when a sketch is unloaded
- **Error Handling**: Manages errors during sketch execution

### Runtime Engine

The `SketchRuntime` class is the core execution engine:

- **Animation Loop**: Manages the main rendering and update loop
- **Timing Control**: Handles framerate limiting and timing calculations
- **Performance Monitoring**: Tracks and reports performance metrics
- **State Management**: Maintains consistent state across update cycles
- **Multi-sketch Coordination**: Coordinates execution of multiple sketches

### Sketch Storage

The `SketchStore` class provides persistence for sketch states:

- **Parameter Storage**: Saves and loads parameter settings
- **Sketch Presets**: Manages named configurations of parameters
- **State Persistence**: Maintains state across page reloads
- **Export/Import**: Allows exporting and importing sketch configurations
- **Versioning**: Handles version differences in saved states

### User Interface

The `UI` class provides runtime control interfaces:

- **Control Panels**: On-screen controls for sketch parameters
- **Performance Displays**: FPS and performance monitoring UI
- **Debug Information**: Visual feedback for debugging sketches
- **Runtime Controls**: Play, pause, and step controls
- **Layout Management**: Handles UI positioning and visibility

## Usage Example

```typescript
import { SketchRuntime } from '@igra/core/runtime/class';
import { defineSketch } from '@igra/core';

// Define a sketch
const mySketch = defineSketch({
  name: 'Runtime Example',
  
  setup({ params }) {
    params.defineNumber('speed', { min: 0, max: 10, value: 5 });
    params.defineColor('backgroundColor', '#000033');
  },
  
  update({ time, delta, params }) {
    // Update logic based on elapsed time and parameters
    this.rotation = (time * 0.001 * params.speed) % 360;
  },
  
  draw({ ctx, canvas, params }) {
    // Clear with background color
    ctx.fillStyle = params.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw rotating element
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(this.rotation * Math.PI / 180);
    
    ctx.fillStyle = 'white';
    ctx.fillRect(-100, -100, 200, 200);
    
    ctx.restore();
  }
});

// Create a runtime and load the sketch
const runtime = new SketchRuntime({
  sketch: mySketch,
  targetFPS: 60,
  autoStart: true
});

// Runtime control
document.getElementById('pause-button').addEventListener('click', () => {
  runtime.paused = !runtime.paused;
});

document.getElementById('step-button').addEventListener('click', () => {
  runtime.step();
});

document.getElementById('reset-button').addEventListener('click', () => {
  runtime.reset();
});
```