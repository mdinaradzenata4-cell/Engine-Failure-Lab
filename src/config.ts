// Source details shown in the footer and About section. Proper names are not
// translated. TODO(owner): confirm the exact dataset title and download date.

export const SOURCE = {
  datasetTitle: 'Turbofan Engine Degradation Simulation Data Set',
  datasetRepository: 'NASA Prognostics Center of Excellence (PCoE) Data Set Repository',
  datasetUrl:
    'https://www.nasa.gov/intelligent-systems-division/discovery-and-systems-health/pcoe/pcoe-data-set-repository/',
  subset: 'FD001',
  downloadDate: '2026-11-28', // ISO date, formatted per language on the page
  paperCitation:
    'A. Saxena, K. Goebel, D. Simon, N. Eklund, "Damage Propagation Modeling for Aircraft Engine Run-to-Failure Simulation", Proc. 1st International Conference on Prognostics and Health Management (PHM08), Denver, CO, Oct 2008.',
} as const;
