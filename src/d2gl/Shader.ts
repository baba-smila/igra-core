/**
 * A utility class for compiling and managing WebGL shaders
 */
export class Shader {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private uniformLocations: Map<string, WebGLUniformLocation> = new Map();
  private attributeLocations: Map<string, number> = new Map();
  private isValid: boolean = false;

  /**
   * Create a new shader program
   * @param gl The WebGL rendering context
   * @param vertexSource The vertex shader source code
   * @param fragmentSource The fragment shader source code
   */
  constructor(
    gl: WebGLRenderingContext,
    vertexSource: string,
    fragmentSource: string,
  ) {
    this.gl = gl;

    // Check for context validity
    if (gl.isContextLost()) {
      console.error('Cannot create shader: WebGL context is lost');
      throw new Error('WebGL context is lost');
    }

    // Create the shader program
    const vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = this.compileShader(
      gl.FRAGMENT_SHADER,
      fragmentSource,
    );

    if (vertexShader === null || fragmentShader === null) {
      console.error('Shader compilation failed. See above errors for details.');
      throw new Error('Failed to compile shaders');
    }

    // Create and link the program
    const program = gl.createProgram();
    if (!program) {
      throw new Error('Failed to create shader program');
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    // Check if linking succeeded
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      console.error(`Shader linking failed: ${info}`);
      throw new Error(`Failed to link shader program: ${info}`);
    }

    this.program = program;
    this.isValid = true;

    // Cleanup shaders - they're linked to the program now and no longer needed separately
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
  }

  /**
   * Compile a shader from source
   * @param type The type of shader (vertex or fragment)
   * @param source The shader source code
   * @returns The compiled shader object
   */
  private compileShader(type: number, source: string): WebGLShader | null {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) {
      console.error('Failed to create shader');
      return null;
    }

    // Add line numbers to shader source for easier debugging
    const sourceWithLineNumbers = source
      .split('\n')
      .map((line, index) => `${index + 1}: ${line}`)
      .join('\n');

    console.debug(
      `Compiling ${type === gl.VERTEX_SHADER ? 'vertex' : 'fragment'} shader:\n${sourceWithLineNumbers}`,
    );

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    // Check if compilation succeeded
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      console.error(
        `Failed to compile ${type === gl.VERTEX_SHADER ? 'vertex' : 'fragment'} shader: ${info}`,
      );
      return null;
    }

    return shader;
  }

  /**
   * Use this shader program for rendering
   * @returns this shader for chaining
   */
  use(): Shader {
    if (!this.isValid) {
      console.warn('Attempting to use invalid shader program');
      return this;
    }

    if (this.gl.isContextLost()) {
      console.error('Cannot use shader: WebGL context is lost');
      this.isValid = false;
      return this;
    }

    this.gl.useProgram(this.program);
    return this;
  }

  /**
   * Checks if the shader is valid and ready to use
   */
  getIsValid(): boolean {
    return this.isValid && !this.gl.isContextLost();
  }

  setVec2(name: string, x: number, y: number): Shader {
    if (!this.isValid) return this;

    const location = this.getUniformLocation(name);
    if (location) {
      this.gl.uniform2f(location, x, y);
    } else {
      console.warn(`Uniform '${name}' not found in shader program`);
    }
    return this;
  }

  /**
   * Get the location of a uniform variable in the shader
   * @param name The name of the uniform
   * @returns The location of the uniform
   */
  getUniformLocation(name: string): WebGLUniformLocation | null {
    if (this.uniformLocations.has(name)) {
      return this.uniformLocations.get(name);
    }

    const location = this.gl.getUniformLocation(this.program, name);
    if (location) {
      this.uniformLocations.set(name, location);
    }

    return location;
  }

  /**
   * Get the location of an attribute variable in the shader
   * @param name The name of the attribute
   * @returns The location of the attribute
   */
  getAttributeLocation(name: string): number {
    if (this.attributeLocations.has(name)) {
      return this.attributeLocations.get(name);
    }

    const location = this.gl.getAttribLocation(this.program, name);
    if (location !== -1) {
      this.attributeLocations.set(name, location);
    }

    return location;
  }

  /**
   * Set a 4x4 matrix uniform
   * @param name The name of the uniform
   * @param matrix The matrix to set
   * @returns this shader for chaining
   */
  setMatrix4(name: string, matrix: Float32Array): Shader {
    if (!this.isValid) return this;

    const location = this.getUniformLocation(name);
    if (location) {
      this.gl.uniformMatrix4fv(location, false, matrix);
    } else {
      console.warn(`Uniform '${name}' not found in shader program`);
    }
    return this;
  }

  /**
   * Set a vec4 uniform
   * @param name The name of the uniform
   * @param x The x component
   * @param y The y component
   * @param z The z component
   * @param w The w component
   * @returns this shader for chaining
   */
  setVec4(name: string, x: number, y: number, z: number, w: number): Shader {
    if (!this.isValid) return this;

    const location = this.getUniformLocation(name);
    if (location) {
      this.gl.uniform4f(location, x, y, z, w);
    } else {
      console.warn(`Uniform '${name}' not found in shader program`);
    }
    return this;
  }

  /**
   * Set a float uniform
   * @param name The name of the uniform
   * @param value The value to set
   * @returns this shader for chaining
   */
  setFloat(name: string, value: number): Shader {
    if (!this.isValid) return this;

    const location = this.getUniformLocation(name);
    if (location) {
      this.gl.uniform1f(location, value);
    } else {
      console.warn(`Uniform '${name}' not found in shader program`);
    }
    return this;
  }

  /**
   * Set an integer uniform
   * @param name The name of the uniform
   * @param value The value to set
   * @returns this shader for chaining
   */
  setInt(name: string, value: number): Shader {
    if (!this.isValid) return this;

    const location = this.getUniformLocation(name);
    if (location) {
      this.gl.uniform1i(location, value);
    } else {
      console.warn(`Uniform '${name}' not found in shader program`);
    }
    return this;
  }

  /**
   * Clean up shader resources
   */
  dispose(): void {
    this.gl.deleteProgram(this.program);
  }
}
