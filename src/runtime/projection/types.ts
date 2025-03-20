import { RenderContext } from '@core/runtime/types/RenderContext.js';

export type ProjectionOptions = {
  enable?: boolean;
  multi?: boolean;
  editMode?: boolean;
  state?: any;
};

export const ProjectionOptions: ProjectionOptions = {
  enable: false,
  multi: false,
  editMode: true,
};

export type ProjectionMappingDisplay = (context: RenderContext) => void;
