# IGRAjs Art Module

The art module provides utilities and components for creating visual art, generative graphics, and creative effects within the IGRAjs framework.

## Core Files

- `bounce.ts` - Creates bouncing animation effects for visual elements
- `composition.ts` - Tools for composing multiple visual elements and layers
- `gradual.ts` - Utilities for creating smooth gradient transitions and effects
- `grid.ts` - Grid-based layout and pattern generation tools
- `manipulate.ts` - Image and shape manipulation functions
- `shape.ts` - Basic and complex shape generation utilities

## Subdirectories

### `effects/`
Contains visual effects that can be applied to graphics and elements, including filters, transitions, and artistic effects.

### `style/`
Style-related utilities and components for consistent visual theming and appearances.

## Usage Example

```typescript
import { createGrid } from '@igrajs/core/art/grid';
import { applyGradient } from '@igrajs/core/art/gradual';
import { circle } from '@igrajs/core/art/shape';

// Create a grid of circles with gradient effects
const grid = createGrid({
  width: 800,
  height: 600,
  cols: 10,
  rows: 8
});

grid.forEach((cell) => {
  const { x, y } = cell;
  
  // Draw a circle at each grid point
  const c = circle(x, y, 20);
  
  // Apply gradient based on position
  applyGradient(c, {
    from: '#ff0000',
    to: '#0000ff',
    axis: 'diagonal'
  });
});
```