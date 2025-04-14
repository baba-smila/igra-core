# IGRAjs Sketch Type System

This directory contains the TypeScript type definitions that form the foundation of the sketch system in IGRAjs, providing type safety and intellisense support for creating and managing sketches.

## Core Files

- `Sketch.ts` - Core type definition for sketches, including lifecycle methods and properties
- `SketchPathOptions.ts` - Type definitions for sketch path resolution and options
- `SketchPreset.ts` - Type definitions for saved sketch parameter presets
- `SketchSettings.ts` - Type definitions for sketch configuration settings
- `SketchSettings.types.ts` - Additional type definitions for sketch settings
- `SketchSettingsChange.ts` - Types for tracking changes to sketch settings
- `SketchSettingsUpdate.ts` - Types for updating sketch settings
- `index.ts` - Main exports for the sketch type system

## Key Components

### Sketch Interface

The core `Sketch` interface defines the structure and lifecycle of sketches:

- **Lifecycle Hooks**: Type definitions for setup, update, draw, and cleanup methods
- **Property Types**: Type definitions for sketch properties and state
- **Event Handlers**: Type definitions for event handling methods
- **Parameter Definitions**: Type structures for defining and accessing parameters

### Sketch Settings

The sketch settings types define configuration options for sketches:

- **Visual Settings**: Display-related settings like size, background, and rendering mode
- **Performance Settings**: Settings affecting performance like FPS limits
- **Behavioral Settings**: Settings that affect sketch behavior and interactions
- **Meta Information**: Metadata like name, description, and author

### Sketch Presets

The preset system types define how parameter configurations are saved and restored:

- **Preset Structure**: Type definitions for preset data structure
- **Serialization**: Types for serializing preset data
- **Parameter Values**: Type-safe parameter value storage
- **Metadata**: Types for preset metadata like name and creation date

### Path Options

Types for managing file paths related to sketches:

- **File Resolution**: Types for resolving sketch file paths
- **Import Options**: Types for controlling how sketches are imported
- **Path Mapping**: Types for mapping between various path formats
- **Relative Paths**: Types for handling relative path resolution

## Usage Example

```typescript
import { Sketch, SketchContext, SketchSettings } from '@igra/core/types/sketch';
import { defineSketch } from '@igra/core';

// Define settings with proper typing
const settings: SketchSettings = {
  name: 'Type-Safe Sketch',
  description: 'A sketch demonstrating the type system',
  size: {
    width: 800,
    height: 600,
    responsive: true
  },
  background: '#000033',
  fps: 60
};

// Create a type-safe sketch
const mySketch: Sketch = defineSketch({
  // Settings applied from the settings object
  ...settings,
  
  // Type-safe lifecycle methods
  setup({ canvas, params }: SketchContext): void {
    // Type-safe parameter definitions
    params.defineNumber('speed', { 
      min: 0, 
      max: 10, 
      value: 5 
    });
    
    // TypeScript knows this is a number
    this.rotation = 0;
  },
  
  update({ time, delta, params }: SketchContext): void {
    // TypeScript knows params.speed is a number
    this.rotation += delta * 0.001 * params.speed;
  },
  
  draw({ ctx, canvas }: SketchContext): void {
    // Type checking for canvas methods
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(this.rotation);
    
    ctx.fillStyle = 'white';
    ctx.fillRect(-100, -100, 200, 200);
    
    ctx.restore();
  }
});

export default mySketch;
```

## Type Safety Benefits

The sketch type system provides several benefits:

- **Compile-time Error Checking**: Catch errors during development rather than at runtime
- **Autocompletion**: Get intelligent code suggestions in supporting IDEs
- **Documentation**: Types serve as documentation for the sketch API
- **Refactoring Support**: Safely rename or move components with TypeScript-aware tools
- **Parameter Type Safety**: Ensure parameters are used with their correct types