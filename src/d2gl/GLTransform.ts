/**
 * Handles transformation matrices for the Canvas2D API implementation
 * Maps the Canvas2D transformation methods to WebGL matrices
 */
export class GLTransform {
    // Matrix in column-major order (WebGL standard)
    private matrix: Float32Array;
    
    constructor() {
        // Initialize with identity matrix
        this.matrix = new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]);
    }
    
    /**
     * Reset to identity matrix
     */
    reset(): void {
        this.matrix.set([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]);
    }
    
    /**
     * Get the current transformation matrix
     */
    getMatrix(): Float32Array {
        return this.matrix;
    }
    
    /**
     * Set the transformation matrix from a DOMMatrix
     */
    setFromDOMMatrix(domMatrix: DOMMatrix): void {
        // Convert DOMMatrix (row-major) to WebGL matrix (column-major)
        this.matrix.set([
            domMatrix.a, domMatrix.e, 0, 0,
            domMatrix.b, domMatrix.f, 0, 0,
            0, 0, 1, 0,
            domMatrix.c, domMatrix.d, 0, 1
        ]);
    }
    
    /**
     * Convert to a DOMMatrix
     */
    toDOMMatrix(): DOMMatrix {
        const m = this.matrix;
        return new DOMMatrix([
            m[0], m[4], m[8], m[12],
            m[1], m[5], m[9], m[13],
            m[2], m[6], m[10], m[14],
            m[3], m[7], m[11], m[15]
        ]);
    }
    
    /**
     * Apply a translation transformation
     */
    translate(x: number, y: number): void {
        const m = this.matrix;
        
        // Translation in 2D affects the last column of the matrix
        m[12] += m[0] * x + m[4] * y;
        m[13] += m[1] * x + m[5] * y;
        m[14] += m[2] * x + m[6] * y;
        m[15] += m[3] * x + m[7] * y;
    }
    
    /**
     * Apply a scaling transformation
     */
    scale(x: number, y: number): void {
        const m = this.matrix;
        
        // Scale the x axis (first column)
        m[0] *= x;
        m[1] *= x;
        m[2] *= x;
        m[3] *= x;
        
        // Scale the y axis (second column)
        m[4] *= y;
        m[5] *= y;
        m[6] *= y;
        m[7] *= y;
    }
    
    /**
     * Apply a rotation transformation
     * @param angle The rotation angle in radians
     */
    rotate(angle: number): void {
        const m = this.matrix;
        const s = Math.sin(angle);
        const c = Math.cos(angle);
        
        // Store original values before they're modified
        const m00 = m[0];
        const m01 = m[1];
        const m02 = m[2];
        const m03 = m[3];
        const m10 = m[4];
        const m11 = m[5];
        const m12 = m[6];
        const m13 = m[7];
        
        // Apply rotation to x and y axes
        m[0] = m00 * c + m10 * s;
        m[1] = m01 * c + m11 * s;
        m[2] = m02 * c + m12 * s;
        m[3] = m03 * c + m13 * s;
        
        m[4] = m10 * c - m00 * s;
        m[5] = m11 * c - m01 * s;
        m[6] = m12 * c - m02 * s;
        m[7] = m13 * c - m03 * s;
    }
    
    /**
     * Directly set the transformation matrix
     */
    setTransform(
        a: number, b: number, 
        c: number, d: number, 
        e: number, f: number
    ): void {
        // Set to the specified matrix (2D transform in column-major order)
        this.matrix.set([
            a, b, 0, 0,
            c, d, 0, 0,
            0, 0, 1, 0,
            e, f, 0, 1
        ]);
    }
    
    /**
     * Apply a transformation directly, similar to context.transform()
     */
    transform(
        a: number, b: number, 
        c: number, d: number, 
        e: number, f: number
    ): void {
        const m = this.matrix;
        
        // Create a transformation matrix
        const t00 = a;
        const t01 = b;
        const t10 = c;
        const t11 = d;
        const t20 = e;
        const t21 = f;
        
        // Multiply the current matrix by the new transform matrix
        const m00 = m[0];
        const m01 = m[1];
        const m10 = m[4];
        const m11 = m[5];
        const m20 = m[12];
        const m21 = m[13];
        
        m[0] = t00 * m00 + t10 * m01;
        m[1] = t01 * m00 + t11 * m01;
        m[4] = t00 * m10 + t10 * m11;
        m[5] = t01 * m10 + t11 * m11;
        m[12] = t00 * m20 + t10 * m21 + t20;
        m[13] = t01 * m20 + t11 * m21 + t21;
    }
    
    /**
     * Create a deep copy of this transform
     */
    clone(): GLTransform {
        const newTransform = new GLTransform();
        newTransform.matrix.set(this.matrix);
        return newTransform;
    }
}