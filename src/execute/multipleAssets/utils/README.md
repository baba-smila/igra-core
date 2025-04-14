# IGRAjs Asset Management Utilities

This directory contains utility functions that support the asset management system in IGRAjs, specifically handling file operations and path transformations for various environments.

## Core Files

- `copyWithResolvedSymlinks.ts` - Copies files while properly resolving and handling symbolic links
- `getTargetPathSymlink.ts` - Resolves the actual target path of a symbolic link
- `index.ts` - Exports utility functions for use in the asset management system
- `transformCssUrl.ts` - Transforms URLs within CSS files for proper asset resolution
- `viteBase.ts` - Utilities for integrating with Vite's base URL system for asset paths

## Key Features

### File System Utilities

Utilities for working with files and directories:

- **Path Resolution**: Resolve and normalize file paths across different environments
- **Symbolic Link Handling**: Special handling for symbolic links during file operations
- **File Copying**: Copy files with proper path resolution and transformation

### URL Transformation

Utilities for manipulating asset URLs:

- **CSS URL Processing**: Transform URLs in CSS files to point to the correct asset locations
- **Path Normalization**: Ensure consistent path formats across development and production
- **Base Path Handling**: Apply base path prefixes for production deployments

### Vite Integration

Utilities specific to Vite integration:

- **Base URL Management**: Work with Vite's base URL system for asset references
- **Development Mode**: Special handling for assets in Vite's development server
- **Production Builds**: Transform paths for production build output

## Usage

These utilities are primarily used internally by the IGRAjs asset management system, but can be useful for plugin developers who need to extend the asset handling capabilities:

```typescript
import { transformCssUrl, copyWithResolvedSymlinks } from '@igra/core/execute/multipleAssets/utils';

// Transform URLs in CSS content
const cssContent = `
  .background {
    background-image: url('../images/texture.jpg');
  }
`;

const transformedCss = transformCssUrl(cssContent, {
  basePath: '/assets/',
  relativeTo: '/src/styles/'
});

// Copy files with symlink resolution
await copyWithResolvedSymlinks({
  source: '/path/to/source/file.jpg',
  destination: '/path/to/destination/file.jpg',
  preserveSymlinks: false
});
```