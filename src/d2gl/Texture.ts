/**
 * A utility class for handling textures in WebGL
 */
export class Texture {
    private gl: WebGLRenderingContext;
    private texture: WebGLTexture;
    public width: number = 0;
    public height: number = 0;

    /**
     * Create a new texture
     * @param gl The WebGL rendering context
     * @param image The source image, canvas, or video element
     */
    constructor(gl: WebGLRenderingContext, image?: TexImageSource) {
        this.gl = gl;
        
        // Create a texture
        const texture = gl.createTexture();
        if (!texture) {
            throw new Error('Failed to create texture');
        }
        this.texture = texture;
        
        // If an image is provided, initialize with it
        if (image) {
            this.update(image);
        }
    }
    
    /**
     * Bind this texture to the specified texture unit
     * @param unit The texture unit to use (0-31)
     */
    bind(unit: number = 0): void {
        this.gl.activeTexture(this.gl.TEXTURE0 + unit);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
    }
    
    /**
     * Update the texture with a new image source
     * @param image The source image, canvas, or video element
     */
    update(image: TexImageSource): void {
        const gl = this.gl;
        
        // Store dimensions
        if ('videoWidth' in image) {
            // Handle video elements
            this.width = image.videoWidth;
            this.height = image.videoHeight;
        } else if ('naturalWidth' in image) {
            // Handle image elements
            this.width = image.naturalWidth;
            this.height = image.naturalHeight;
        } else if ('width' in image) {
            // Handle canvas, ImageBitmap, and ImageData
            this.width = image.width;
            this.height = image.height;
        }
        
        // Bind texture and upload image
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        
        // Set texture parameters
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    
    /**
     * Creates an empty texture of the specified size
     * @param width The width of the texture
     * @param height The height of the texture
     * @param data Optional pixel data to initialize the texture with
     */
    createEmpty(width: number, height: number, data?: Uint8Array): void {
        const gl = this.gl;
        this.width = width;
        this.height = height;
        
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(
            gl.TEXTURE_2D, 
            0, 
            gl.RGBA, 
            width, 
            height, 
            0, 
            gl.RGBA, 
            gl.UNSIGNED_BYTE, 
            data || null
        );
        
        // Set texture parameters
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    
    /**
     * Get the native WebGL texture object
     */
    getNativeTexture(): WebGLTexture {
        return this.texture;
    }
    
    /**
     * Clean up texture resources
     */
    dispose(): void {
        this.gl.deleteTexture(this.texture);
    }
}