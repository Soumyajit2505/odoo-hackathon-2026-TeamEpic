const validateCargoWeight = (cargoWeight, maxLoadCapacity) => Number(cargoWeight) <= Number(maxLoadCapacity);

const validateLicense = (licenseExpiry) => {
  if (!licenseExpiry) return false;
  return new Date(licenseExpiry) > new Date();
};

module.exports = { validateCargoWeight, validateLicense };
