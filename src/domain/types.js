// Spot sizes are ordered: a vehicle can park in its own size or any larger size.
const SpotSize = Object.freeze({ SMALL: 'SMALL', MEDIUM: 'MEDIUM', LARGE: 'LARGE' });
const SIZE_ORDER = [SpotSize.SMALL, SpotSize.MEDIUM, SpotSize.LARGE];

const VehicleType = Object.freeze({ MOTORCYCLE: 'MOTORCYCLE', CAR: 'CAR', BUS: 'BUS' });
const REQUIRED_SIZE = {
  [VehicleType.MOTORCYCLE]: SpotSize.SMALL,
  [VehicleType.CAR]: SpotSize.MEDIUM,
  [VehicleType.BUS]: SpotSize.LARGE,
};

// Sizes a vehicle may use, best fit first.
const allowedSizes = (vehicleType) => SIZE_ORDER.slice(SIZE_ORDER.indexOf(REQUIRED_SIZE[vehicleType]));

module.exports = { SpotSize, SIZE_ORDER, VehicleType, REQUIRED_SIZE, allowedSizes };
