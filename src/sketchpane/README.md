# IGRAjs SketchPane

This directory contains the SketchPane system, which provides interactive parameter controls and UI components for IGRAjs sketches.

## Core Files

- `SketchPane.ts` - Main SketchPane class implementation
- `SketchPane.autoBind.ts` - Automatic binding utilities for sketch parameters
- `SketchPane.global.ts` - Global state management for SketchPane instances
- `SketchPane.options.ts` - Configuration options for SketchPane
- `SketchPane.types.ts` - Type definitions for SketchPane components
- `equationTextArea.ts` - Special text area for entering mathematical equations
- `index.ts` - Main exports for the sketchpane module

## Key Features

### Parameter Controls

The SketchPane system provides intuitive controls for interactive parameters:

- **Number Sliders**: Control numeric values within defined ranges
- **Color Pickers**: Select and adjust colors with various color models
- **Boolean Toggles**: Toggle switches for binary options
- **Text Inputs**: Input fields for text parameters
- **Select Dropdowns**: Selection from predefined options
- **Button Controls**: Trigger actions and events

### Dynamic UI

User interface components that adapt to sketch needs:

- **Automatic Layout**: Smart organization of controls based on parameter types
- **Collapsible Sections**: Group related parameters into logical sections
- **Presets Management**: Save, load, and share parameter configurations
- **Responsive Design**: Adapts to available screen space

### Integration with Sketches

Seamlessly connects with the sketch lifecycle:

- **Parameter Binding**: Automatically binds UI controls to sketch parameters
- **Real-time Updates**: Changes to parameters immediately affect the sketch
- **Event Handling**: React to parameter changes with custom callbacks
- **State Persistence**: Save and restore parameter states between sessions

## Usage Example

```typescript
import { defineSketch } from '@igra/core';
import { SketchPane } from '@igra/core/sketchpane';

export default defineSketch({
  name: 'Interactive Parameters Demo',
  
  setup({ canvas, params }) {
    // Define parameters
    params.defineNumber('circleSize', { 
      min: 10, 
      max: 200, 
      value: 50,
      step: 1
    });
    
    params.defineColor('backgroundColor', '#003366');
    params.defineColor('circleColor', '#FF6600');
    
    params.defineBoolean('showOutline', true);
    
    params.defineSelect('shape', {
      options: ['circle', 'square', 'triangle'],
      value: 'circle'
    });
    
    // Define a section for animation parameters
    params.section('Animation', () => {
      params.defineNumber('speed', { 
        min: 0, 
        max: 10, 
        value: 5,
        label: 'Speed'
      });
      
      params.defineNumber('amplitude', { 
        min: 0, 
        max: 100, 
        value: 50,
        label: 'Amplitude'
      });
    });
    
    // Button to reset parameters
    params.defineButton('reset', 'Reset Parameters', () => {
      params.circleSize = 50;
      params.backgroundColor = '#003366';
      params.circleColor = '#FF6600';
      params.showOutline = true;
      params.shape = 'circle';
      params.speed = 5;
      params.amplitude = 50;
    });
  },
  
  draw({ ctx, params, time, canvas }) {
    // Use parameters to control the sketch
    ctx.fillStyle = params.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const x = canvas.width / 2 + Math.sin(time * 0.001 * params.speed) * params.amplitude;
    const y = canvas.height / 2;
    
    ctx.fillStyle = params.circleColor;
    if (params.showOutline) {
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
    }
    
    // Draw different shapes based on selection
    switch (params.shape) {
      case 'circle':
        ctx.beginPath();
        ctx.arc(x, y, params.circleSize, 0, Math.PI * 2);
        ctx.fill();
        if (params.showOutline) ctx.stroke();
        break;
        
      case 'square':
        ctx.fillRect(
          x - params.circleSize, 
          y - params.circleSize, 
          params.circleSize * 2, 
          params.circleSize * 2
        );
        if (params.showOutline) {
          ctx.strokeRect(
            x - params.circleSize, 
            y - params.circleSize, 
            params.circleSize * 2, 
            params.circleSize * 2
          );
        }
        break;
        
      case 'triangle':
        const size = params.circleSize * 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x + size, y + size);
        ctx.lineTo(x - size, y + size);
        ctx.closePath();
        ctx.fill();
        if (params.showOutline) ctx.stroke();
        break;
    }
  }
});
```