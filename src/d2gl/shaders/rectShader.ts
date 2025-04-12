/**
 * Rectangle shader for fillRect, clearRect, etc.
 */
export const rectVertexShader = `
    attribute vec2 aPosition;
    uniform mat4 uTransform;
    uniform vec4 uRect;
    uniform vec2 uCanvasSize;
    varying vec2 vTexCoord;
    
    void main() {
        // Apply the rectangle dimensions
        vec2 position = aPosition * vec2(uRect.z, uRect.w) + vec2(uRect.x, uRect.y);
        
        // Apply transform first to the position
        vec4 transformedPos = uTransform * vec4(position, 0.0, 1.0);
        
        // Convert to clip space
        vec2 clipSpace = (transformedPos.xy / uCanvasSize) * 2.0 - 1.0;
        clipSpace.y = -clipSpace.y; // Flip Y - WebGL uses bottom-left origin
        
        gl_Position = vec4(clipSpace, 0.0, 1.0);
        
        // Pass texture coordinates
        vTexCoord = aPosition;
    }
`;

export const rectFragmentShader = `
    precision mediump float;
    uniform vec4 uColor;
    uniform int uFillType; // 0: solid color, 1: gradient, 2: pattern
    uniform sampler2D uTexture;
    varying vec2 vTexCoord;
    
    void main() {
        if (uFillType == 0) {
            // Solid color - with pre-multiplied alpha
            gl_FragColor = vec4(uColor.rgb * uColor.a, uColor.a);
        } else if (uFillType == 1) {
            // Linear gradient - sample from 1D texture based on X coordinate
            vec4 color = texture2D(uTexture, vec2(vTexCoord.x, 0.5));
            gl_FragColor = vec4(color.rgb * color.a, color.a);
        } else if (uFillType == 2) {
            // Pattern - sample from 2D texture
            vec4 color = texture2D(uTexture, vTexCoord);
            gl_FragColor = vec4(color.rgb * color.a, color.a);
        } else {
            gl_FragColor = vec4(uColor.rgb * uColor.a, uColor.a);
        }
    }
`;
