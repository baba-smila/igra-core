# IGRAjs Type Definitions

This directory contains the type definitions that form the foundation of IGRAjs's type system, providing TypeScript interfaces, types, and utilities for the entire framework.

## Core Files

- `Canvas.ts` - Type definitions for canvas elements and contexts
- `Ctor.ts` - Constructor type utilities
- `Dimensions.ts` - Types for dimensions and measurements
- `Disposable.ts` - Interface for disposable resources
- `HasIndex.ts` - Interfaces for indexable objects
- `ImageType.ts` - Types for image resources and operations
- `Index_.ts` - Index-related type utilities
- `VideoType.ts` - Types for video resources and operations
- `index.ts` - Main exports for the types module
- `utils.ts` - Type utility functions

## Subdirectories

### `class/`
Type definitions for class-based structures and object-oriented patterns.

### `sketch/`
Type definitions specific to the sketch system, including lifecycle hooks and sketch context.

## Key Features

### Framework Base Types

Core types that serve as the foundation for the framework:

- **Base Interfaces**: Standard interfaces implemented throughout the framework
- **Type Guards**: Functions to validate and narrow types at runtime
- **Generic Types**: Reusable type templates for consistent patterns

### Resource Types

Type definitions for various resources used in creative coding:

- **Canvas Types**: Types for canvas elements, contexts, and rendering operations
- **Image Types**: Types for image resources, formats, and operations
- **Video Types**: Types for video resources and playback controls
- **Audio Types**: Types for audio resources and controls

### Utility Types

Helper types that improve type safety and developer experience:

- **Constructor Types**: Type utilities for working with class constructors
- **Disposable Pattern**: Types for resources that need cleanup
- **Dimension Types**: Types for working with sizes, positions, and measurements

## Usage Example

```typescript
import { Sketch, SketchContext, Vector2, Dimensions } from '@igra/core/types';
import { defineSketch } from '@igra/core';

// Define custom particle type using framework types
interface Particle {
  position: Vector2;
  velocity: Vector2;
  size: number;
  color: string;
  lifetime: number;
  maxLife: number;
}

export default defineSketch({
  name: 'Type Demo',
  
  setup({ canvas }: SketchContext): void {
    // Initialize particle system
    this.particles = [] as Particle[];
    
    // Set canvas dimensions
    const dimensions: Dimensions = {
      width: 800,
      height: 600
    };
    
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
  },
  
  update({ time, delta }: SketchContext): void {
    // Create new particles
    if (Math.random() < 0.1) {
      this.createParticle();
    }
    
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // Update position
      p.position.x += p.velocity.x;
      p.position.y += p.velocity.y;
      
      // Update lifetime
      p.lifetime -= delta;
      
      // Remove dead particles
      if (p.lifetime <= 0) {
        this.particles.splice(i, 1);
      }
    }
  },
  
  draw({ ctx, canvas }: SketchContext): void {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw particles
    for (const p of this.particles) {
      const alpha = p.lifetime / p.maxLife;
      
      ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
      ctx.beginPath();
      ctx.arc(p.position.x, p.position.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  
  createParticle(): void {
    // Create a new particle
    const particle: Particle = {
      position: {
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height
      },
      velocity: {
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2
      },
      size: 5 + Math.random() * 20,
      color: `rgb(${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)})`,
      lifetime: 1000 + Math.random() * 2000,
      maxLife: 3000
    };
    
    this.particles.push(particle);
  }
} as Sketch);
```