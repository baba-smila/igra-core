// Main entry point for the GL2D package
export * from './CanvasWebGLRenderingContext.js';
export * from './WebGLState.js';
export * from './Shader.js';
export * from './Texture.js';
export * from './GLPath2D.js';
export * from './GLGradient.js';
export * from './GLPattern.js';
export * from './GLTransform.js';
export * from './GLText.js';

/**
 * Function to replace a standard 2D context with our WebGL implementation
 * This is the main entry point for using the GL2D library
 */
export function getWebGL2DContext(
  canvas: HTMLCanvasElement,
): CanvasRenderingContext2D {
  // @ts-ignore - we're returning our implementation that satisfies the interface
  return new CanvasWebGLRenderingContext(canvas);
}
