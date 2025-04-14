# IGRAjs Execution System

This directory contains the execution system for IGRAjs projects, which is responsible for setting up the environment, loading configurations, and running projects in different modes.

## Core Files

- `ExecutionContext.ts` - The main context class that manages the execution environment
- `actions.ts` - Defines core actions that can be performed on IGRAjs projects
- `cli.ts` - CLI integration for command-line execution
- `commands.ts` - Command definitions for the CLI interface
- `dev.ts` - Development environment setup and utilities
- `errors.ts` - Error definitions and handling
- `index.ts` - Main exports for the execution module
- `logger.ts` - Logging system for development and debugging
- `module.ts` - Module loading and management utilities

## Subdirectories

### `multipleAssets/`
Handles the management of multiple asset types and sources, including asset discovery, loading, and transformation.

## Key Components

### Execution Context

The `ExecutionContext` class is the heart of IGRAjs's execution system. It:

- Loads and parses configuration files
- Sets up development and production servers
- Manages file paths and asset resolution
- Discovers and loads sketches
- Handles hot module replacement
- Manages error reporting and logging

### Actions

The execution system provides several key actions:

- `runDevServer` - Runs a development server with hot reload
- `buildProject` - Builds a project for production
- `createProject` - Creates a new IGRAjs project
- `previewBuild` - Previews a production build locally

## Usage Example

```typescript
import { runDevServer } from '@igrajs/core/execute';

// Run a development server with custom configuration
await runDevServer({
  port: 8000,
  open: true,
  sketchesDir: './src/sketches',
  assetsDir: './assets'
});
```

## Integration with Vite

The execution system integrates with Vite for fast development and optimized builds. It:

- Configures Vite for development and production
- Adds custom middleware for asset handling
- Sets up hot module replacement
- Provides virtual file support for sketch discovery