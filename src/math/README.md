# IGRAjs Mathematics Utilities

This directory contains mathematical utilities and types that support creative coding operations within the IGRAjs framework.

## Core Files

- `Angle.ts` - Angle representation and conversion utilities
- `Vector.ts` - Vector types and operations for 2D and 3D geometry
- `index.ts` - Main exports for the math module
- `lerp.ts` - Linear interpolation functions for various data types
- `misc.ts` - Miscellaneous mathematical utilities
- `range.ts` - Range mapping and generation utilities

## Subdirectories

### `equations/`
Mathematical equation parsing, evaluation, and manipulation utilities.

## Key Features

### Vector Mathematics

Comprehensive vector operations for 2D and 3D space:

- **Vector Arithmetic**: Addition, subtraction, multiplication, division
- **Normalization**: Convert vectors to unit length
- **Dot and Cross Products**: Essential vector operations
- **Rotation**: Rotate vectors in 2D and 3D space
- **Interpolation**: Smoothly transition between vectors

### Interpolation

Functions for smooth transitions between values:

- **Linear Interpolation**: Basic lerp functions for numbers and vectors
- **Easing Functions**: Various easing equations for natural motion
- **Color Interpolation**: Interpolate between colors in different spaces
- **Path Interpolation**: Interpolate along complex paths

### Angular Mathematics

Utilities for working with angles:

- **Conversion**: Convert between degrees and radians
- **Normalization**: Normalize angles to specific ranges
- **Calculation**: Find angles between vectors or points
- **Rotation**: Rotate points around arbitrary centers

### Range Mapping

Map values between different ranges:

- **Linear Mapping**: Map values from one range to another
- **Clamping**: Restrict values to specified ranges
- **Wrapping**: Wrap values that exceed range boundaries
- **Range Generation**: Create sequences within ranges

## Usage Example

```typescript
import { Vector2, map, lerp, clamp } from '@igra/core/math';
import { defineSketch } from '@igra/core';

export default defineSketch({
  name: 'Math Utilities Demo',
  
  setup({ params }) {
    // Define position vector
    this.position = new Vector2(0, 0);
    this.velocity = new Vector2(0, 0);
    this.target = new Vector2(0, 0);
    
    // Define parameters
    params.defineNumber('speed', { 
      min: 0.1, 
      max: 5, 
      value: 2 
    });
    
    params.defineNumber('damping', { 
      min: 0.01, 
      max: 0.5, 
      value: 0.1 
    });
  },
  
  update({ time, delta, canvas, params }) {
    // Update target position with some circular motion
    const t = time * 0.001;
    this.target.x = Math.sin(t) * canvas.width * 0.4;
    this.target.y = Math.cos(t * 0.7) * canvas.height * 0.4;
    
    // Apply physics using vector operations
    const direction = Vector2.subtract(this.target, this.position);
    const distance = direction.length();
    
    // Only move if not too close
    if (distance > 1) {
      direction.normalize();
      direction.multiply(params.speed);
      
      // Accelerate towards target
      this.velocity.add(direction);
      
      // Apply damping
      this.velocity.multiply(1 - params.damping);
      
      // Update position
      this.position.add(this.velocity);
    }
  },
  
  draw({ ctx, canvas, time }) {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Map from world to screen coordinates
    const worldToScreen = (v) => {
      return {
        x: map(v.x, -canvas.width/2, canvas.width/2, 0, canvas.width),
        y: map(v.y, -canvas.height/2, canvas.height/2, 0, canvas.height)
      };
    };
    
    // Draw coordinate grid
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    
    // Grid lines
    for (let x = -canvas.width/2; x <= canvas.width/2; x += 50) {
      const start = worldToScreen(new Vector2(x, -canvas.height/2));
      const end = worldToScreen(new Vector2(x, canvas.height/2));
      
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    
    for (let y = -canvas.height/2; y <= canvas.height/2; y += 50) {
      const start = worldToScreen(new Vector2(-canvas.width/2, y));
      const end = worldToScreen(new Vector2(canvas.width/2, y));
      
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    
    // Draw target
    const targetPos = worldToScreen(this.target);
    ctx.strokeStyle = 'rgba(255,0,0,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(targetPos.x, targetPos.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    
    // Draw cross at target
    ctx.beginPath();
    ctx.moveTo(targetPos.x - 15, targetPos.y);
    ctx.lineTo(targetPos.x + 15, targetPos.y);
    ctx.moveTo(targetPos.x, targetPos.y - 15);
    ctx.lineTo(targetPos.x, targetPos.y + 15);
    ctx.stroke();
    
    // Draw object at current position
    const currentPos = worldToScreen(this.position);
    
    // Use lerp to create a color based on speed
    const speed = this.velocity.length();
    const hue = clamp(map(speed, 0, 10, 240, 0), 0, 240);  // Blue to red based on speed
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    
    ctx.beginPath();
    ctx.arc(currentPos.x, currentPos.y, 30, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw velocity vector
    if (speed > 0.1) {
      const velocityEnd = Vector2.add(
        this.position,
        Vector2.multiply(this.velocity, 5)
      );
      const endPos = worldToScreen(velocityEnd);
      
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(currentPos.x, currentPos.y);
      ctx.lineTo(endPos.x, endPos.y);
      ctx.stroke();
      
      // Arrow head
      const angle = Math.atan2(
        endPos.y - currentPos.y, 
        endPos.x - currentPos.x
      );
      
      ctx.beginPath();
      ctx.moveTo(endPos.x, endPos.y);
      ctx.lineTo(
        endPos.x - 15 * Math.cos(angle - Math.PI/6),
        endPos.y - 15 * Math.sin(angle - Math.PI/6)
      );
      ctx.lineTo(
        endPos.x - 15 * Math.cos(angle + Math.PI/6),
        endPos.y - 15 * Math.sin(angle + Math.PI/6)
      );
      ctx.closePath();
      ctx.fill();
    }
  }
});
```