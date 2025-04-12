import { WebGLState } from './WebGLState.js';
import { Shader } from './Shader.js';
import { Texture } from './Texture.js';
import { GLPath2D } from './GLPath2D.js';
import { GLLinearGradient, GLRadialGradient } from './GLGradient.js';
import { GLPattern } from './GLPattern.js';
import { GLTransform } from './GLTransform.js';
import { GLText } from './GLText.js';
import { CanvasRenderingContext2DExtensions } from '../extensions/CanvasRenderingContext2D.js';
import { rectVertexShader, rectFragmentShader } from './shaders/rectShader.js';
import {
  imageVertexShader,
  imageFragmentShader,
} from './shaders/imageShader.js';
import { pathVertexShader, pathFragmentShader } from './shaders/pathShader.js';
import { textVertexShader, textFragmentShader } from './shaders/textShader.js';

/**
 * A full implementation of CanvasRenderingContext2D using WebGL
 * Each method maps the Canvas2D API to WebGL operations
 */
export class CanvasWebGL2DRenderingContext
  implements
    Omit<CanvasRenderingContext2D, keyof CanvasRenderingContext2DExtensions>
{
  // WebGL context
  private gl: WebGLRenderingContext;

  // Canvas reference
  readonly canvas: HTMLCanvasElement;

  // State stack for save() and restore()
  private stateStack: WebGLState[] = [];
  private currentState: WebGLState;

  // WebGL resources
  private transformMatrix: GLTransform;
  private textRenderer: GLText;

  // Shader programs
  private rectShader: Shader;
  private imageShader: Shader;
  private pathShader: Shader;
  private textShader: Shader;

  // Buffers
  private quadBuffer: WebGLBuffer;

  // Path state
  private currentPath: GLPath2D;

  // Canvas properties
  readonly direction: CanvasDirection = 'inherit';

  // Line constants not available in WebGL but needed for Canvas2D compatibility
  private static readonly LINE_CAP_BUTT = 0;
  private static readonly LINE_CAP_ROUND = 1;
  private static readonly LINE_CAP_SQUARE = 2;

  private static readonly LINE_JOIN_MITER = 0;
  private static readonly LINE_JOIN_ROUND = 1;
  private static readonly LINE_JOIN_BEVEL = 2;

  // Constructor
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    this.canvas = canvas as any;

    // Get WebGL context
    const context = canvas.getContext('webgl');
    if (!context) {
      throw new Error('WebGL is not supported on this browser.');
    }

    this.gl = context as WebGLRenderingContext;

    // Initialize state
    this.currentState = new WebGLState();
    this.transformMatrix = new GLTransform();
    this.textRenderer = new GLText(this.gl);
    this.currentPath = new GLPath2D();

    // Set up WebGL resources
    this.initializeWebGL();
  }
  worker(
    width: number,
    height: number,
    action: string,
    writeBack?: boolean,
  ): () => Promise<ImageData> {
    throw new Error('Method not implemented.');
  }
  /**
   * Check if the WebGL context has been lost
   * @returns true if the underlying WebGL context is lost, false otherwise
   */
  isContextLost(): boolean {
    return this.gl.isContextLost();
  }

  /**
   * Reset the rendering context to its default state
   * This clears all transformations, resets all properties, and clears the canvas
   */
  reset(): void {
    // Reset internal state
    this.currentState = new WebGLState();
    this.stateStack = [];
    this.transformMatrix = new GLTransform();
    this.currentPath = new GLPath2D();

    // Reset WebGL state
    const gl = this.gl;

    // Clear the canvas
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    // Reset viewport
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    // Reset blending to default
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Disable stencil test if it was enabled
    gl.disable(gl.STENCIL_TEST);

    // Reset other WebGL state as needed
    gl.lineWidth(1.0);
  }
  fontKerning: CanvasFontKerning;
  fontStretch: CanvasFontStretch;
  fontVariantCaps: CanvasFontVariantCaps;
  letterSpacing: string;
  textRendering: CanvasTextRendering;
  wordSpacing: string;
  drawFocusIfNeeded(path: unknown, element?: unknown): void {
    // Implementation of drawFocusIfNeeded
    // This method draws a focus outline for an element that has focus
    const gl = this.gl;

    // Process parameters
    let targetPath: GLPath2D;
    let targetElement: Element | null = null;

    if (path instanceof GLPath2D) {
      // First overload: drawFocusIfNeeded(path, element)
      targetPath = path as GLPath2D;
      targetElement = (element as Element) || null;
    } else if (path instanceof Element) {
      // Second overload: drawFocusIfNeeded(element)
      targetPath = this.currentPath;
      targetElement = path as Element;
    } else {
      console.warn('Invalid parameters for drawFocusIfNeeded');
      return;
    }

    // Only draw focus if the element has focus
    if (!targetElement || !targetElement.matches(':focus')) {
      return;
    }

    // Save current state
    const savedStrokeStyle = this.currentState.strokeStyle;
    const savedLineWidth = this.currentState.lineWidth;

    // Set focus style
    this.currentState.strokeStyle = '#000'; // Default focus color
    this.currentState.lineWidth = 1;

    // Stroke the path
    const savedPath = this.currentPath;
    this.currentPath = targetPath;
    this.stroke();
    this.currentPath = savedPath;

    // Restore state
    this.currentState.strokeStyle = savedStrokeStyle;
    this.currentState.lineWidth = savedLineWidth;
  }

  /**
   * Set up WebGL resources - shaders, buffers, etc.
   */
  private initializeWebGL(): void {
    const gl = this.gl;

    // Log details about the WebGL context for debugging
    console.log("WebGL Context Info:", {
      canvas: {
        width: this.canvas.width,
        height: this.canvas.height
      },
      webglVendor: gl.getParameter(gl.VENDOR),
      webglRenderer: gl.getParameter(gl.RENDERER),
      webglVersion: gl.getParameter(gl.VERSION),
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      maxViewportDims: gl.getParameter(gl.MAX_VIEWPORT_DIMS),
      aliasedLineWidthRange: gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE)
    });

    // Ensure the canvas dimensions are valid
    if (this.canvas.width === 0 || this.canvas.height === 0) {
      console.error("Canvas has zero width or height, WebGL rendering will not work");
      return;
    }

    try {
      // Create shader programs - wrapped in try/catch to handle compilation errors
      this.initializeShaders();

      // Create vertex buffer for a quad (2 triangles)
      const quadBuffer = gl.createBuffer();
      if (!quadBuffer) {
        throw new Error('Failed to create WebGL buffer');
      }

      this.quadBuffer = quadBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);

      // Vertices for a quad (x, y coordinates)
      const vertices = new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);

      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

      // Set up blending with pre-multiplied alpha
      gl.enable(gl.BLEND);

      // Fix: Use correct blending mode for canvas rendering - this is the most common WebGL issue
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // Set viewport to match canvas size
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);

      // Clear to a visible color first to diagnose rendering issues
      gl.clearColor(0.1, 0.1, 0.1, 0.1); // Light gray, semi-transparent
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Then clear to transparent
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Draw a simple rectangle to test the rendering pipeline is working
      this.drawDebugRect();

    } catch (error) {
      console.error("WebGL initialization error:", error);
    }
  }

  /**
   * Draw a simple debug rectangle to verify the WebGL pipeline works
   */
  private drawDebugRect(): void {
    try {
      // Save current state
      this.save();

      // Set a visible fill style
      this.fillStyle = 'rgba(255, 0, 0, 0.5)';

      // Draw a rectangle that should be visible
      this.fillRect(10, 10, 50, 50);

      // Restore state
      this.restore();

      // Check if the rectangle was drawn
      const pixels = new Uint8Array(4);
      this.gl.readPixels(20, this.canvas.height - 20, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixels);

      if (pixels[0] > 0) {
        console.log("Debug rectangle rendered successfully!");
      } else {
        console.warn("Debug rectangle failed to render. WebGL pipeline may be broken.");
      }
    } catch (error) {
      console.error("Debug rendering error:", error);
    }
  }

  /**
   * Initialize shader programs
   */
  private initializeShaders(): void {
    // Rectangle shader (for fillRect, clearRect, etc.)
    this.rectShader = new Shader(this.gl, rectVertexShader, rectFragmentShader);

    // Image shader (for drawImage)
    this.imageShader = new Shader(
      this.gl,
      imageVertexShader,
      imageFragmentShader,
    );

    // Path shader (for fill/stroke operations)
    this.pathShader = new Shader(this.gl, pathVertexShader, pathFragmentShader);

    // Text shader (similar to image shader)
    this.textShader = new Shader(this.gl, textVertexShader, textFragmentShader);
  }

  /**
   * Parse a CSS color string to RGBA values
   * @param color The CSS color string
   * @returns An array of [r, g, b, a] values in the range 0-1
   */
  private parseColor(color: string): [number, number, number, number] {
    // Create a temporary canvas to parse the color
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return [0, 0, 0, 1]; // Default to black if parsing fails
    }

    // Set the color and read back the pixel data
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;

    // Convert from 0-255 to 0-1 range
    return [data[0] / 255, data[1] / 255, data[2] / 255, data[3] / 255];
  }

  // --- Canvas state management methods ---

  /**
   * Save the current state
   */
  save(): void {
    // Push the current state onto the stack
    this.stateStack.push(this.currentState.clone());

    // WebGL state is captured in currentState
  }

  /**
   * Restore to the previously saved state
   */
  restore(): void {
    if (this.stateStack.length > 0) {
      this.currentState = this.stateStack.pop();

      // Note: in a full implementation, we would need to update WebGL state
      // based on the restored context state
    }
  }

  /**
   * Reset the current transformation matrix
   */
  resetTransform(): void {
    this.transformMatrix.reset();
    this.currentState.currentTransform = new DOMMatrix();
  }

  // --- Canvas transformation methods ---

  /**
   * Scale the transformation matrix
   */
  scale(x: number, y: number): void {
    this.transformMatrix.scale(x, y);
    this.currentState.currentTransform.scaleSelf(x, y);
  }

  /**
   * Rotate the transformation matrix
   */
  rotate(angle: number): void {
    this.transformMatrix.rotate(angle);
    this.currentState.currentTransform.rotateSelf((angle * 180) / Math.PI);
  }

  /**
   * Translate the transformation matrix
   */
  translate(x: number, y: number): void {
    this.transformMatrix.translate(x, y);
    this.currentState.currentTransform.translateSelf(x, y);
  }

  /**
   * Apply a transformation matrix
   */
  transform(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ): void {
    this.transformMatrix.transform(a, b, c, d, e, f);
    this.currentState.currentTransform.multiplySelf(
      new DOMMatrix([a, b, c, d, e, f]),
    );
  }

  /**
   * Set the transformation matrix
   */
  setTransform(
    transformOrA: number | DOMMatrix2DInit,
    b?: number,
    c?: number,
    d?: number,
    e?: number,
    f?: number,
  ): void {
    if (
      typeof transformOrA === 'number' &&
      b !== undefined &&
      c !== undefined &&
      d !== undefined &&
      e !== undefined &&
      f !== undefined
    ) {
      // Handle the 6-parameter version
      this.transformMatrix.setTransform(transformOrA, b, c, d, e, f);
      this.currentState.currentTransform = new DOMMatrix([
        transformOrA,
        b,
        c,
        d,
        e,
        f,
      ]);
    } else if (transformOrA && typeof transformOrA === 'object') {
      // Handle the DOMMatrix2DInit version
      const matrix = new DOMMatrix(transformOrA as any);
      this.transformMatrix.setFromDOMMatrix(matrix);
      this.currentState.currentTransform = matrix;
    }
  }

  // --- Canvas rectangle operations ---

  /**
   * Fill a rectangle
   */
  fillRect(x: number, y: number, width: number, height: number): void {
    const gl = this.gl;

    // Use the rectangle shader
    this.rectShader.use();

    // Set up vertex attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const posLocation = this.rectShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.rectShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the rectangle dimensions
    this.rectShader.setVec4('uRect', x, y, width, height);

    // Set the canvas dimensions for proper coordinate conversion
    this.rectShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set fill color or pattern
    let fillType = 0; // 0: solid color, 1: gradient, 2: pattern

    if (typeof this.currentState.fillStyle === 'string') {
      // Solid color
      const color = this.parseColor(this.currentState.fillStyle as string);
      // Apply global alpha
      color[3] *= this.currentState.globalAlpha;
      this.rectShader.setVec4('uColor', color[0], color[1], color[2], color[3]);
    } else if (
      this.currentState.fillStyle instanceof GLLinearGradient ||
      this.currentState.fillStyle instanceof GLRadialGradient
    ) {
      // Gradient
      fillType = 1;
      const gradient = this.currentState.fillStyle as
        | GLLinearGradient
        | GLRadialGradient;
      const texture = gradient.getTexture();

      // Bind the gradient texture
      texture.bind(0);
      this.rectShader.setInt('uTexture', 0);
    } else if (this.currentState.fillStyle instanceof GLPattern) {
      // Pattern
      fillType = 2;
      const pattern = this.currentState.fillStyle as GLPattern;
      const texture = pattern.getTexture();

      // Bind the pattern texture
      texture.bind(0);
      this.rectShader.setInt('uTexture', 0);
    }

    // Set the fill type
    this.rectShader.setInt('uFillType', fillType);

    // Draw the rectangle
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /**
   * Clear a rectangle
   */
  clearRect(x: number, y: number, width: number, height: number): void {
    // In WebGL, we can use scissor test for efficient clearing
    const gl = this.gl;

    gl.enable(gl.SCISSOR_TEST);

    // WebGL scissor uses bottom-left origin, so adjust Y coordinate
    const scissorY = this.canvas.height - (y + height);
    gl.scissor(x, scissorY, width, height);

    // Clear to transparent
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.disable(gl.SCISSOR_TEST);
  }

  /**
   * Stroke a rectangle (outline)
   */
  strokeRect(x: number, y: number, width: number, height: number): void {
    // Create a path for the rectangle outline and stroke it
    const path = new GLPath2D();
    path.rect(x, y, width, height);

    // Save the current path and restore it after
    const savedPath = this.currentPath;
    this.currentPath = path;

    this.stroke();

    // Restore the original path
    this.currentPath = savedPath;
  }

  // --- Canvas path methods ---

  /**
   * Begin a new path
   */
  beginPath(): void {
    this.currentPath = new GLPath2D();
  }

  /**
   * Close the current path
   */
  closePath(): void {
    this.currentPath.closePath();
  }

  /**
   * Move to a new position without drawing
   */
  moveTo(x: number, y: number): void {
    this.currentPath.moveTo(x, y);
  }

  /**
   * Draw a line from current position to the specified point
   */
  lineTo(x: number, y: number): void {
    this.currentPath.lineTo(x, y);
  }

  /**
   * Draw a bezier curve
   */
  bezierCurveTo(
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number,
  ): void {
    this.currentPath.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y);
  }

  /**
   * Draw a quadratic curve
   */
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void {
    this.currentPath.quadraticCurveTo(cpx, cpy, x, y);
  }

  /**
   * Draw an arc
   */
  arc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
    counterclockwise?: boolean,
  ): void {
    this.currentPath.arc(x, y, radius, startAngle, endAngle, counterclockwise);
  }

  /**
   * Draw an arc to a point
   */
  arcTo(x1: number, y1: number, x2: number, y2: number, radius: number): void {
    this.currentPath.arcTo(x1, y1, x2, y2, radius);
  }

  /**
   * Draw an ellipse
   */
  ellipse(
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    rotation: number,
    startAngle: number,
    endAngle: number,
    counterclockwise?: boolean,
  ): void {
    this.currentPath.ellipse(
      x,
      y,
      radiusX,
      radiusY,
      rotation,
      startAngle,
      endAngle,
      counterclockwise,
    );
  }

  /**
   * Draw a rectangle as part of the current path
   */
  rect(x: number, y: number, width: number, height: number): void {
    this.currentPath.rect(x, y, width, height);
  }

  /**
   * Fill the current path
   */
  fill(
    pathOrFillRule?: Path2D | CanvasFillRule,
    fillRule?: CanvasFillRule,
  ): void {
    // This is a simplified implementation - a real one would be more complex
    const gl = this.gl;

    let targetPath: GLPath2D = this.currentPath;
    let targetFillRule: CanvasFillRule | undefined = fillRule;

    // Handle overloads
    if (pathOrFillRule instanceof Path2D) {
      // Use the provided path if it's a GLPath2D
      if (pathOrFillRule instanceof GLPath2D) {
        targetPath = pathOrFillRule;
      } else {
        // For non-GLPath2D paths, we would need a conversion strategy
        console.warn('Non-GLPath2D paths are not fully supported');
        return;
      }
    } else if (typeof pathOrFillRule === 'string') {
      // If first arg is a fill rule
      targetFillRule = pathOrFillRule as CanvasFillRule;
    }

    // Convert the path to line segments
    const lineSegments = targetPath.toLineSegments();

    // Create a buffer for the path vertices
    const pathBuffer = gl.createBuffer();
    if (!pathBuffer) {
      console.error('Failed to create path buffer');
      return;
    }

    // Upload path data
    gl.bindBuffer(gl.ARRAY_BUFFER, pathBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, lineSegments, gl.STATIC_DRAW);

    // Use the path shader
    this.pathShader.use();

    // Set up vertex attributes
    const posLocation = this.pathShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.pathShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the canvas dimensions for proper coordinate conversion
    this.pathShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set fill color
    if (typeof this.currentState.fillStyle === 'string') {
      const color = this.parseColor(this.currentState.fillStyle as string);
      // Apply global alpha
      color[3] *= this.currentState.globalAlpha;
      this.pathShader.setVec4('uColor', color[0], color[1], color[2], color[3]);
    } else {
      // Default to black if fillStyle isn't a string
      this.pathShader.setVec4('uColor', 0, 0, 0, this.currentState.globalAlpha);
    }

    // Draw the path
    // In a real implementation, we would triangulate the path
    // For this simple version, we just draw the line segments
    gl.drawArrays(gl.LINES, 0, lineSegments.length / 2);

    // Clean up
    gl.deleteBuffer(pathBuffer);
  }

  /**
   * Stroke the current path
   */
  stroke(path?: Path2D): void {
    const gl = this.gl;

    let targetPath: GLPath2D = this.currentPath;

    // Handle optional path parameter
    if (path) {
      if (path instanceof GLPath2D) {
        targetPath = path;
      } else {
        // For non-GLPath2D paths, we would need a conversion strategy
        console.warn('Non-GLPath2D paths are not fully supported');
        return;
      }
    }

    // Convert the path to line segments
    const lineSegments = targetPath.toLineSegments();

    // Create a buffer for the path vertices
    const pathBuffer = gl.createBuffer();
    if (!pathBuffer) {
      console.error('Failed to create path buffer');
      return;
    }

    // Upload path data
    gl.bindBuffer(gl.ARRAY_BUFFER, pathBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, lineSegments, gl.STATIC_DRAW);

    // Use the path shader
    this.pathShader.use();

    // Set up vertex attributes
    const posLocation = this.pathShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.pathShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the canvas dimensions for proper coordinate conversion
    this.pathShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set stroke color
    if (typeof this.currentState.strokeStyle === 'string') {
      const color = this.parseColor(this.currentState.strokeStyle as string);
      // Apply global alpha
      color[3] *= this.currentState.globalAlpha;
      this.pathShader.setVec4('uColor', color[0], color[1], color[2], color[3]);
    } else {
      // Default to black if strokeStyle isn't a string
      this.pathShader.setVec4('uColor', 0, 0, 0, this.currentState.globalAlpha);
    }

    // Set line width
    gl.lineWidth(
      Math.min(
        this.currentState.lineWidth,
        gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE)[1],
      ),
    );

    // Handle line join and cap styles
    let glLineJoin: number;
    switch (this.currentState.lineJoin) {
      case 'round':
        glLineJoin = CanvasWebGL2DRenderingContext.LINE_JOIN_ROUND;
        break;
      case 'bevel':
        glLineJoin = CanvasWebGL2DRenderingContext.LINE_JOIN_BEVEL;
        break;
      case 'miter':
      default:
        glLineJoin = CanvasWebGL2DRenderingContext.LINE_JOIN_MITER;
        break;
    }

    let glLineCap: number;
    switch (this.currentState.lineCap) {
      case 'round':
        glLineCap = CanvasWebGL2DRenderingContext.LINE_CAP_ROUND;
        break;
      case 'square':
        glLineCap = CanvasWebGL2DRenderingContext.LINE_CAP_SQUARE;
        break;
      case 'butt':
      default:
        glLineCap = CanvasWebGL2DRenderingContext.LINE_CAP_BUTT;
        break;
    }

    // Note: WebGL doesn't directly support these settings for lines
    // In a real implementation, we would generate geometry for proper line joins and caps

    // Implementation for line dash would require generating a custom pattern
    // of line segments based on the dash array
    const hasDash = this.currentState.lineDash.length > 0;

    if (hasDash) {
      // For dashed lines, we need to generate segments based on the dash pattern
      // This is a simplified implementation - a real one would be more complex
      // Draw line segments
      let dashOffset = this.currentState.lineDashOffset;
      let dashPhase = 0;
      let dashIndex = 0;

      // The actual implementation would involve:
      // 1. Calculating path length
      // 2. Going along the path and splitting it into segments according to dash pattern
      // 3. Drawing only the solid parts
      console.warn('Line dash is implemented in a simplified manner');

      // For now, we'll draw the lines without dashing
      gl.drawArrays(gl.LINES, 0, lineSegments.length / 2);
    } else {
      // For solid lines, just draw the lines
      gl.drawArrays(gl.LINE_STRIP, 0, lineSegments.length / 2);
    }

    // Clean up
    gl.deleteBuffer(pathBuffer);
  }

  /**
   * Clip the drawing to the current path
   */
  clip(
    pathOrFillRule?: Path2D | CanvasFillRule,
    fillRule?: CanvasFillRule,
  ): void {
    const gl = this.gl;

    let targetPath: GLPath2D = this.currentPath;
    let targetFillRule: CanvasFillRule = 'nonzero'; // Default fill rule

    // Handle overloads
    if (pathOrFillRule instanceof Path2D) {
      // Use the provided path
      if (pathOrFillRule instanceof GLPath2D) {
        targetPath = pathOrFillRule;
      } else {
        console.warn('Non-GLPath2D paths are not fully supported');
        return;
      }

      if (fillRule) {
        targetFillRule = fillRule;
      }
    } else if (typeof pathOrFillRule === 'string') {
      // If first arg is a fill rule
      targetFillRule = pathOrFillRule as CanvasFillRule;
    }

    // In WebGL 1.0, we can use the stencil buffer for clipping
    // Enable the stencil test
    gl.enable(gl.STENCIL_TEST);

    // Save current stencil settings
    const savedStencilFuncRef = gl.getParameter(gl.STENCIL_REF);
    const savedStencilFuncMask = gl.getParameter(gl.STENCIL_VALUE_MASK);
    const savedStencilFuncFunc = gl.getParameter(gl.STENCIL_FUNC);
    const savedStencilOpStencilFail = gl.getParameter(gl.STENCIL_FAIL);
    const savedStencilOpDepthFail = gl.getParameter(gl.STENCIL_PASS_DEPTH_FAIL);
    const savedStencilOpDepthPass = gl.getParameter(gl.STENCIL_PASS_DEPTH_PASS);

    // Clear stencil buffer to 0
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);

    // Set stencil operations
    // We'll draw the path to the stencil buffer
    gl.stencilFunc(gl.ALWAYS, 1, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);

    // Disable color writing (we're only updating the stencil buffer)
    gl.colorMask(false, false, false, false);

    // Draw the clipping path to the stencil buffer
    // We could reuse the fill() method, but we need to modify stencil settings
    // Convert the path to line segments (or better, triangles)
    const lineSegments = targetPath.toLineSegments();

    // Create a buffer for the path vertices
    const pathBuffer = gl.createBuffer();
    if (!pathBuffer) {
      console.error('Failed to create path buffer for clipping');
      return;
    }

    // Upload path data
    gl.bindBuffer(gl.ARRAY_BUFFER, pathBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, lineSegments, gl.STATIC_DRAW);

    // Use the path shader
    this.pathShader.use();

    // Set up vertex attributes
    const posLocation = this.pathShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.pathShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the canvas dimensions for proper coordinate conversion
    this.pathShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set a dummy color (it won't be written to the color buffer)
    this.pathShader.setVec4('uColor', 1, 1, 1, 1);

    // Draw the path to the stencil buffer
    gl.drawArrays(gl.TRIANGLES, 0, lineSegments.length / 2);

    // Clean up
    gl.deleteBuffer(pathBuffer);

    // Set up stencil test for future drawing
    // Only draw where the stencil buffer is set to 1
    gl.stencilFunc(gl.EQUAL, 1, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);

    // Re-enable color writing
    gl.colorMask(true, true, true, true);

    // Update the current state to track that clipping is active
    this.currentState.clipPath = targetPath;

    // Note: In a complete implementation, we would need to handle nesting of clip() calls
    // by using different stencil buffer values or an intersection approach
  }

  /**
   * Set the line dash pattern
   */
  setLineDash(segments: number[]): void {
    this.currentState.lineDash = segments.slice();
  }

  /**
   * Get the current line dash pattern
   */
  getLineDash(): number[] {
    return this.currentState.lineDash.slice();
  }

  /**
   * Set the line dash offset
   */
  set lineDashOffset(value: number) {
    this.currentState.lineDashOffset = value;
  }

  /**
   * Get the line dash offset
   */
  get lineDashOffset(): number {
    return this.currentState.lineDashOffset;
  }

  /**
   * Test if a point is in the current path
   */
  isPointInPath(x: number, y: number, fillRule?: CanvasFillRule): boolean;
  isPointInPath(
    path: Path2D,
    x: number,
    y: number,
    fillRule?: CanvasFillRule,
  ): boolean;
  isPointInPath(
    pathOrX: Path2D | number,
    xOrY: number,
    fillRuleOrY?: CanvasFillRule | number,
    fillRule?: CanvasFillRule,
  ): boolean {
    // Determine which overload is being used
    let targetPath: GLPath2D;
    let testX: number;
    let testY: number;
    let targetFillRule: CanvasFillRule = 'nonzero'; // Default fill rule

    if (typeof pathOrX === 'number') {
      // First overload: isPointInPath(x, y, fillRule?)
      targetPath = this.currentPath;
      testX = pathOrX;
      testY = xOrY as number;

      if (fillRuleOrY && typeof fillRuleOrY === 'string') {
        targetFillRule = fillRuleOrY as CanvasFillRule;
      }
    } else {
      // Second overload: isPointInPath(path, x, y, fillRule?)
      if (!(pathOrX instanceof GLPath2D)) {
        console.warn('Non-GLPath2D paths are not fully supported');
        return false;
      }

      targetPath = pathOrX as GLPath2D;
      testX = xOrY as number;
      testY = fillRuleOrY as number;

      if (fillRule) {
        targetFillRule = fillRule;
      }
    }

    // Apply the current transform to the test point
    const matrix = this.currentState.currentTransform;
    if (matrix) {
      // Create a DOMPoint with the test coordinates
      const point = new DOMPoint(testX, testY);

      // Apply the inverse of the current transform
      const invertedMatrix = matrix.inverse();
      const transformedPoint = invertedMatrix.transformPoint(point);

      // Update the test coordinates with the transformed point
      testX = transformedPoint.x;
      testY = transformedPoint.y;
    }

    // Use ray casting algorithm to determine if the point is inside the path
    return this.pointInPath(targetPath, testX, testY, targetFillRule);
  }

  /**
   * Ray casting algorithm to test if a point is inside a path
   */
  private pointInPath(
    path: GLPath2D,
    x: number,
    y: number,
    fillRule: CanvasFillRule,
  ): boolean {
    // Get all points and commands from the path
    const commands = path.getCommands();
    const points = path.getPoints();

    // For complex paths, we should triangulate and use point-in-triangle tests
    // This is a simple implementation using the ray casting algorithm (even-odd rule)
    // For non-zero rule, we would need to track winding number

    let inside = false;
    let pointIndex = 0;

    // For each segment in the path
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];

      switch (cmd) {
        case 1: // LINE_TO
          // Get the previous point and the current point
          const x1 = i > 0 ? points[pointIndex - 2] : points[0];
          const y1 = i > 0 ? points[pointIndex - 1] : points[1];
          const x2 = points[pointIndex];
          const y2 = points[pointIndex + 1];

          // Perform ray casting test (horizontal ray from test point to the right)
          // If the line segment crosses the ray, toggle 'inside' state
          if (
            ((y1 <= y && y2 > y) || (y1 > y && y2 <= y)) &&
            x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) > x
          ) {
            inside = !inside;
          }

          pointIndex += 2;
          break;

        case 0: // MOVE_TO
          pointIndex += 2;
          break;

        // For more complex commands (curves, arcs), we would need to
        // approximate them with line segments and test those
        default:
          // Skip other commands for this simplified implementation
          // In a real implementation, we'd handle bezier curves, arcs, etc.
          pointIndex += 2; // Assume each command uses 2 points minimum
          break;
      }
    }

    // For non-zero winding rule, we would return a different result based on winding number
    if (fillRule === 'evenodd') {
      return inside;
    } else {
      // For 'nonzero' rule in a complete implementation, we'd calculate winding number
      // For this simplified version, we'll still use the even-odd result
      return inside;
    }
  }

  /**
   * Test if a point is on the stroke of the current path
   */
  isPointInStroke(x: number, y: number): boolean;
  isPointInStroke(path: Path2D, x: number, y: number): boolean;
  isPointInStroke(pathOrX: Path2D | number, xOrY: number, y?: number): boolean {
    // Determine which overload is being used
    let targetPath: GLPath2D;
    let testX: number;
    let testY: number;

    if (typeof pathOrX === 'number') {
      // First overload: isPointInStroke(x, y)
      targetPath = this.currentPath;
      testX = pathOrX;
      testY = xOrY as number;
    } else {
      // Second overload: isPointInStroke(path, x, y)
      if (!(pathOrX instanceof GLPath2D)) {
        console.warn('Non-GLPath2D paths are not fully supported');
        return false;
      }

      targetPath = pathOrX as GLPath2D;
      testX = xOrY as number;
      testY = y as number;
    }

    // Apply the current transform to the test point
    const matrix = this.currentState.currentTransform;
    if (matrix) {
      // Create a DOMPoint with the test coordinates
      const point = new DOMPoint(testX, testY);

      // Apply the inverse of the current transform
      const invertedMatrix = matrix.inverse();
      const transformedPoint = invertedMatrix.transformPoint(point);

      // Update the test coordinates with the transformed point
      testX = transformedPoint.x;
      testY = transformedPoint.y;
    }

    // Use distance-based algorithm to determine if the point is on the stroke
    return this.pointOnStroke(targetPath, testX, testY);
  }

  /**
   * Distance-based algorithm to test if a point is on the stroke of a path
   */
  private pointOnStroke(path: GLPath2D, x: number, y: number): boolean {
    // Get all points and commands from the path
    const commands = path.getCommands();
    const points = path.getPoints();

    // Get line width (half the stroke width)
    const lineWidth = this.currentState.lineWidth / 2;
    let pointIndex = 0;

    // For each segment in the path
    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];

      switch (cmd) {
        case 1: // LINE_TO
          // Get the previous point and the current point
          const x1 = i > 0 ? points[pointIndex - 2] : points[0];
          const y1 = i > 0 ? points[pointIndex - 1] : points[1];
          const x2 = points[pointIndex];
          const y2 = points[pointIndex + 1];

          // Calculate the distance from the point to the line segment
          const distance = this.distanceToLineSegment(x, y, x1, y1, x2, y2);

          // Check if the distance is less than or equal to the line width
          if (distance <= lineWidth) {
            return true;
          }

          pointIndex += 2;
          break;

        case 0: // MOVE_TO
          pointIndex += 2;
          break;

        // For more complex commands (curves, arcs), we would need to
        // approximate them with line segments and test those
        default:
          // Skip other commands for this simplified implementation
          pointIndex += 2; // Assume each command uses 2 points minimum
          break;
      }
    }

    return false;
  }

  /**
   * Calculate the distance from a point to a line segment
   */
  private distanceToLineSegment(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    // Calculate the squared length of the line segment
    const lenSq = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);

    if (lenSq === 0) {
      // Line segment is a point, return distance to the point
      return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
    }

    // Calculate projection of the point onto the line
    const t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / lenSq;

    if (t < 0) {
      // Point projects outside the line segment, beyond the 'x1,y1' endpoint
      return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
    } else if (t > 1) {
      // Point projects outside the line segment, beyond the 'x2,y2' endpoint
      return Math.sqrt((px - x2) * (px - x2) + (py - y2) * (py - y2));
    } else {
      // Point projects onto the line segment
      const projX = x1 + t * (x2 - x1);
      const projY = y1 + t * (y2 - y1);
      return Math.sqrt(
        (px - projX) * (px - projX) + (py - projY) * (py - projY),
      );
    }
  }

  /**
   * Create an ImageData object with the specified dimensions or copy from an existing ImageData
   */
  createImageData(width: number, height: number): ImageData;
  createImageData(imagedata: ImageData): ImageData;
  createImageData(
    widthOrImageData: number | ImageData,
    height?: number,
  ): ImageData {
    if (typeof widthOrImageData === 'number' && height !== undefined) {
      // Create a new ImageData with the specified dimensions
      return new ImageData(widthOrImageData, height);
    } else if (widthOrImageData instanceof ImageData) {
      // Create a new ImageData with the same dimensions as the provided one
      return new ImageData(widthOrImageData.width, widthOrImageData.height);
    }

    // Default fallback (should not reach here with proper type checking)
    return new ImageData(1, 1);
  }

  /**
   * Get pixel data from a region of the canvas
   */
  getImageData(sx: number, sy: number, sw: number, sh: number): ImageData {
    const gl = this.gl;

    // Ensure dimensions are valid
    sw = Math.max(1, Math.floor(sw));
    sh = Math.max(1, Math.floor(sh));

    // Create an array to hold the pixel data (RGBA format, 1 byte per channel)
    const pixelData = new Uint8Array(sw * sh * 4);

    // Read pixels from the WebGL context
    gl.readPixels(
      sx,
      this.canvas.height - sy - sh,
      sw,
      sh,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixelData,
    );

    // Create ImageData object
    // Note: The Y-axis is flipped in WebGL (0,0 is bottom-left) compared to Canvas2D (0,0 is top-left)
    // We need to flip the data vertically
    const imageData = new ImageData(sw, sh);
    const data = imageData.data;

    // Flip the data vertically as we copy it
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        // Source index (WebGL pixel data)
        const sourceIdx = (y * sw + x) * 4;

        // Destination index (flipping Y)
        const destIdx = ((sh - y - 1) * sw + x) * 4;

        data[destIdx] = pixelData[sourceIdx]; // R
        data[destIdx + 1] = pixelData[sourceIdx + 1]; // G
        data[destIdx + 2] = pixelData[sourceIdx + 2]; // B
        data[destIdx + 3] = pixelData[sourceIdx + 3]; // A
      }
    }

    return imageData;
  }

  /**
   * Put pixel data onto the canvas
   */
  putImageData(imagedata: ImageData, dx: number, dy: number): void;
  putImageData(
    imagedata: ImageData,
    dx: number,
    dy: number,
    dirtyX: number,
    dirtyY: number,
    dirtyWidth: number,
    dirtyHeight: number,
  ): void;
  putImageData(
    imagedata: ImageData,
    dx: number,
    dy: number,
    dirtyX?: number,
    dirtyY?: number,
    dirtyWidth?: number,
    dirtyHeight?: number,
  ): void {
    // Determine the region to draw
    const width = imagedata.width;
    const height = imagedata.height;

    let sx = 0;
    let sy = 0;
    let sw = width;
    let sh = height;

    // If dirty rectangle is specified, use it to limit the region
    if (
      dirtyX !== undefined &&
      dirtyY !== undefined &&
      dirtyWidth !== undefined &&
      dirtyHeight !== undefined
    ) {
      sx = Math.max(0, dirtyX);
      sy = Math.max(0, dirtyY);
      sw = Math.min(width - sx, dirtyWidth);
      sh = Math.min(height - sy, dirtyHeight);
    }

    // Create a temporary canvas to hold the image data
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = sw;
    tempCanvas.height = sh;

    // Get the 2D context from the temporary canvas
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) {
      console.error('Failed to create temporary context for putImageData');
      return;
    }

    // Put the image data on the temporary canvas
    tempCtx.putImageData(imagedata, -sx, -sy);

    // Draw the temporary canvas to our WebGL canvas
    this.drawImage(tempCanvas, dx + sx, dy + sy);
  }

  /**
   * Draw an image to the canvas
   * Implementation of all overloads of drawImage
   */
  drawImage(image: CanvasImageSource, dx: number, dy: number): void;
  drawImage(
    image: CanvasImageSource,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void;
  drawImage(
    image: CanvasImageSource,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void;
  drawImage(
    image: CanvasImageSource,
    arg1: number,
    arg2: number,
    arg3?: number,
    arg4?: number,
    arg5?: number,
    arg6?: number,
    arg7?: number,
    arg8?: number,
  ): void {
    const gl = this.gl;

    // Create a texture from the image
    const texture = new Texture(gl, image as TexImageSource);

    // Use the image shader
    this.imageShader.use();

    // Set up vertex attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const posLocation = this.imageShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.imageShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the canvas dimensions for proper coordinate conversion
    this.imageShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set alpha
    this.imageShader.setFloat('uAlpha', this.currentState.globalAlpha);

    // Bind the texture
    texture.bind(0);
    this.imageShader.setInt('uTexture', 0);

    // Parse arguments to determine source and destination rectangles
    let sx = 0,
      sy = 0,
      sw = 0,
      sh = 0,
      dx = 0,
      dy = 0,
      dw = 0,
      dh = 0;

    if (arguments.length === 3) {
      // drawImage(image, dx, dy)
      dx = arg1;
      dy = arg2;
      dw = texture.width;
      dh = texture.height;

      sx = 0;
      sy = 0;
      sw = texture.width;
      sh = texture.height;
    } else if (arguments.length === 5) {
      // drawImage(image, dx, dy, dw, dh)
      dx = arg1;
      dy = arg2;
      dw = arg3 as number;
      dh = arg4 as number;

      sx = 0;
      sy = 0;
      sw = texture.width;
      sh = texture.height;
    } else if (arguments.length === 9) {
      // drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh)
      sx = arg1;
      sy = arg2;
      sw = arg3 as number;
      sh = arg4 as number;
      dx = arg5 as number;
      dy = arg6 as number;
      dw = arg7 as number;
      dh = arg8 as number;
    }

    // Set source rectangle (normalized to texture coordinates 0-1)
    this.imageShader.setVec4(
      'uSourceRect',
      sx / texture.width,
      sy / texture.height,
      sw / texture.width,
      sh / texture.height,
    );

    // Set destination rectangle
    this.imageShader.setVec4('uDestRect', dx, dy, dw, dh);

    // Draw the image
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  getContextAttributes(): any {
    return {
      alpha: true,
      desynchronized: false,
      colorSpace: 'srgb',
      willReadFrequently: false,
    };
  }

  // --- Helper methods ---

  /**
   * Clean up resources when the context is no longer needed
   */
  dispose(): void {
    const gl = this.gl;

    // Clean up shaders
    this.rectShader.dispose();
    this.imageShader.dispose();
    this.pathShader.dispose();
    this.textShader.dispose();

    // Clean up buffers
    gl.deleteBuffer(this.quadBuffer);

    // Clean up text renderer
    this.textRenderer.dispose();
  }

  // Text properties and methods
  fillText(text: string, x: number, y: number, maxWidth?: number): void {
    // Use the text renderer to generate a texture with the text
    const textTexture = this.textRenderer.createTextTexture(
      text,
      this.currentState.font,
      this.currentState.fillStyle as string,
    );

    // Now draw the text texture as an image
    const width =
      maxWidth !== undefined
        ? Math.min(textTexture.width, maxWidth)
        : textTexture.width;
    const height = textTexture.height;

    // Set up the shader
    const gl = this.gl;
    this.textShader.use();

    // Set up vertex attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const posLocation = this.textShader.getAttributeLocation('aPosition');
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    // Set the transform uniform
    this.textShader.setMatrix4('uTransform', this.transformMatrix.getMatrix());

    // Set the canvas dimensions for proper coordinate conversion
    this.textShader.setVec2(
      'uCanvasSize',
      this.canvas.width,
      this.canvas.height,
    );

    // Set text color
    if (typeof this.currentState.fillStyle === 'string') {
      const color = this.parseColor(this.currentState.fillStyle as string);
      // Apply global alpha
      color[3] *= this.currentState.globalAlpha;
      this.textShader.setVec4('uColor', color[0], color[1], color[2], color[3]);
    } else {
      // Default to black if fillStyle isn't a string
      this.textShader.setVec4('uColor', 0, 0, 0, this.currentState.globalAlpha);
    }

    // Set destination rectangle
    this.textShader.setVec4('uDestRect', x, y, width, height);

    // Bind the texture
    textTexture.bind(0);
    this.textShader.setInt('uTexture', 0);

    // Draw the quad
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Clean up the temporary texture
    textTexture.dispose();
  }

  strokeText(text: string, x: number, y: number, maxWidth?: number): void {
    // For stroke text, we can generate a special texture or draw the text outline
    // This is a simplified implementation - a real one would be more complex

    // Generate text path and stroke it
    const path = this.textRenderer.createTextPath(
      text,
      x,
      y,
      this.currentState.font,
    );

    if (path) {
      // Save the current path
      const savedPath = this.currentPath;

      // Set the text path as current and stroke it
      this.currentPath = path;
      this.stroke();

      // Restore the original path
      this.currentPath = savedPath;
    }
  }

  measureText(text: string): TextMetrics {
    return this.textRenderer.measureText(text, this.currentState.font);
  }

  // Canvas property getters and setters
  get globalAlpha(): number {
    return this.currentState.globalAlpha;
  }

  set globalAlpha(value: number) {
    this.currentState.globalAlpha = Math.max(0, Math.min(1, value));
  }

  get globalCompositeOperation(): GlobalCompositeOperation {
    return this.currentState.globalCompositeOperation;
  }

  set globalCompositeOperation(value: GlobalCompositeOperation) {
    // In WebGL, this would map to different blend modes
    this.currentState.globalCompositeOperation = value;

    // Update WebGL blend mode based on the composite operation
    const gl = this.gl;

    switch (value) {
      case 'source-over':
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'source-in':
        gl.blendFunc(gl.DST_ALPHA, gl.ZERO);
        break;
      case 'source-out':
        gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ZERO);
        break;
      case 'source-atop':
        gl.blendFunc(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'destination-over':
        gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
        break;
      case 'destination-in':
        gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
        break;
      case 'destination-out':
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'destination-atop':
        gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.SRC_ALPHA);
        break;
      case 'lighter':
        gl.blendFunc(gl.ONE, gl.ONE);
        break;
      case 'copy':
        gl.blendFunc(gl.ONE, gl.ZERO);
        break;
      case 'xor':
        gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'multiply':
        // These blend modes require extensions or more complex shader logic
        console.warn('Blend mode not fully supported:', value);
        gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
        break;
      case 'screen':
      case 'overlay':
      case 'darken':
      case 'lighten':
      case 'color-dodge':
      case 'color-burn':
      case 'hard-light':
      case 'soft-light':
      case 'difference':
      case 'exclusion':
      case 'hue':
      case 'saturation':
      case 'color':
      case 'luminosity':
        console.warn('Blend mode not fully supported:', value);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // Default
        break;
      default:
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // Default
        break;
    }
  }

  // Other required properties with getters and setters

  get fillStyle(): string | CanvasGradient | CanvasPattern {
    return this.currentState.fillStyle;
  }

  set fillStyle(value: string | CanvasGradient | CanvasPattern) {
    this.currentState.fillStyle = value;
  }

  get strokeStyle(): string | CanvasGradient | CanvasPattern {
    return this.currentState.strokeStyle;
  }

  set strokeStyle(value: string | CanvasGradient | CanvasPattern) {
    this.currentState.strokeStyle = value;
  }

  get shadowBlur(): number {
    return this.currentState.shadowBlur;
  }

  set shadowBlur(value: number) {
    this.currentState.shadowBlur = value;
  }

  get shadowColor(): string {
    return this.currentState.shadowColor;
  }

  set shadowColor(value: string) {
    this.currentState.shadowColor = value;
  }

  get shadowOffsetX(): number {
    return this.currentState.shadowOffsetX;
  }

  set shadowOffsetX(value: number) {
    this.currentState.shadowOffsetX = value;
  }

  get shadowOffsetY(): number {
    return this.currentState.shadowOffsetY;
  }

  set shadowOffsetY(value: number) {
    this.currentState.shadowOffsetY = value;
  }

  get lineWidth(): number {
    return this.currentState.lineWidth;
  }

  set lineWidth(value: number) {
    this.currentState.lineWidth = value;
  }

  get lineCap(): CanvasLineCap {
    return this.currentState.lineCap;
  }

  set lineCap(value: CanvasLineCap) {
    this.currentState.lineCap = value;
  }

  get lineJoin(): CanvasLineJoin {
    return this.currentState.lineJoin;
  }

  set lineJoin(value: CanvasLineJoin) {
    this.currentState.lineJoin = value;
  }

  get miterLimit(): number {
    return this.currentState.miterLimit;
  }

  set miterLimit(value: number) {
    this.currentState.miterLimit = value;
  }

  get font(): string {
    return this.currentState.font;
  }

  set font(value: string) {
    this.currentState.font = value;
  }

  get textAlign(): CanvasTextAlign {
    return this.currentState.textAlign;
  }

  set textAlign(value: CanvasTextAlign) {
    this.currentState.textAlign = value;
  }

  get textBaseline(): CanvasTextBaseline {
    return this.currentState.textBaseline;
  }

  set textBaseline(value: CanvasTextBaseline) {
    this.currentState.textBaseline = value;
  }

  get imageSmoothingEnabled(): boolean {
    return this.currentState.imageSmoothingEnabled;
  }

  set imageSmoothingEnabled(value: boolean) {
    this.currentState.imageSmoothingEnabled = value;

    // Update WebGL texture filtering based on this setting
    const gl = this.gl;
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      value ? gl.LINEAR : gl.NEAREST,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MAG_FILTER,
      value ? gl.LINEAR : gl.NEAREST,
    );
  }

  get imageSmoothingQuality(): ImageSmoothingQuality {
    return this.currentState.imageSmoothingQuality;
  }

  set imageSmoothingQuality(value: ImageSmoothingQuality) {
    this.currentState.imageSmoothingQuality = value;
    // WebGL doesn't have direct support for quality levels of smoothing
  }

  // Implementation of path creation methods
  createLinearGradient(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): CanvasGradient {
    return new GLLinearGradient(this.gl, x0, y0, x1, y1);
  }

  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): CanvasGradient {
    return new GLRadialGradient(this.gl, x0, y0, r0, x1, y1, r1);
  }

  createPattern(
    image: CanvasImageSource,
    repetition: string | null,
  ): CanvasPattern | null {
    return new GLPattern(
      this.gl,
      image as TexImageSource,
      repetition || 'repeat',
    );
  }

  createConicGradient(
    startAngle: number,
    x: number,
    y: number,
  ): CanvasGradient {
    // This is a newer API that might not be fully implemented in all browsers
    // For now, we'll return a radial gradient as a fallback
    console.warn(
      'createConicGradient is not fully implemented, using radial gradient as fallback',
    );
    return new GLRadialGradient(this.gl, x, y, 0, x, y, 100);
  }

  // Path2D creation
  createPath2D(): Path2D {
    return new GLPath2D();
  }

  // Filter effects
  setFilter(filterValue: string): void {
    // Custom method for setting CSS filters in WebGL
    this.currentState.filter = filterValue;

    // This would require custom shader logic to implement properly
    console.warn('setFilter is not fully implemented in WebGL context');
  }

  getFilter(): string {
    return this.currentState.filter || 'none';
  }

  // State methods
  getTransform(): DOMMatrix {
    return new DOMMatrix(
      Array.from(this.currentState.currentTransform.toFloat64Array()),
    );
  }

  // Canvas interface stubs - these would need proper implementation in a real context
  roundRect(
    x: number,
    y: number,
    width: number,
    height: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[],
  ): void {
    this.currentPath.roundRect(x, y, width, height, radii || 0);
  }

  get filter(): string {
    return this.currentState.filter || 'none';
  }

  set filter(value: string) {
    this.currentState.filter = value;
    // This would require parsing the filter string and applying equivalent WebGL effects
  }

  get currentTransform(): DOMMatrix {
    return this.currentState.currentTransform;
  }

  set currentTransform(value: DOMMatrix) {
    this.currentState.currentTransform = value;
    this.transformMatrix.setFromDOMMatrix(value);
  }
}
