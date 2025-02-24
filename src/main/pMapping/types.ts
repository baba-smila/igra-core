import { DrawingContext } from '@core/types/DrawingContext.js';

export type ProjectionMappingOptions = {
  enable?: boolean;
  multi?: boolean;
  editMode?: boolean;
  state?: any;
};

export const ProjectionMappingOptions: ProjectionMappingOptions = {
  enable: false,
  multi: false,
  editMode: true,
};

export type ProjectionMappingDisplay = (context: DrawingContext) => void;
