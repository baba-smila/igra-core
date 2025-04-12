/**
 * Image shader for drawImage operations
 */
export const imageVertexShader = `
    attribute vec2 aPosition;
    uniform mat4 uTransform;
    uniform vec4 uSourceRect; // Source rectangle in texture space (x, y, width, height)
    uniform vec4 uDestRect;   // Destination rectangle in canvas space
    uniform vec2 uCanvasSize; // Canvas dimensions for coordinate conversion
    varying vec2 vTexCoord;
    
    void main() {
        // Apply the destination rectangle dimensions
        vec2 position = aPosition * vec2(uDestRect.z, uDestRect.w) + vec2(uDestRect.x, uDestRect.y);
        
        // Apply transformation matrix first
        vec4 transformedPos = uTransform * vec4(position, 0.0, 1.0);
        
        // Convert to clip space
        vec2 clipSpace = (transformedPos.xy / uCanvasSize) * 2.0 - 1.0;
        clipSpace.y = -clipSpace.y; // Flip Y
        
        gl_Position = vec4(clipSpace, 0.0, 1.0);
        
        // Calculate texture coordinates from source rectangle
        vTexCoord = aPosition * vec2(uSourceRect.z, uSourceRect.w) + vec2(uSourceRect.x, uSourceRect.y);
    }
`;

export const imageFragmentShader = `
    precision mediump float;
    uniform sampler2D uTexture;
    uniform float uAlpha;
    varying vec2 vTexCoord;
    
    void main() {
        vec4 color = texture2D(uTexture, vTexCoord);
        
        // Pre-multiply alpha to ensure proper blending
        color.rgb *= color.a;
        
        // Apply global alpha
        gl_FragColor = vec4(color.rgb, color.a * uAlpha);
    }
`;