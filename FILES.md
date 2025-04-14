# IGRAjs Core Files Overview

This document provides an explanation of each direct child file in the IGRAjs core folder.

## Root Files

### `index.html`
The main HTML template used for the development server and as a base for production builds. This file defines the basic HTML structure for IGRAjs applications and includes necessary scripts and styles.

### `pack.sh`
A shell script that automates the build process for publishing the core package. It runs TypeScript compilation, copies necessary assets, and prepares the package for distribution.

### `package.json`
Defines the package metadata, dependencies, and scripts for the core package. This file includes information about the package version, description, author, repository, and lists all the dependencies required by the IGRAjs core.

### `package-lock.json`
A generated file that locks the versions of installed dependencies to ensure consistent installations across different environments.

### `tsconfig.json`
The TypeScript configuration file that specifies compiler options and project settings. It defines how TypeScript files should be compiled, which files to include/exclude, and other compilation settings specific to the IGRAjs core.

### `README.md`
The main documentation file for the IGRAjs core package, providing an overview of the framework's features, usage examples, and integration capabilities.

### `README.html`
An HTML version of the README documentation, potentially generated from the markdown file for display in web browsers.

## Directories

### `.vscode/`
Contains Visual Studio Code specific settings and configurations for the IGRAjs core package development.

### `assets/`
Contains static assets used by the core package, including:
- Favicon files for browser tabs
- Font Awesome icons
- Figlet ASCII art fonts
- SCSS stylesheets
- Web workers for background processing
- Audio worklets for advanced audio processing

### `node_modules/`
A directory containing all installed npm dependencies. This directory is generated when running `npm install` and should not be committed to version control.

### `src/`
The main source code directory containing all TypeScript files for the IGRAjs core functionality. This directory includes utility functions, runtime components, and the main execution context.