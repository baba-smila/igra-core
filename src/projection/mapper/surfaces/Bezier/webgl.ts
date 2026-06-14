// export const frag = `// https://github.com/aferriss/p5jsShaderExamples
// #ifdef GL_ES
// precision mediump float;
// #endif

// // grab texcoords from vert shader
// varying vec2 vTexCoord;

// // our texture coming from p5
// uniform sampler2D texMask;
// uniform sampler2D texImg;

// void main() {
//   vec2 uv = vTexCoord;

//   // the texture is loaded upside down and backwards by default so lets flip it
//   uv.y = 1.0 - uv.y;

//   vec4 maskT = texture2D(texMask, uv);
//   vec4 imgT = texture2D(texImg, uv);

//   float gray = (maskT.r + maskT.g + maskT.b) / 3.0;

//   // mask
//   float threshR = imgT.r* gray ;
//   float threshG = imgT.g* gray ;
//   float threshB = imgT.b* gray ;
//   vec3 thresh = vec3(threshR, threshG, threshB);

//   // render the output
//   gl_FragColor = vec4(thresh, gray);
// }`;
// export const vert = `// vert file and comments from adam ferriss
// // https://github.com/aferriss/p5jsShaderExamples

// #ifdef GL_ES
// precision mediump float;
// #endif

// // our vertex data
// attribute vec3 aPosition;
// attribute vec2 aTexCoord;

// // lets get texcoords just for fun!
// varying vec2 vTexCoord;

// void main() {
//   // copy the texcoords
//   vTexCoord = aTexCoord;

//   // copy the position data into a vec4, using 1.0 as the w component
//   vec4 positionVec4 = vec4(aPosition, 1.0);
//   positionVec4.xy = positionVec4.xy * 2.0 - 1.0;

//   // send the vertex information on to the fragment shader
//   gl_Position = positionVec4;
// }`;
