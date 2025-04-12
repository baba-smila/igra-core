/**
 * Text shader for rendering text
 */
export const textVertexShader = `
    attribute vec2 aPosition;
    uniform mat4 uTransform;
    uniform vec4 uDestRect;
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
        
        // Pass texture coordinates
        vTexCoord = aPosition;
    }
`;

export const textFragmentShader = `
    precision mediump float;
    uniform sampler2D uTexture;
    uniform vec4 uColor;
    varying vec2 vTexCoord;
    
    void main() {
        vec4 texColor = texture2D(uTexture, vTexCoord);
        
        // Use pre-multiplied alpha for consistent blending
        gl_FragColor = vec4(uColor.rgb * texColor.a * uColor.a, texColor.a * uColor.a);
    }
`;