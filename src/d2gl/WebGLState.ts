/**
 * Represents the state of a 2D context to be managed by the WebGL implementation
 * This includes transformations, styles, shadows, text settings, etc.
 */
export class WebGLState {
    // Drawing state
    fillStyle: string | CanvasGradient | CanvasPattern = '#000000';
    strokeStyle: string | CanvasGradient | CanvasPattern = '#000000';
    lineWidth = 1.0;
    lineCap: CanvasLineCap = 'butt';
    lineJoin: CanvasLineJoin = 'miter';
    miterLimit = 10.0;
    lineDashOffset = 0.0;
    lineDash: number[] = [];

    // Text state
    font = '10px sans-serif';
    textAlign: CanvasTextAlign = 'start';
    textBaseline: CanvasTextBaseline = 'alphabetic';
    direction: CanvasDirection = 'inherit';

    // Shadow state
    shadowBlur = 0;
    shadowColor = 'rgba(0, 0, 0, 0)';
    shadowOffsetX = 0;
    shadowOffsetY = 0;

    // Compositing state
    globalAlpha = 1.0;
    globalCompositeOperation: GlobalCompositeOperation = 'source-over';
    filter = 'none'; // CSS filter property

    // Image smoothing
    imageSmoothingEnabled = true;
    imageSmoothingQuality: ImageSmoothingQuality = 'low';

    // Current transformation matrix
    currentTransform = new DOMMatrix();

    // Clipping path
    clipPath: Path2D | null = null;

    constructor() {
        // Initialize with default values
    }

    /**
     * Creates a deep copy of the current state
     * Used for save() and restore()
     */
    clone(): WebGLState {
        const newState = new WebGLState();
        
        // Copy primitive properties
        newState.fillStyle = this.fillStyle;
        newState.strokeStyle = this.strokeStyle;
        newState.lineWidth = this.lineWidth;
        newState.lineCap = this.lineCap;
        newState.lineJoin = this.lineJoin;
        newState.miterLimit = this.miterLimit;
        newState.lineDashOffset = this.lineDashOffset;
        newState.lineDash = [...this.lineDash];
        
        newState.font = this.font;
        newState.textAlign = this.textAlign;
        newState.textBaseline = this.textBaseline;
        newState.direction = this.direction;
        
        newState.shadowBlur = this.shadowBlur;
        newState.shadowColor = this.shadowColor;
        newState.shadowOffsetX = this.shadowOffsetX;
        newState.shadowOffsetY = this.shadowOffsetY;
        
        newState.globalAlpha = this.globalAlpha;
        newState.globalCompositeOperation = this.globalCompositeOperation;
        newState.filter = this.filter;
        
        newState.imageSmoothingEnabled = this.imageSmoothingEnabled;
        newState.imageSmoothingQuality = this.imageSmoothingQuality;
        
        // Deep copy the transform matrix
        newState.currentTransform = this.currentTransform.multiply(new DOMMatrix());
        
        // Clone the clip path if it exists
        if (this.clipPath) {
            // Create a new Path2D object from the existing one
            newState.clipPath = new Path2D(this.clipPath);
        }
        
        return newState;
    }
}