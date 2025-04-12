import { Texture } from './Texture.js';

/**
 * Base class for gradient implementations in WebGL
 */
export abstract class GLGradient implements CanvasGradient {
    protected stops: Array<{ offset: number; color: string }> = [];
    protected texture: Texture | null = null;
    protected gl: WebGLRenderingContext;
    
    constructor(gl: WebGLRenderingContext) {
        this.gl = gl;
    }
    
    /**
     * Add a color stop to the gradient
     * @param offset The position of the stop (0-1)
     * @param color The color at this stop
     */
    addColorStop(offset: number, color: string): void {
        // Ensure offset is between 0 and 1
        offset = Math.max(0, Math.min(1, offset));
        
        // Add the stop to our collection
        this.stops.push({ offset, color });
        
        // Sort stops by offset
        this.stops.sort((a, b) => a.offset - b.offset);
        
        // Invalidate the texture so it will be regenerated
        this.invalidateTexture();
    }
    
    /**
     * Generate a texture representing the gradient
     * Each implementation will override this
     */
    protected abstract generateTexture(): Texture;
    
    /**
     * Mark the texture as needing regeneration
     */
    protected invalidateTexture(): void {
        if (this.texture) {
            this.texture.dispose();
            this.texture = null;
        }
    }
    
    /**
     * Get the texture representation of this gradient
     */
    getTexture(): Texture {
        if (!this.texture) {
            this.texture = this.generateTexture();
        }
        return this.texture;
    }
    
    /**
     * Parse a CSS color string to RGBA values
     * @param color The CSS color string
     * @returns An array of [r, g, b, a] values in the range 0-1
     */
    protected parseColor(color: string): [number, number, number, number] {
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
        return [
            data[0] / 255,
            data[1] / 255,
            data[2] / 255,
            data[3] / 255
        ];
    }
    
    /**
     * Clean up resources
     */
    dispose(): void {
        if (this.texture) {
            this.texture.dispose();
            this.texture = null;
        }
    }
}

/**
 * Linear gradient implementation for WebGL
 */
export class GLLinearGradient extends GLGradient {
    private x0: number;
    private y0: number;
    private x1: number;
    private y1: number;
    
    constructor(
        gl: WebGLRenderingContext, 
        x0: number, y0: number, 
        x1: number, y1: number
    ) {
        super(gl);
        this.x0 = x0;
        this.y0 = y0;
        this.x1 = x1;
        this.y1 = y1;
    }
    
    /**
     * Generate a texture for the linear gradient
     */
    protected generateTexture(): Texture {
        // Create a 256x1 texture to represent the gradient
        const width = 256;
        const height = 1;
        const data = new Uint8Array(width * height * 4);
        
        // If there are no stops, use a transparent texture
        if (this.stops.length === 0) {
            return new Texture(this.gl);
        }
        
        // Make sure we have at least two stops
        if (this.stops.length === 1) {
            const color = this.parseColor(this.stops[0].color);
            
            // Fill the entire texture with the single color
            for (let i = 0; i < width; i++) {
                const idx = i * 4;
                data[idx] = color[0] * 255;
                data[idx + 1] = color[1] * 255;
                data[idx + 2] = color[2] * 255;
                data[idx + 3] = color[3] * 255;
            }
        } else {
            // Interpolate between stops
            for (let i = 0; i < width; i++) {
                const position = i / (width - 1);
                
                // Find the two stops to interpolate between
                let startIndex = 0;
                while (startIndex < this.stops.length - 1 && this.stops[startIndex + 1].offset <= position) {
                    startIndex++;
                }
                
                let endIndex = Math.min(startIndex + 1, this.stops.length - 1);
                
                const startStop = this.stops[startIndex];
                const endStop = this.stops[endIndex];
                
                let t = 0;
                if (endStop.offset > startStop.offset) {
                    t = (position - startStop.offset) / (endStop.offset - startStop.offset);
                }
                
                // Parse colors
                const startColor = this.parseColor(startStop.color);
                const endColor = this.parseColor(endStop.color);
                
                // Interpolate
                const r = startColor[0] * (1 - t) + endColor[0] * t;
                const g = startColor[1] * (1 - t) + endColor[1] * t;
                const b = startColor[2] * (1 - t) + endColor[2] * t;
                const a = startColor[3] * (1 - t) + endColor[3] * t;
                
                // Set the pixel
                const idx = i * 4;
                data[idx] = r * 255;
                data[idx + 1] = g * 255;
                data[idx + 2] = b * 255;
                data[idx + 3] = a * 255;
            }
        }
        
        // Create and initialize the texture
        const texture = new Texture(this.gl);
        texture.createEmpty(width, height, data);
        return texture;
    }
    
    /**
     * Get the start point of the gradient
     */
    getStartPoint(): [number, number] {
        return [this.x0, this.y0];
    }
    
    /**
     * Get the end point of the gradient
     */
    getEndPoint(): [number, number] {
        return [this.x1, this.y1];
    }
}

/**
 * Radial gradient implementation for WebGL
 */
export class GLRadialGradient extends GLGradient {
    private x0: number;
    private y0: number;
    private r0: number;
    private x1: number;
    private y1: number;
    private r1: number;
    
    constructor(
        gl: WebGLRenderingContext, 
        x0: number, y0: number, r0: number, 
        x1: number, y1: number, r1: number
    ) {
        super(gl);
        this.x0 = x0;
        this.y0 = y0;
        this.r0 = r0;
        this.x1 = x1;
        this.y1 = y1;
        this.r1 = r1;
    }
    
    /**
     * Generate a texture for the radial gradient
     */
    protected generateTexture(): Texture {
        // For radial gradients, we need a 2D texture
        const size = 256;
        const data = new Uint8Array(size * size * 4);
        
        // If there are no stops, use a transparent texture
        if (this.stops.length === 0) {
            const texture = new Texture(this.gl);
            texture.createEmpty(size, size);
            return texture;
        }
        
        // For a simple implementation, we'll create a 1D texture like the linear gradient
        // and use shader calculations for the actual radial interpolation
        const gradientData = new Uint8Array(size * 4);
        
        // Make sure we have at least two stops
        if (this.stops.length === 1) {
            const color = this.parseColor(this.stops[0].color);
            
            // Fill the entire texture with the single color
            for (let i = 0; i < size; i++) {
                const idx = i * 4;
                gradientData[idx] = color[0] * 255;
                gradientData[idx + 1] = color[1] * 255;
                gradientData[idx + 2] = color[2] * 255;
                gradientData[idx + 3] = color[3] * 255;
            }
        } else {
            // Interpolate between stops
            for (let i = 0; i < size; i++) {
                const position = i / (size - 1);
                
                // Find the two stops to interpolate between
                let startIndex = 0;
                while (startIndex < this.stops.length - 1 && this.stops[startIndex + 1].offset <= position) {
                    startIndex++;
                }
                
                let endIndex = Math.min(startIndex + 1, this.stops.length - 1);
                
                const startStop = this.stops[startIndex];
                const endStop = this.stops[endIndex];
                
                let t = 0;
                if (endStop.offset > startStop.offset) {
                    t = (position - startStop.offset) / (endStop.offset - startStop.offset);
                }
                
                // Parse colors
                const startColor = this.parseColor(startStop.color);
                const endColor = this.parseColor(endStop.color);
                
                // Interpolate
                const r = startColor[0] * (1 - t) + endColor[0] * t;
                const g = startColor[1] * (1 - t) + endColor[1] * t;
                const b = startColor[2] * (1 - t) + endColor[2] * t;
                const a = startColor[3] * (1 - t) + endColor[3] * t;
                
                // Set the pixel
                const idx = i * 4;
                gradientData[idx] = r * 255;
                gradientData[idx + 1] = g * 255;
                gradientData[idx + 2] = b * 255;
                gradientData[idx + 3] = a * 255;
            }
        }
        
        // Create the texture
        const texture = new Texture(this.gl);
        texture.createEmpty(size, 1, gradientData);
        return texture;
    }
    
    /**
     * Get the inner circle of the gradient
     */
    getInnerCircle(): [number, number, number] {
        return [this.x0, this.y0, this.r0];
    }
    
    /**
     * Get the outer circle of the gradient
     */
    getOuterCircle(): [number, number, number] {
        return [this.x1, this.y1, this.r1];
    }
}