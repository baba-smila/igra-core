import { d, defaults } from '@igrajs/core/defaults.js';
import { defaultTrue } from '@igrajs/core/misc.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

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
  rows: 5,
  cols: 5,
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

export type GridCellProps = {
  x: number;
  y: number;
  col: number;
  row: number;
  cell: number;
  index: number;
};

export class Grid {
  constructor(
    private d2: CanvasRenderingContext2D,
    public options: GridOptions,
  ) {
    this.calculations();
  }

  translate: boolean;
  props: GridProps;

  private calculations() {
    this.translate = defaultTrue(this.options.translate);

    const props: GridProps = {} as any;

    // Width and height
    props.width = this.options.width || this.d2.canvas.width;
    props.height = this.options.height || this.d2.canvas.height;

    // If cellWidth is defined, calculate cols
    if (this.options.cellWidth)
      props.cols = Math.floor(props.width / this.options.cellWidth);
    // If cols is defined, use it
    else props.cols = this.options.cols || props.width;
    // Finally, calculate cellWidth precisely
    props.cellWidth = props.width / props.cols;

    // If cellHeight is defined, calculate rows
    if (this.options.cellHeight)
      props.rows = Math.floor(props.height / this.options.cellHeight);
    // If rows is defined, use it
    else props.rows = this.options.rows || props.height;
    // Finally, calculate cellHeight precisely
    props.cellHeight = props.height / props.rows;

    // Calculate cells
    props.cells = props.cols * props.rows;

    this.props = props;
  }

  draw(drawCell: (props: GridProps & GridCellProps) => void) {
    this.calculations();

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
        this.d2.save();
        this.d2.translate(x, y);
      }

      // Draw cell
      drawCell({
        cell,
        index: cell,
        x,
        y,
        col,
        row,
        ...this.props,
      });

      // Pop if translated
      if (this.translate) this.d2.restore();
    }
  }
}
