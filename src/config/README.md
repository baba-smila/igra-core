# IGRAjs Configuration System

This directory contains the configuration system for IGRAjs projects. It provides utilities for defining, loading, and managing configuration settings.

## Core Files

- `IgraConfig.ts` - Defines the configuration interface and type definitions for IGRAjs projects
- `defineConfig.ts` - Helper function to define and validate project configurations
- `index.ts` - Exports the configuration API for use in projects

## Usage Example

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
  
  // Features
  features: {
    projection: true,
    audioAnalysis: true,
    bodyRecognition: false
  },
  
  // Build options
  build: {
    minify: true,
    sourcemap: true
  }
});
```

## Configuration Schema

The IGRAjs configuration system supports the following primary settings:

- **Server Settings**: Control the development and production servers (port, host, etc.)
- **Project Structure**: Define locations of sketches, assets, and output
- **Feature Flags**: Enable/disable specific framework features
- **Build Options**: Control how projects are built for production
- **Development Options**: Configure development environment behavior
- **Backend Settings**: Configure the backend server if used
- **Vite Options**: Customize the underlying Vite configuration

Configurations are type-checked at runtime to prevent common errors.