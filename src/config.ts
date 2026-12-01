// Source details shown in the footer. Proper names are not translated.
// Title checked against the repository page (entry 6, data set citation).
// TODO(owner): confirm the download date.

/** Public contact on the Privacy Policy and Terms (the owner's GitHub email, approved for publishing). */
export const CONTACT_EMAIL = 'mdinaradzenata4@gmail.com';
/** "Last updated" date of the Privacy Policy and Terms (ISO). */
export const LEGAL_UPDATED = '2026-12-01';

export const SOURCE = {
  datasetTitle: 'Turbofan Engine Degradation Simulation Data Set',
  datasetRepository: 'NASA Prognostics Center of Excellence (PCoE) Data Set Repository',
  datasetUrl:
    'https://www.nasa.gov/intelligent-systems-division/discovery-and-systems-health/pcoe/pcoe-data-set-repository/',
  downloadUrl: 'https://phm-datasets.s3.amazonaws.com/NASA/6.+Turbofan+Engine+Degradation+Simulation+Data+Set.zip',
  // Official "Data Set Citation" from the repository page (entry 6):
  datasetCitation:
    'A. Saxena and K. Goebel (2008). "Turbofan Engine Degradation Simulation Data Set", NASA Prognostics Data Repository, NASA Ames Research Center, Moffett Field, CA.',
  subset: 'FD001',
  downloadDate: '2026-11-28', // ISO date, formatted per language on the page
  paperCitation:
    'A. Saxena, K. Goebel, D. Simon, N. Eklund, "Damage Propagation Modeling for Aircraft Engine Run-to-Failure Simulation", Proc. 1st International Conference on Prognostics and Health Management (PHM08), Denver, CO, Oct 2008.',
} as const;
