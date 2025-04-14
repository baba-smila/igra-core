# IGRAjs Multiple Assets System

This directory contains the multiple assets management system, which handles the discovery, loading, and processing of assets across different environments in the IGRAjs framework.

## Core Files

- `build.ts` - Asset handling during the build process
- `index.ts` - Main exports for the multiple assets module
- `server.ts` - Asset handling during development server operation
- `types.ts` - Type definitions for the asset management system

## Subdirectories

### `utils/`
Utility functions for asset handling and processing.

## Key Features

### Asset Discovery

The multiple assets system automatically discovers assets in project directories:

- **Pattern Matching**: Find assets based on glob patterns and file types
- **Directory Scanning**: Recursively scan directories for assets
- **Virtual Files**: Handle virtual files in development environment
- **Metadata Extraction**: Extract and store metadata from asset files

### Development Server Integration

Special handling for assets during development:

- **Middleware Integration**: Vite middleware for serving assets during development
- **Hot Reload**: Update assets when source files change
- **Path Resolution**: Resolve asset paths correctly in the development environment
- **Virtual Import Maps**: Generate import maps for assets

### Build Process Integration

Asset handling during the build process:

- **Asset Copying**: Copy assets to the output directory
- **Path Transformation**: Transform asset paths for production use
- **Optimization**: Optionally optimize assets during build
- **Manifest Generation**: Create asset manifests for the production environment

## Usage Example

### Project Configuration

```typescript
// igra.config.ts
import { defineConfig } from '@igra/core/config';

export default defineConfig({
  // Asset configuration
  assetsDir: 'assets',  // Base directory for assets
  
  // Asset patterns for discovery
  assetPatterns: [
    'images/**/*.{png,jpg,jpeg,gif,svg}',
    'audio/**/*.{mp3,wav,ogg}',
    'video/**/*.{mp4,webm}',
    'fonts/**/*.{woff,woff2,ttf,otf}'
  ],
  
  // Build options for assets
  build: {
    // Asset processing during build
    assets: {
      // Optimize assets during build
      optimize: true,
      
      // Custom output directory for assets
      outDir: 'dist/static',
      
      // Base URL for assets in production
      publicPath: '/static/'
    }
  }
});
```

### Accessing Assets in Sketches

```typescript
import { defineSketch } from '@igra/core';
import { useAssets } from '@igra/core/execute/multipleAssets';

export default defineSketch({
  name: 'Asset Demo',
  
  async setup() {
    // Access assets using the multiple assets system
    this.assets = await useAssets({
      // Image assets
      images: [
        'images/background.jpg',
        'images/sprites/player.png'
      ],
      
      // Audio assets
      audio: {
        music: 'audio/soundtrack.mp3',
        sfx: [
          'audio/sfx/jump.wav',
          'audio/sfx/explosion.wav'
        ]
      }
    });
    
    // Load background image
    this.backgroundImage = await this.assets.images[0].load();
    
    // Load and setup audio
    this.music = await this.assets.audio.music.load();
    this.music.loop = true;
    this.music.volume = 0.5;
  },
  
  draw({ ctx, canvas }) {
    // Use loaded assets
    if (this.backgroundImage) {
      ctx.drawImage(this.backgroundImage, 0, 0, canvas.width, canvas.height);
    }
    
    // Additional drawing code
  },
  
  onMouseClick() {
    // Play sound effect
    this.assets.audio.sfx[1].play();
  },
  
  onStart() {
    // Start background music
    this.music.play();
  },
  
  onStop() {
    // Stop background music
    this.music.pause();
  }
});
```

### Dynamic Asset Loading

```typescript
import { defineSketch } from '@igra/core';
import { getAssetPath } from '@igra/core/execute/multipleAssets';

export default defineSketch({
  name: 'Dynamic Asset Loading',
  
  setup({ params }) {
    // Store loaded images
    this.images = [];
    this.currentImage = 0;
    
    // Define parameters
    params.defineSelect('imageSet', {
      options: ['landscapes', 'portraits', 'abstract'],
      value: 'landscapes',
      onChange: this.loadImageSet.bind(this)
    });
    
    // Initial load
    this.loadImageSet(params.imageSet);
  },
  
  async loadImageSet(category) {
    // Clear current images
    this.images = [];
    
    // Get asset path for a pattern
    const assetPattern = `images/${category}/*.jpg`;
    
    // Get paths for all matching assets
    const imagePaths = await getAssetPath(assetPattern);
    
    // Load each image
    for (const path of imagePaths) {
      const img = new Image();
      img.src = path;
      await new Promise(resolve => img.onload = resolve);
      this.images.push(img);
    }
  },
  
  draw({ ctx, canvas, time }) {
    // Display the current image
    if (this.images.length > 0) {
      // Cycle through images every 3 seconds
      const index = Math.floor(time / 3000) % this.images.length;
      const img = this.images[index];
      
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } else {
      // Loading message
      ctx.fillStyle = 'white';
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading images...', canvas.width / 2, canvas.height / 2);
    }
  }
});
```