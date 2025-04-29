import { Dimensions } from '../types/Dimensions.js';

export type Scale =
  | 'fit'
  | 'cover'
  | 'stretch'
  | 'fit-width'
  | 'fit-height'
  | number;

function fit(content: Dimensions, container: Dimensions): Dimensions {
  const contentRatio = content.width / content.height;
  const containerRatio = container.width / container.height;

  if (contentRatio > containerRatio) {
    const width = container.width;
    const height = width / contentRatio;
    return { width, height };
  } else {
    const height = container.height;
    const width = height * contentRatio;

    return { width, height };
  }
}

function cover(content: Dimensions, container: Dimensions): Dimensions {
  const contentRatio = content.width / content.height;
  const containerRatio = container.width / container.height;

  if (contentRatio > containerRatio) {
    const height = container.height;
    const width = height * contentRatio;
    return { width, height };
  } else {
    const width = container.width;
    const height = width / contentRatio;
    return { width, height };
  }
}

function stretch(content: Dimensions, container: Dimensions): Dimensions {
  return {
    width: container.width,
    height: container.height,
  };
}

function fitWidth(content: Dimensions, container: Dimensions): Dimensions {
  const scale = container.width / content.width;
  return {
    width: container.width,
    height: content.height * scale,
  };
}

function fitHeight(content: Dimensions, container: Dimensions): Dimensions {
  const scale = container.height / content.height;
  return {
    width: content.width * scale,
    height: container.height,
  };
}

export function scale(
  content: Dimensions,
  container: Dimensions,
  mode: Scale = 'fit',
): Dimensions {
  if (typeof mode === 'number') {
    const scale = mode;
    return {
      width: content.width * scale,
      height: content.height * scale,
    };
  }

  switch (mode) {
    case 'fit':
      return fit(content, container);
    case 'cover':
      return cover(content, container);
    case 'stretch':
      return stretch(content, container);
    case 'fit-width':
      return fitWidth(content, container);
    case 'fit-height':
      return fitHeight(content, container);
    default:
      throw new Error(`Unknown scale mode: ${mode}`);
  }
}
