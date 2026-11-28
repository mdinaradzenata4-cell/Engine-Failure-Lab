// Sensor symbols, units and English descriptions from Table 2 of
// Saxena et al. (2008). ASSUMPTION: the 21 sensor columns of the data files
// follow the order of that table (the files themselves do not name them).
// Translated labels for the UI live in src/i18n; this file has no imports.

export interface SensorInfo {
  id: string; // column id used in the data, e.g. "s2"
  symbol: string;
  description: string;
  unit: string; // "" for dimensionless
}

export const SENSORS: SensorInfo[] = [
  { id: 's1', symbol: 'T2', description: 'Total temperature at fan inlet', unit: '°R' },
  { id: 's2', symbol: 'T24', description: 'Total temperature at LPC outlet', unit: '°R' },
  { id: 's3', symbol: 'T30', description: 'Total temperature at HPC outlet', unit: '°R' },
  { id: 's4', symbol: 'T50', description: 'Total temperature at LPT outlet', unit: '°R' },
  { id: 's5', symbol: 'P2', description: 'Pressure at fan inlet', unit: 'psia' },
  { id: 's6', symbol: 'P15', description: 'Total pressure in bypass-duct', unit: 'psia' },
  { id: 's7', symbol: 'P30', description: 'Total pressure at HPC outlet', unit: 'psia' },
  { id: 's8', symbol: 'Nf', description: 'Physical fan speed', unit: 'rpm' },
  { id: 's9', symbol: 'Nc', description: 'Physical core speed', unit: 'rpm' },
  { id: 's10', symbol: 'epr', description: 'Engine pressure ratio (P50/P2)', unit: '' },
  { id: 's11', symbol: 'Ps30', description: 'Static pressure at HPC outlet', unit: 'psia' },
  { id: 's12', symbol: 'phi', description: 'Ratio of fuel flow to Ps30', unit: 'pps/psi' },
  { id: 's13', symbol: 'NRf', description: 'Corrected fan speed', unit: 'rpm' },
  { id: 's14', symbol: 'NRc', description: 'Corrected core speed', unit: 'rpm' },
  { id: 's15', symbol: 'BPR', description: 'Bypass ratio', unit: '' },
  { id: 's16', symbol: 'farB', description: 'Burner fuel-air ratio', unit: '' },
  { id: 's17', symbol: 'htBleed', description: 'Bleed enthalpy', unit: '' },
  { id: 's18', symbol: 'Nf_dmd', description: 'Demanded fan speed', unit: 'rpm' },
  { id: 's19', symbol: 'PCNfR_dmd', description: 'Demanded corrected fan speed', unit: 'rpm' },
  { id: 's20', symbol: 'W31', description: 'HPT coolant bleed', unit: 'lbm/s' },
  { id: 's21', symbol: 'W32', description: 'LPT coolant bleed', unit: 'lbm/s' },
];

export function sensorInfo(id: string): SensorInfo | undefined {
  return SENSORS.find((s) => s.id === id);
}
