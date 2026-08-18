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
