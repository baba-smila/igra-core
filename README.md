# IGRAjs Core

![Version](https://img.shields.io/badge/version-1.3.7-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

IGRAjs is a creative coding framework designed for building interactive visuals, generative art, and projection mapping installations with ease. This core package provides the foundation for the entire IGRAjs ecosystem.

## Overview

The `@igrajs/core` package is the heart of the IGRAjs framework, providing essential utilities, runtime components, and execution contexts required for creating and running visual sketches. Built with TypeScript and leveraging Vite for development, it offers a comprehensive environment for creative coding that bridges the gap between artistic expression and technical implementation.

## Key Features

### Creative Coding Environment

IGRAjs provides a streamlined environment for creative coding, making it accessible to both artists and developers:

- **Framework Agnostic**: Use your preferred creative coding libraries (p5.js, three.js, etc.) or vanilla JavaScript/TypeScript
- **Hot Module Replacement**: Instant feedback while coding with no page reloads
- **TypeScript Support**: Full TypeScript integration with intelligent types and autocompletion
- **Asset Pipelines**: Simplified handling of images, audio, video, SVG, and other media formats
- **Performance Optimization**: Built-in tools for monitoring and optimizing rendering performance

### Modular Sketch System

Build your creative projects with a modular approach:

- **Sketch Architecture**: Organize code into self-contained sketch modules
- **Sketch Lifecycle**: Standardized initialization, update, and cleanup processes
- **Sketch Communication**: Inter-sketch messaging and shared state
- **Sketch Browser**: Built-in interface for browsing and switching between sketches
- **Sketch Presets**: Save and load parameter configurations for consistent results
- **Sketch Composition**: Combine multiple sketches with layering and compositing

### Advanced Projection Mapping

Create immersive installations with powerful projection mapping tools:

- **Multi-Surface Mapping**: Map content to complex geometrical shapes and irregular surfaces
- **Edge Blending**: Seamlessly blend multiple projectors for large installations
- **Calibration Tools**: Interactive GUI for precise projection alignment and calibration
- **Surface Types**:
  - **QuadMap**: Map content to quadrilateral surfaces with perspective correction
  - **LineMap**: Map content along one-dimensional paths with width and transforms
  - **BezierMap**: Map content along curved paths using Bezier curves
  - **CircleMap**: Map content to circular and elliptical shapes
  - **Custom Surface Types**: Create custom mapping surfaces with the extensible API

### Interactive Parameter Control

Easily create and manipulate parameters for your sketches:

- **Tweakpane Integration**: Beautiful UI controls for adjusting parameters in real-time
- **Parameter Persistence**: Save and load parameter states across sessions
- **MIDI Controller Support**: Map physical MIDI controllers to sketch parameters
- **OSC Support**: Control parameters via Open Sound Control
- **Remote Control**: Web-based interface for controlling sketches from other devices
- **Animation Timeline**: Create keyframe animations for parameters over time

### Real-time Data Processing

Process various data sources in real-time to drive your visuals:

- **Audio Analysis**: Frequency analysis, beat detection, and audio reactive animations
- **Body Recognition**: Human pose estimation, gesture recognition, and motion tracking
- **Video Input**: Camera input processing with various filters and effects
- **Data Streams**: Process real-time data from external sources (APIs, sensors, etc.)
- **Socket Communication**: Bidirectional communication for networked installations

## Core Components

### Execution Context

The ExecutionContext is the foundation of IGRAjs, responsible for:

- **Configuration Management**: Loading and parsing configuration files
- **Environment Detection**: Adapting behavior based on development or production context
- **Server Setup**: Configuring and running development and production servers
- **Asset Resolution**: Managing asset paths and references
- **Sketch Discovery**: Automatically finding and loading available sketches
- **File Watching**: Monitoring file changes and triggering appropriate actions
- **Error Handling**: Capturing and reporting errors with actionable context

```typescript
// Example of the execution context in action
import { runDevServer } from '@igrajs/core/execute';

// Start a development server
await runDevServer({
  port: 3000,
  open: true,
  sketchesDir: './src/sketches',
  assetsDir: './assets'
});
```

### Asset Management System

The asset management system simplifies working with various media types:

- **Path Resolution**: Intelligent path resolution across development and build
- **Asset Preloading**: Automatic or manual preloading of assets with progress tracking
- **Asset Transformation**: Processing assets during import (resizing, compression, etc.)
- **Asset Collections**: Group assets by type or purpose for organized access
- **Asset Caching**: Optimized asset loading and memory management
- **Dynamic Loading**: Load assets on-demand to improve initial loading times

```typescript
// Example of asset management
import { useAssets } from '@igrajs/core/assets';

// Define assets
const assets = useAssets({
  images: {
    background: 'backgrounds/forest.jpg',
    sprite: 'characters/hero.png'
  },
  audio: {
    music: 'music/ambient.mp3',
    effects: ['sfx/jump.wav', 'sfx/land.wav']
  },
  data: {
    level: 'levels/world1.json'
  }
});

// Access assets in your sketch
function draw() {
  image(assets.images.background, 0, 0);
  // ...
}
```

### Runtime System

The runtime system manages the execution flow of sketches:

- **Rendering Loop**: Optimized animation frame handling with timing controls
- **State Management**: Centralized state handling with reactive updates
- **Event System**: Comprehensive event handling for user interactions
- **Canvas Management**: Multiple canvas layers with compositing operations
- **Context Sharing**: Share WebGL contexts between different rendering engines
- **Resource Management**: Automatic cleanup of resources to prevent memory leaks

```typescript
// Example of runtime usage
import { createRuntime } from '@igrajs/core/runtime';

const runtime = createRuntime({
  fps: 60,
  autoStart: true,
  renderMode: 'webgl2',
  background: '#000000'
});

runtime.onUpdate((time, delta) => {
  // Update logic
});

runtime.onDraw(() => {
  // Drawing code
});

runtime.start();
```

### Projection Mapping Tools

Create immersive visual installations with advanced projection tools:

- **Surface Management**: Define, manipulate, and store mapping surfaces
- **Control Points**: Interactive handles for adjusting projection surfaces
- **Transforms**: Apply complex transformations to projected content
- **Content Masking**: Mask content based on surface boundaries
- **Edge Blending**: Control overlap between multiple projectors
- **Calibration**: Tools for precise calibration of projector setups
- **Export/Import**: Save and load mapping configurations

```typescript
// Example of projection mapping
import { createProjection } from '@igrajs/core/projection';

const projection = createProjection({
  surfaces: [
    {
      type: 'quad',
      name: 'wall',
      points: [
        { x: 0, y: 0 },
        { x: 800, y: 0 },
        { x: 800, y: 600 },
        { x: 0, y: 600 }
      ]
    },
    {
      type: 'bezier',
      name: 'curve',
      points: [/* ... */],
      width: 50,
      resolution: 100
    }
  ]
});

// Map content to surfaces
projection.render(ctx => {
  // Draw content to be mapped
  ctx.fillStyle = 'red';
  ctx.fillRect(0, 0, 100, 100);
});
```

## Integration Capabilities

### Framework Integration

IGRAjs works seamlessly with popular creative coding libraries:

- **p5.js**: First-class support for p5.js with enhanced features
- **three.js**: 3D rendering with scene management and helpers
- **Tone.js**: Audio synthesis and processing with visual integration
- **Canvas API**: Direct access to the HTML5 Canvas API with extensions
- **WebGL**: Low-level access to WebGL for custom rendering
- **Custom Renderers**: Extensible architecture for custom rendering approaches

### Plugin System

Extend the framework's functionality with plugins:

- **Audio Analysis**: Advanced audio processing and visualization
- **Body Recognition**: Pose detection and gesture recognition
- **AR/VR**: Augmented and virtual reality capabilities
- **Machine Learning**: TensorFlow.js integration for ML-powered visuals
- **Physics**: Physics simulations for interactive experiences
- **Data Visualization**: Tools for creating data-driven visuals

### Backend Integration

Connect with the dedicated backend for advanced features:

- **Room System**: Create multi-user experiences with virtual rooms
- **Persistent Storage**: Store and retrieve sketch states and configurations
- **Remote Control**: Control sketches from external devices or interfaces
- **Cross-Device Sync**: Synchronize experiences across multiple devices
- **Authentication**: User authentication for restricted access
- **API Integration**: Connect with external services and APIs

## Configuration System

IGRAjs uses a flexible configuration system that can be tailored to your project's needs:

```typescript
// igra.config.ts
import { defineConfig } from '@igrajs/core/config';

export default defineConfig({
  // Server configuration
  port: 3000,
  host: 'localhost',
  open: true,
  
  // Project structure
  sketchesDir: 'src/sketches',
  assetsDir: 'assets',
  outputDir: 'dist',
  
  // Project metadata
  name: 'My Creative Project',
  author: 'Your Name',
  
  // Features
  features: {
    projection: true,
    audioAnalysis: true,
    bodyRecognition: false,
    midi: true
  },
  
  // Backend configuration
  backend: {
    enabled: true,
    port: 13373
  },
  
  // Build options
  build: {
    minify: true,
    sourcemap: false,
    target: 'esnext'
  },
  
  // Development options
  dev: {
    hotReload: true,
    overlay: true,
    logLevel: 'info'
  },
  
  // Advanced options
  viteOptions: {
    // Custom Vite configuration
  }
});
```

## Development Workflow

### Building the Core Package

```bash
# Build with TypeScript
npm run build

# Clean the build directory
npm run clean

# Reinstall dependencies
npm run reinstall

# Run the pack script (builds and prepares for publishing)
./pack.sh
```

### Integration with Other IGRAjs Packages

The core package integrates with other IGRAjs packages:

- **@igrajs/cli**: Command-line tools for project creation and management
- **@igrajs/plugins**: Additional functionality like audio analysis and body tracking
- **@igrajs/backend**: Backend services for advanced features and multi-user experiences
- **@igrajs/sketches**: Collection of example sketches and starter templates

## Advanced Usage Examples

### Creating a Basic Sketch

```typescript
// src/sketches/basicExample.ts
import { defineSketch } from '@igrajs/core';
import p5 from 'p5';

export default defineSketch({
  name: 'Basic Example',
  description: 'A simple p5.js sketch example',
  
  setup({ p5, assets, params }) {
    // Setup code
    p5.createCanvas(800, 600);
    
    // Define parameters
    params.defineNumber('circleSize', { 
      min: 10, 
      max: 200, 
      value: 100 
    });
    
    params.defineColor('backgroundColor', '#003366');
    params.defineColor('circleColor', '#FF6600');
  },
  
  draw({ p5, params, time }) {
    // Draw code
    p5.background(params.backgroundColor);
    
    p5.fill(params.circleColor);
    p5.noStroke();
    
    const x = p5.width / 2 + Math.sin(time * 0.001) * 100;
    const y = p5.height / 2;
    
    p5.circle(x, y, params.circleSize);
  },
  
  cleanup() {
    // Cleanup code when sketch is unloaded
  }
});
```

### Creating a Projection Mapped Experience

```typescript
// src/sketches/projectionExample.ts
import { defineSketch } from '@igrajs/core';
import { Projection } from '@igrajs/core/projection';

export default defineSketch({
  name: 'Projection Example',
  description: 'A projection mapping example',
  
  setup({ canvas, params }) {
    // Create projection mapper
    this.projection = new Projection(canvas);
    
    // Define surfaces
    this.projection.addSurface('wall', 'quad', [
      { x: 0, y: 0 },
      { x: canvas.width, y: 0 },
      { x: canvas.width, y: canvas.height },
      { x: 0, y: canvas.height }
    ]);
    
    this.projection.addSurface('pillar', 'bezier', [
      // Control points for Bezier curve
      { x: 100, y: 100 },
      { x: 150, y: 200 },
      { x: 200, y: 300 },
      { x: 150, y: 400 }
    ], { width: 50 });
    
    // Parameters for content
    params.defineNumber('speed', { min: 0, max: 2, value: 1 });
    params.defineNumber('density', { min: 5, max: 50, value: 20 });
    params.defineColor('color1', '#ff0000');
    params.defineColor('color2', '#0000ff');
  },
  
  draw({ ctx, params, time, canvas }) {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw content that will be mapped
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, params.color1);
    gradient.addColorStop(1, params.color2);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw animated pattern
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const t = time * 0.001 * params.speed;
    
    for (let i = 0; i < params.density; i++) {
      const x = Math.sin(t + i * 0.5) * canvas.width * 0.4 + canvas.width * 0.5;
      const y = Math.cos(t + i * 0.5) * canvas.height * 0.4 + canvas.height * 0.5;
      const size = 20 + Math.sin(t * 2 + i) * 10;
      
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Apply projection mapping
    this.projection.render();
  }
});
```

## Dependencies

IGRAjs core includes a carefully selected set of dependencies for creative coding:

- **p5.js**: For 2D drawing and creative coding workflows
- **three.js**: For 3D rendering and interactions
- **tone.js**: For audio synthesis and processing
- **TensorFlow.js**: For machine learning capabilities
- **tweakpane**: For creating parameter UI controls
- **socket.io**: For real-time client-server communication
- **canvas-sketch**: For canvas-based artwork and exports
- **recordrtc**: For recording sketches to video
- **rxjs**: For reactive programming patterns

## License

MIT © [Baba Smila](https://github.com/baba-smila)

---

## Resources

- [GitHub Repository](https://github.com/baba-smila/igrajs)
- [Issue Tracker](https://github.com/baba-smila/igrajs/issues)
- [Documentation](https://github.com/baba-smila/igrajs#readme)