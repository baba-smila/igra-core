//#region Double buffering and async support
// let sketchRender: SketchRender<
//   TSettings,
//   TPlugins,
//   TP5,
//   TWebGLRenderer
// >;
// let dbDContext: DrawingContext;
// if (sketchLife.doubleBuffer) {
//   const offscreen = createCanvas(width, height, true);
//   dbDContext = {
//     ...context,
//     d2: offscreen.context,
//     // How do we implement p5?
//   };

//   function renderOffscreenToMain() {
//     context.d2.clearRect(0, 0, width, height);
//     context.d2.drawImage(offscreen.canvas, 0, 0, width, height);
//   }

//   function prepareDBProps(
//     props: Props<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>,
//   ) {
//     return {
//       ...props,
//       context: offscreen.context,
//       context: dbDContext,
//     };
//   }

//   // Check if the render function is async
//   const isAsync =
//     sketchLife.render({
//       ...context.props,
//       context: offscreen.context,
//       context: dbDContext,
//     }) instanceof Promise;

//   if (isAsync) {
//     const asyncRender = sketchLife.render as SketchRender<
//       TSettings,
//       TPlugins,
//       TP5,
//       TWebGLRenderer,
//       true
//     >;

//     sketchRender = (props) => {
//       runtime.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       asyncRender(prepareDBProps(props)).then(() => {
//         renderOffscreenToMain();

//         runtime.pane?.fpsEnd();
//       });
//     };
//   } else {
//     sketchRender = (props) => {
//       runtime.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       sketchLife.render(prepareDBProps(props));

//       // Don't wait, it's synchronous
//       renderOffscreenToMain();

//       runtime.pane?.fpsEnd();
//     };
//   }
// } else
//   sketchRender = (props) => {
//     runtime.pane?.fpsBegin();

//     sketchLife.render(props);

//     runtime.pane?.fpsEnd();
//   };
//#endregion
