# IGRAjs Internal Utilities

This directory contains internal utilities and services used by the IGRAjs framework for core functionality that is not directly exposed to end users.

## Core Files

- `banner.ts` - Generates ASCII art banners and text displays for CLI and UI
- `console.ts` - Enhanced console logging and command handling
- `logger.ts` - Structured logging system for development and diagnostics
- `state.ts` - Internal state management and persistence

## Subdirectories

### `socket/`
Contains socket communication utilities for real-time messaging between components.

### `types/`
Type definitions specific to the internal utilities.

## Key Features

### Logging System

The internal logging system provides structured and styled logging for development:

- **Log Levels**: Different logging levels for various types of messages
- **Styling**: Colored and styled console output for better readability
- **Filtering**: Ability to filter logs based on categories or levels
- **Context**: Context-aware logging with relevant metadata

### State Management

Internal state management for the framework:

- **Global State**: Shared state accessible across framework components
- **Persistence**: State persistence between sessions
- **Change Tracking**: Track state changes and apply updates
- **Default Values**: Initialize state with sensible defaults

### Socket Communication

Real-time communication between IGRAjs components:

- **Event Handling**: Send and receive events between components
- **Remote Control**: Communicate with remote instances
- **Backend Integration**: Connect with backend services
- **Message Serialization**: Efficient message encoding and decoding

### Console Enhancements

Extended console functionality:

- **Command Parsing**: Parse and handle console commands
- **Interactive Input**: Enhanced input handling for interactive commands
- **Pretty Printing**: Improved display of complex data structures
- **Progress Indicators**: Loading spinners and progress bars

## Usage Notes

These internal utilities are primarily for framework developers and are not intended to be used directly by end users. They provide the underlying infrastructure that powers the public APIs of the IGRAjs framework.