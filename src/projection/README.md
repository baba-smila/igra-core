# IGRAjs Projection Mapping System

This directory contains the projection mapping system for IGRAjs, which enables mapping content onto various surfaces and geometries for immersive visual installations.

## Core Files

- `Projection.ts` - Main projection class that handles the overall mapping system
- `index.ts` - Exports for the projection mapping API
- `types.ts` - Type definitions for projection mapping components

## Subdirectories

### `mapper/`
Contains specific mapping implementations for different surface types, such as quads, lines, bezier curves, and more.

## Key Features

### Surface Mapping

The projection mapping system supports various surface types:

- **QuadMap**: Map content to four-point quadrilaterals with perspective correction
- **LineMap**: Map content along linear paths with width
- **BezierMap**: Map content along curved paths defined by bezier curves
- **Custom Surfaces**: Extend the system with custom surface types

### Interactive Controls

Surfaces include interactive controls for adjustment:

- Draggable control points for reshaping surfaces
- Handles for adjusting width, curvature, and other properties
- Keyboard shortcuts for fine adjustments

### Persistence

Save and load mapping configurations:

- Export surface definitions to JSON
- Import previously saved configurations
- Share configurations between projects

## Usage Example

```typescript
import { Projection } from '@igrajs/core/runtime/projection';

// Create a new projection mapping system
const projection = new Projection(canvas);

// Add a quad surface
projection.addSurface('wall', 'quad', [
  { x: 100, y: 100 },  // top-left
  { x: 500, y: 100 },  // top-right
  { x: 500, y: 400 },  // bottom-right
  { x: 100, y: 400 }   // bottom-left
]);

// Add a bezier curve surface
projection.addSurface('curve', 'bezier', [
  { x: 100, y: 500 },  // start point
  { x: 200, y: 450 },  // control point 1
  { x: 400, y: 550 },  // control point 2
  { x: 500, y: 500 }   // end point
], { width: 30 });

// In your draw function
function draw(time) {
  // Clear the canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Start content capture for all surfaces
  projection.beginCapture();
  
  // Draw content to be mapped
  drawAnimatedContent(time);
  
  // End capture and render to surfaces
  projection.endCapture();
  
  // Render the mapped surfaces
  projection.render();
}

function drawAnimatedContent(time) {
  // Draw content that will be mapped to surfaces
  // This content will be transformed according to surface properties
}
```

## Integration with Sketches

The projection mapping system integrates seamlessly with IGRAjs sketches:

```typescript
import { defineSketch } from '@igrajs/core';
import { Projection } from '@igrajs/core/runtime/projection';

export default defineSketch({
  name: 'Projection Example',
  
  setup({ canvas }) {
    // Create projection mapper in setup
    this.projection = new Projection(canvas);
    
    // Add surfaces
    this.projection.addSurface('main', 'quad', [
      { x: 0, y: 0 },
      { x: canvas.width, y: 0 },
      { x: canvas.width, y: canvas.height },
      { x: 0, y: canvas.height }
    ]);
  },
  
  draw({ ctx, time, canvas }) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw content for projection
    this.projection.beginCapture();
    
    // Draw animated content
    const t = time * 0.001;
    for (let i = 0; i < 20; i++) {
      const x = Math.sin(t + i * 0.2) * 100 + canvas.width / 2;
      const y = Math.cos(t + i * 0.2) * 100 + canvas.height / 2;
      
      ctx.fillStyle = `hsl(${(t * 50 + i * 20) % 360}, 80%, 50%)`;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    
    this.projection.endCapture();
    
    // Render the projection
    this.projection.render();
  }
});
```