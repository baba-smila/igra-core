# IGRAjs SCSS Styles

This directory contains the SCSS stylesheets that define the visual appearance of the IGRAjs framework's user interface components.

## Core Files

- `index.scss` - Main entry point for SCSS styles, imports and aggregates other style files
- `rcontrol.scss` - Styles for runtime controls and UI overlay components

## Subdirectories

### `common/`
Contains common SCSS variables, mixins, and shared styles used throughout the framework.

## Key Features

### UI Component Styling

Styles for the various UI components of the IGRAjs framework:

- **Control Panels**: Styles for parameter control panels
- **Overlay Interfaces**: Styles for runtime overlays and information displays
- **Modal Dialogs**: Styles for modal dialogs and popups
- **Notifications**: Styles for notification components

### Theming System

SCSS variables and structures for consistent theming:

- **Color Palette**: Defined color variables for consistent application
- **Typography**: Font definitions and text styling
- **Spacing**: Consistent spacing and layout values
- **Animation**: Transition and animation definitions

### Responsive Design

Media queries and flexible layouts for different screen sizes:

- **Mobile Adaptations**: Styles that adapt to smaller screens
- **Desktop Layouts**: Optimized layouts for larger screens
- **Flexible Components**: Components that resize correctly in different contexts

## Usage

These SCSS files are compiled during the build process and included in the IGRAjs runtime. Developers normally don't need to modify these files directly, but they can be extended or overridden in project-specific stylesheets as needed.