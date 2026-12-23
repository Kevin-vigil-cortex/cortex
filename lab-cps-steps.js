// Velasco ME. Modern Pathology 1992, 5(4), 455–463. The nine screens group (a)–(k)
// as in the course outline. The bath specifications are labels for a virtual slide.
// All three differences live here, so the notebook, tutorial and recap agree.
function cpsSteps(route) {
  const second = route === 'II';
  const silver = second ? 'AS-5' : 'AS-20';
  const dilution = second ? '1:200' : '1:100';
  const jar = (label, detail, action, color = '#9bdfeb', kind = 'jar') => ({ label, detail, action, color, kind });
  const water = (label, action, detail = 'Distilled') => jar(label, detail, action);
  const acetate = (minutes, action) => jar('Acetate', minutes + ' min', action, '#84dbca');
  const xylene = action => jar('Xylene', 'Clearing', action, '#f0ce83');
  return [
    {
      short: 'Prepare',
      title: 'Prepare the section',
      brief: 'Begin with a wax-embedded section of cortex. Move the slide through three baths in order.',
      spec: 'Xylene → descending alcohols → distilled water',
      why: 'Xylene removes the paraffin. Moving through decreasing alcohol concentrations brings the section back to water so it can enter the aqueous baths.',
      items: [
        xylene('Remove the wax in xylene'),
        jar('Alcohols', 'Descending', 'Rehydrate through alcohols', '#c6bbee'),
        water('Water', 'Transfer to distilled water'),
      ],
    },
    {
      short: 'Acid',
      minutes: 2,
      title: 'Condition in acetic acid',
      brief: 'Move the hydrated slide into the acetic acid bath. The simulation advances the bath clock for you.',
      spec: '0.2 M acetic acid · 2 min',
      why: 'This short acid bath comes before the copper treatment. Acetic acid here and sodium acetate later are two different baths.',
      items: [jar('Acetic acid', '0.2 M', 'Soak for 2 minutes', '#f3bc75')],
    },
    {
      short: 'Copper',
      minutes: 15,
      title: 'Treat with copper sulfate',
      brief: 'Drain the first bath, then lower the slide into copper sulfate. The peroxide bath comes later.',
      spec: '10 mM copper sulfate · 15 min',
      why: 'Velasco used copper and peroxide in sequence before silver. In the reported sections this helped the stained lesions stand out against the background.',
      items: [jar('Copper', '10 mM', 'Drain and treat for 15 minutes', '#189ce5')],
    },
    {
      short: 'Wash',
      minutes: second ? 5 : 0,
      title: second ? 'Wash in sodium acetate' : 'Change the water three times',
      brief: second
        ? 'Use a single sodium acetate wash here. It replaces all three water changes in CPS I.'
        : 'Rinse the section in three fresh changes of distilled water. Use each jar once.',
      spec: second ? '0.2 M sodium acetate · 5 min' : 'Distilled water · 3 changes',
      why: second
        ? 'In the study, adding this wash between copper and peroxide suppressed silver staining of amyloid. This makes the neurites around a plaque easier to see.'
        : 'CPS I keeps the amyloid signal. CPS II substitutes a five-minute sodium acetate wash at this point.',
      question: 'Which wash belongs after the copper bath?',
      options: ['Three changes of distilled water', '0.2 M sodium acetate for 5 minutes'],
      items: second
        ? [acetate(5, 'Wash in acetate for 5 minutes')]
        : [1, 2, 3].map(n => water('Water ' + n, 'Use fresh water · ' + n + ' of 3')),
    },
    {
      short: 'Peroxide',
      minutes: 15,
      title: 'Use the peroxide bath',
      brief:
        'Drain the slide. Move it to the separate peroxide bath in sodium acetate. Keep the copper solution separate.',
      spec: '3% H₂O₂ in 0.2 M sodium acetate · 15 min',
      why: 'Both versions use this same bath. Only the wash that immediately precedes it changes between the two methods.',
      items: [jar('Peroxide', '3% H₂O₂', 'Transfer for 15 minutes', '#a1e2df')],
    },
    {
      short: 'Rinse',
      minutes: 2,
      title: 'Rinse before silver',
      brief: 'Drain the slide and transfer it to sodium acetate. Follow with a single quick dip in distilled water.',
      spec: '0.2 M sodium acetate · 2 min → 1 water dip',
      why: 'This two-minute acetate rinse belongs to both methods. It is separate from the earlier five-minute wash that distinguishes CPS II.',
      items: [acetate(2, 'Rinse in acetate for 2 minutes'), water('Water', 'Dip once in distilled water')],
    },
    {
      short: 'Silver',
      minutes: 20,
      title: 'Incubate in ' + silver,
      brief:
        'Transfer the drained slide to the warm ammoniacal silver bath. Then drain it and hold it in distilled water.',
      spec: silver + ' · 20 min at 50 °C → distilled water',
      why: 'The bath temperature and duration are shared. CPS I uses AS-20 and CPS II uses AS-5. The water hold keeps the slide ready for individual development.',
      question: 'Which ammoniacal silver bath matches this route?',
      options: ['AS-20', 'AS-5'],
      items: [
        jar(silver, '50 °C', 'Incubate for 20 minutes', '#e8af5f', 'heat'),
        water('Water', 'Hold in distilled water'),
      ],
    },
    {
      short: 'Develop',
      title: 'Develop under the microscope',
      brief:
        'Work with one slide. Remove water around the section, then apply fresh ASD developer. Stop when fine dark threads stand out on a light background.',
      spec: 'Fresh ASD · silver stock ' + dilution + ' · usually 1–3 min',
      why: 'Velasco judged the endpoint by contrast under the microscope. The usual time is a guide. In this exercise, the slider controls an illustration of contrast.',
      question: 'Which silver stock dilution goes in the ASD developer?',
      options: ['1:100', '1:200'],
      items: [],
    },
    {
      short: 'Mount',
      title: 'Stop and mount the slide',
      brief:
        'Stop development with two or three distilled water dips. Let the slide air-dry, clear it in xylene and place a coverslip.',
      spec: '2–3 water dips → air-dry → xylene → coverslip',
      why: 'The water dips end development. The drying and clearing steps prepare the section for the coverslip. Now look for the pattern of silver in the finished field.',
      items: [
        water('Water', 'Dip twice in distilled water', '2 dips'),
        jar('Air dry', 'Dry', 'Allow the slide to air-dry', '#b9dfed', 'dry'),
        xylene('Clear in xylene'),
        jar('Coverslip', 'Finish', 'Place the coverslip', '#b7d4be', 'cover'),
      ],
    },
  ];
}
if (typeof module !== 'undefined') module.exports = cpsSteps;
