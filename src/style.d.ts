// A fix for scss imports

declare module '*.scss' {
  const classes: { [key: string]: string };
  export default classes;
}

// A fix for css imports
declare module '*.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent;
  export default component;
}
