import { paperSizes } from './paper-sizes.js';
import { UnitType } from './types.js';
import { unitAnchors, unitConversions, parseUnit } from './units.js';
import { defined, round } from './util.js';

export function getDimensionsFromPreset(
  dimensions: string | [number, number],
  unitsTo: UnitType = 'px',
  pixelsPerInch = 72,
) {
  if (typeof dimensions === 'string') {
    const key = dimensions.toLowerCase();
    if (!(key in paperSizes)) {
      throw new Error(
        `The dimension preset "${dimensions}" is not supported or could not be found; try using a4, a3, postcard, letter, etc.`,
      );
    }
    const preset = paperSizes[key];
    return preset.dimensions.map((d) => {
      return convertDistance(d, parseUnit(preset.units), unitsTo, pixelsPerInch);
    });
  } else {
    return dimensions;
  }
}

export function convertDistance(
  dimension: number,
  unitsFrom: UnitType = 'px',
  unitsTo: UnitType = 'px',
  pixelsPerInch = 72,
) {
  return convertLength(dimension, unitsFrom, unitsTo, {
    pixelsPerInch,
    precision: 4,
    roundPixel: true,
  });
}

function convertLength(
  value: number,
  fromUnit: UnitType,
  toUnit: UnitType,
  opts?: {
    pixelsPerInch?: number;
    precision?: number;
    roundPixel?: boolean;
  },
) {
  if (typeof value !== 'number' || !isFinite(value))
    throw new Error('Value must be a finite number');
  if (!fromUnit || !toUnit) throw new Error('Must specify from and to units');

  opts = opts || {};
  const pixelsPerInch = defined(opts.pixelsPerInch, 96);
  const precision = opts.precision;
  const roundPixel = opts.roundPixel !== false;

  const normalizedFromUnit = parseUnit(fromUnit);
  const normalizedToUnit = parseUnit(toUnit);

  if (normalizedFromUnit === normalizedToUnit) {
    // We don't need to convert from A to B since they are the same already
    return value;
  }

  var toFactor = 1;
  var fromFactor = 1;
  var isToPixel = false;

  const fromConversionUnit = normalizedFromUnit === 'px' ? 'in' : normalizedFromUnit;
  const toConversionUnit = normalizedToUnit === 'px' ? 'in' : normalizedToUnit;

  if (normalizedFromUnit === 'px') {
    fromFactor = 1 / pixelsPerInch;
  }
  if (normalizedToUnit === 'px') {
    isToPixel = true;
    toFactor = pixelsPerInch;
  }

  const fromUnitData = unitConversions[fromConversionUnit];
  const toUnitData = unitConversions[toConversionUnit];

  // source to anchor inside source's system
  var anchor = value * fromUnitData.factor * fromFactor;

  // if systems differ, convert one to another
  if (fromUnitData.system !== toUnitData.system) {
    // regular 'm' to 'in' and so forth
    anchor *= unitAnchors[fromUnitData.system].ratio;
  }

  var result = (anchor / toUnitData.factor) * toFactor;
  if (isToPixel && roundPixel) {
    result = Math.round(result);
  } else if (typeof precision === 'number' && isFinite(precision)) {
    result = round(result, precision);
  }
  return result;
}
