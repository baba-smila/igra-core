/**
 * Path shader for fill/stroke operations
 */
export const pathVertexShader = `
    attribute vec2 aPosition;
    uniform mat4 uTransform;
    uniform vec2 uCanvasSize; // Canvas dimensions for coordinate conversion
    varying vec2 vTexCoord;
    
    void main() {
        // Apply transform first to the position
        vec4 transformedPos = uTransform * vec4(aPosition, 0.0, 1.0);
        
        // Convert to clip space
        vec2 clipSpace = (transformedPos.xy / uCanvasSize) * 2.0 - 1.0;
        clipSpace.y = -clipSpace.y; // Flip Y
        
        gl_Position = vec4(clipSpace, 0.0, 1.0);
        
        // Pass texture coordinates (not used in this simple version)
        vTexCoord = aPosition;
    }
`;

export const pathFragmentShader = `
    precision mediump float;
    uniform vec4 uColor;
    
    void main() {
        // Use pre-multiplied alpha for consistent blending
        gl_FragColor = vec4(uColor.rgb * uColor.a, uColor.a);
    }
`;