import { Texture } from './Texture.js';
import { GLPath2D } from './GLPath2D.js';

/**
 * Handle text rendering in WebGL
 */
export class GLText {
    private gl: WebGLRenderingContext;
    private textCache: Map<string, Texture> = new Map();
    
    constructor(gl: WebGLRenderingContext) {
        this.gl = gl;
    }
    
    /**
     * Measure text dimensions
     * @param text The text to measure
     * @param font The font to use
     * @returns The text metrics
     */
    measureText(text: string, font: string): TextMetrics {
        // Create a temporary canvas to measure the text
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            return {
                width: 0,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: 0,
                actualBoundingBoxAscent: 0,
                actualBoundingBoxDescent: 0,
                fontBoundingBoxAscent: 0,
                fontBoundingBoxDescent: 0,
                emHeightAscent: 0,
                emHeightDescent: 0,
                hangingBaseline: 0,
                alphabeticBaseline: 0,
                ideographicBaseline: 0
            };
        }
        
        // Set the font and measure
        ctx.font = font;
        return ctx.measureText(text);
    }
    
    /**
     * Create a texture containing the rendered text
     * @param text The text to render
     * @param font The font to use
     * @param fillStyle The fill style
     * @param maxWidth Optional maximum width
     * @returns A texture containing the rendered text
     */
    createTextTexture(
        text: string, 
        font: string, 
        fillStyle: string | CanvasGradient | CanvasPattern, 
        maxWidth?: number
    ): Texture {
        return this.renderTextToTexture(text, font, fillStyle, maxWidth);
    }
    
    /**
     * Create a path representing text outlines
     * @param text The text to create a path for
     * @param x The x position
     * @param y The y position
     * @param font The font to use
     * @returns A path representing the text
     */
    createTextPath(text: string, x: number, y: number, font: string): GLPath2D {
        // Create a temporary canvas to get the text path
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            return new GLPath2D();
        }
        
        // Create a path for the text
        const path = new GLPath2D();
        
        // Set the font
        ctx.font = font;
        
        // Get text metrics to position correctly
        const metrics = ctx.measureText(text);
        const height = (metrics.actualBoundingBoxAscent || 0) + 
                       (metrics.actualBoundingBoxDescent || 0);
        
        // Create temporary path for the text
        try {
            // Use canvas to create a path for the text if supported
            if (typeof ctx.stroke === 'function') {
                canvas.width = Math.ceil(metrics.width) + 10;
                canvas.height = Math.ceil(height) + 10;
                
                ctx.font = font;
                ctx.beginPath();
                ctx.fillText(text, 0, metrics.actualBoundingBoxAscent || 10);
                
                // If the browser supports getting the path data, use it
                if (typeof (path as any).addPath === 'function' && 
                    typeof ctx.isPointInPath === 'function') {
                    
                    // Sample points around the text to approximate the path
                    for (let pX = 0; pX < canvas.width; pX++) {
                        for (let pY = 0; pY < canvas.height; pY++) {
                            if (ctx.isPointInPath(pX, pY)) {
                                path.rect(x + pX, y + pY, 1, 1);
                            }
                        }
                    }
                } else {
                    // Fallback: just make a rectangle for each character
                    const charWidth = metrics.width / text.length;
                    for (let i = 0; i < text.length; i++) {
                        path.rect(x + i * charWidth, y, charWidth, height);
                    }
                }
            }
        } catch (e) {
            console.error('Error creating text path:', e);
            // Fallback: Create a simple rectangle
            path.rect(x, y, metrics.width, height);
        }
        
        return path;
    }
    
    /**
     * Render text to a texture
     * @param text The text to render
     * @param font The font to use
     * @param fillStyle The fill style
     * @param maxWidth Optional maximum width
     * @returns A texture containing the rendered text
     */
    renderTextToTexture(
        text: string, 
        font: string, 
        fillStyle: string | CanvasGradient | CanvasPattern, 
        maxWidth?: number
    ): Texture {
        // Create a cache key
        const cacheKey = `${text}:${font}:${fillStyle}:${maxWidth || ''}`;
        
        // Check cache
        if (this.textCache.has(cacheKey)) {
            return this.textCache.get(cacheKey)!;
        }
        
        // Create a temporary canvas to render the text
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            throw new Error('Could not create canvas context for text rendering');
        }
        
        // Set the font and measure text dimensions
        ctx.font = font;
        const metrics = ctx.measureText(text);
        
        // Calculate canvas size based on text metrics
        const width = maxWidth || Math.ceil(metrics.width);
        const height = Math.ceil(
            (metrics.actualBoundingBoxAscent || 0) + 
            (metrics.actualBoundingBoxDescent || 0) +
            10 // Add some padding
        );
        
        // Set canvas size with a power-of-two dimension for better WebGL performance
        canvas.width = nextPowerOfTwo(width);
        canvas.height = nextPowerOfTwo(height);
        
        // Clear the canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Set the rendering properties
        ctx.font = font;
        ctx.fillStyle = fillStyle as string; // TypeScript limitation
        ctx.textBaseline = 'top';
        
        // Render the text
        if (maxWidth) {
            ctx.fillText(text, 0, 5, maxWidth);
        } else {
            ctx.fillText(text, 0, 5);
        }
        
        // Create a texture from the canvas
        const texture = new Texture(this.gl, canvas);
        
        // Store in cache
        this.textCache.set(cacheKey, texture);
        
        return texture;
    }
    
    /**
     * Clean up resources
     */
    dispose(): void {
        // Dispose all cached textures
        for (const texture of this.textCache.values()) {
            texture.dispose();
        }
        
        this.textCache.clear();
    }
}

/**
 * Calculate the next power of two greater than or equal to the input
 */
function nextPowerOfTwo(n: number): number {
    if (n <= 0) return 1;
    n--;
    n |= n >> 1;
    n |= n >> 2;
    n |= n >> 4;
    n |= n >> 8;
    n |= n >> 16;
    return n + 1;
}