const { VehicleType } = require('./types');

// Default tariff (INR). Hourly rate, billed per started hour after a grace period, capped per 24h.
const DEFAULT_TARIFF = {
  graceMinutes: 15,
  rates: {
    [VehicleType.MOTORCYCLE]: { hourly: 20, dailyCap: 150 },
    [VehicleType.CAR]: { hourly: 50, dailyCap: 400 },
    [VehicleType.BUS]: { hourly: 120, dailyCap: 1000 },
  },
};

class FeeCalculator {
  constructor(tariff = DEFAULT_TARIFF) { this.tariff = tariff; }

  calculate(vehicleType, entryTime, exitTime) {
    const minutes = Math.max(0, (new Date(exitTime) - new Date(entryTime)) / 60000);
    const { hourly, dailyCap } = this.tariff.rates[vehicleType];
    if (minutes <= this.tariff.graceMinutes) return { minutes: Math.round(minutes), billedHours: 0, amount: 0 };
    const fullDays = Math.floor(minutes / 1440);
    const remainderHours = Math.ceil((minutes - fullDays * 1440) / 60);
    const amount = fullDays * dailyCap + Math.min(remainderHours * hourly, dailyCap);
    return { minutes: Math.round(minutes), billedHours: fullDays * 24 + remainderHours, amount };
  }
}
module.exports = { FeeCalculator, DEFAULT_TARIFF };
