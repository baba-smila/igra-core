# IGRAjs Resource Management

This directory contains the resource management system for IGRAjs, which handles loading, processing, and managing various types of media and assets.

## Core Files

- `index.ts` - Main exports for the resource management module

## Subdirectories

### `audio/`
Contains utilities for loading, processing, and managing audio resources.

### `image/`
Contains utilities for loading, processing, and managing image resources.

### `video/`
Contains utilities for loading, processing, and managing video resources.

### `types/`
Type definitions for the resource management system.

## Key Features

### Resource Loading

The resource management system provides efficient loading mechanisms for various asset types:

- **Preloading**: Load assets before they are needed to ensure smooth performance
- **Progress Tracking**: Monitor loading progress for feedback to users
- **Error Handling**: Graceful handling of loading failures with fallback options
- **Caching**: Smart caching to prevent duplicate loading of the same resource

### Media Management

Specialized handling for different media types:

- **Audio Resources**: Load, decode, and play audio files with precise control
- **Image Resources**: Load, process, and manipulate images with transformations
- **Video Resources**: Load, control, and render video content with timing control

### Asset Optimization

Performance optimization for resource usage:

- **Lazy Loading**: Load resources only when needed
- **Unloading**: Release unused resources to conserve memory
- **Transformation**: Process resources during loading for optimized usage
- **Format Detection**: Automatic selection of optimal formats based on browser support

## Usage Example

```typescript
import { useResources } from '@igra/core/resources';
import { defineSketch } from '@igra/core';

export default defineSketch({
  name: 'Resource Demo',
  
  async setup({ params }) {
    // Define resources to be loaded
    this.resources = useResources({
      // Images
      images: {
        background: 'backgrounds/forest.jpg',
        sprite: 'characters/player.png',
        // Using options for images
        logo: {
          src: 'ui/logo.png',
          options: {
            smooth: false, // Pixel art, no smoothing
            mipmaps: true
          }
        }
      },
      
      // Audio resources
      audio: {
        music: 'audio/background-track.mp3',
        effects: {
          jump: 'audio/jump.wav',
          land: 'audio/land.wav',
          collect: 'audio/collect.mp3'
        }
      },
      
      // Video resources
      video: {
        intro: 'video/intro-sequence.mp4'
      }
    });
    
    // Wait for all resources to load
    await this.resources.loadAll();
    
    // Or load only specific resources
    // await this.resources.load(['images.background', 'audio.music']);
    
    // Setup audio
    this.resources.audio.music.loop = true;
    
    // Parameters to control resource usage
    params.defineBoolean('playMusic', true, () => {
      if (params.playMusic) {
        this.resources.audio.music.play();
      } else {
        this.resources.audio.music.pause();
      }
    });
  },
  
  draw({ ctx, canvas, time }) {
    // Use loaded resources
    if (this.resources.loaded) {
      // Draw background image
      ctx.drawImage(this.resources.images.background, 0, 0, canvas.width, canvas.height);
      
      // Draw sprite with animation
      const spriteFrame = Math.floor(time / 100) % 8;
      const spriteX = spriteFrame * 64;
      
      ctx.drawImage(
        this.resources.images.sprite,
        spriteX, 0, 64, 64,  // Source rectangle
        canvas.width / 2 - 32, canvas.height / 2 - 32, 64, 64  // Destination rectangle
      );
      
      // Play sound effect occasionally
      if (Math.random() < 0.01) {
        this.resources.audio.effects.collect.play();
      }
    } else {
      // Draw loading screen
      const progress = this.resources.loadingProgress;
      
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = 'white';
      ctx.fillRect(
        canvas.width * 0.2,
        canvas.height * 0.48,
        canvas.width * 0.6 * progress,
        canvas.height * 0.04
      );
      
      ctx.strokeStyle = 'white';
      ctx.strokeRect(
        canvas.width * 0.2,
        canvas.height * 0.48,
        canvas.width * 0.6,
        canvas.height * 0.04
      );
      
      ctx.fillStyle = 'white';
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Loading... ${Math.floor(progress * 100)}%`,
        canvas.width / 2,
        canvas.height * 0.45
      );
    }
  },
  
  cleanup() {
    // Unload resources when sketch is unloaded
    this.resources.unloadAll();
  }
});
```