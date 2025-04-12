import { Texture } from './Texture.js';

/**
 * WebGL implementation of CanvasPattern
 */
export class GLPattern implements CanvasPattern {
    private gl: WebGLRenderingContext;
    private texture: Texture;
    private repetition: string;

    /**
     * Create a new pattern from an image, canvas, or video element
     * @param gl The WebGL rendering context
     * @param image The source image, canvas, or video element
     * @param repetition The repetition pattern: 'repeat', 'repeat-x', 'repeat-y', or 'no-repeat'
     */
    constructor(gl: WebGLRenderingContext, image: TexImageSource, repetition: string = 'repeat') {
        this.gl = gl;
        this.repetition = repetition;
        
        // Create a texture from the image
        this.texture = new Texture(gl, image);
        
        // Set the correct texture wrapping based on repetition
        this.setTextureWrapping();
    }
    
    /**
     * Set texture wrapping parameters based on the repetition pattern
     */
    private setTextureWrapping(): void {
        const gl = this.gl;
        
        // Bind the texture
        gl.bindTexture(gl.TEXTURE_2D, this.texture.getNativeTexture());
        
        // Set wrapping parameters based on repetition
        switch (this.repetition) {
            case 'repeat':
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
                break;
                
            case 'repeat-x':
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                break;
                
            case 'repeat-y':
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
                break;
                
            case 'no-repeat':
            default:
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                break;
        }
    }
    
    /**
     * Set the transformation matrix to be applied to the pattern
     * (Required by the CanvasPattern interface, but not directly supported in WebGL)
     */
    setTransform(transform: DOMMatrix2DInit): void {
        // In a full implementation, we'd store this transform and apply it in the shader
        console.warn('Pattern setTransform not fully implemented');
    }
    
    /**
     * Get the texture for this pattern
     */
    getTexture(): Texture {
        return this.texture;
    }
    
    /**
     * Get the repetition mode
     */
    getRepetition(): string {
        return this.repetition;
    }
    
    /**
     * Clean up resources
     */
    dispose(): void {
        this.texture.dispose();
    }
}