import { d, defaults } from '@igrajs/base/defaults.js';
import { defaultTrue } from '@igrajs/base/util.js';
import { DrawingContext } from '@igrajs/core/types/DrawingContext.js';

export type GridProps = {
  width: number;
  height: number;
  rows: number;
  cols: number;
  cells?: number;
  cellWidth: number;
  cellHeight: number;
};

export const GridProps: GridProps = {
  width: 0,
  height: 0,
  rows: 0,
  cols: 0,
  cellWidth: 0,
  cellHeight: 0,
};

export type GridOptions = Partial<GridProps> & {
  translate?: boolean;
};

export const GridOptions: GridOptions = {
  ...d(GridProps),
  translate: true,
};

export type GridSettings = {
  grid: GridOptions;
};

export const GridSettings: GridSettings = {
  grid: d(GridOptions),
};

export type GridCellProps = {
  x: number;
  y: number;
  col: number;
  row: number;
  cell: number;
};

export class Grid {
  constructor(dContext: DrawingContext, options: GridOptions) {
    this.dContext = dContext;
    this.options = defaults(options, GridOptions);
    this.translate = defaultTrue(this.options.translate);

    const props: GridProps = {} as any;

    // Width and height
    props.width = options.width || dContext.p.width;
    props.height = options.height || dContext.p.height;

    // If cellWidth is defined, calculate cols
    if (options.cellWidth)
      props.cols = Math.floor(props.width / options.cellWidth);
    // If cols is defined, use it
    else props.cols = options.cols || props.width;
    // Finally, calculate cellWidth precisely
    props.cellWidth = props.width / props.cols;

    // If cellHeight is defined, calculate rows
    if (options.cellHeight)
      props.rows = Math.floor(props.height / options.cellHeight);
    // If rows is defined, use it
    else props.rows = options.rows || props.height;
    // Finally, calculate cellHeight precisely
    props.cellHeight = props.height / props.rows;

    // Calculate cells
    props.cells = props.cols * props.rows;

    this.props = props;
  }

  dContext: DrawingContext;
  options: GridOptions;
  translate: boolean;
  props: GridProps;

  draw(drawCell: (props: GridProps & GridCellProps) => void) {
    const { d2 } = this.dContext;
    const { cellWidth, cellHeight, cells, cols } = this.props;

    // Draw each cell
    for (let cell = 0; cell < cells; cell++) {
      // Calculate col and row
      const col = cell % cols;
      const row = Math.floor(cell / cols);

      // Calculate x and y
      const x = col * cellWidth;
      const y = row * cellHeight;

      // Push and translate if wanted
      if (this.translate) {
        d2.save();
        d2.translate(x, y);
      }

      // Draw cell
      drawCell({
        cell,
        x,
        y,
        col,
        row,
        ...this.props,
      });

      // Pop if translated
      if (this.translate) d2.restore();
    }
  }
}
