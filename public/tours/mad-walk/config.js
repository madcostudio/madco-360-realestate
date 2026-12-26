// Everything a builder would want changed lives here.
export const project = {
  name: 'Kadalu Heights',
  place: 'Mangaluru',
  notice: 'Concept demo. Not a real project, and nothing here is for sale. Prices and availability are samples.',
  rera: '',                    // a real project must show its RERA number here
  floors: 18,
  areaSqFt: 1260,
  type: '2 BHK',
  basePriceLakh: 92,           // sample price of a floor 1 hill-side flat
  perFloorLakh: 0.9,
  seaPremiumLakh: 11,
  flats: [                     // sx: -1 faces the sea (west); sz: -1 is north
    { id: 'A', sx: -1, sz: -1, side: 'North-west', view: 'Sea view' },
    { id: 'B', sx: -1, sz: 1, side: 'South-west', view: 'Sea view' },
    { id: 'C', sx: 1, sz: -1, side: 'North-east', view: 'Hill view' },
    { id: 'D', sx: 1, sz: 1, side: 'South-east', view: 'Hill view' }
  ],
  // Live list. For a real project, paste the Google Sheet link here (File > Share > Publish to web > CSV).
  // Columns: Flat, Status (Available, Sold or On hold), Price (lakh). Leave '' to use only the list below.
  sheet: 'availability.csv',
  // Walking map. Make it for a real address with tools/make-walk-map.py. Leave '' to hide the button.
  walk: 'walk.json',
  walkNote: 'Real places, sample location: this tower is not a real project.',
  sold: [                      // used only if the sheet has no row for a flat
    '2A','2B','3B','3D','4A','5C','6A','6B','7D','8B','9A','9B','10C','11B','12A','13D','14A','15B','16A','16C','17B','18A'
  ]
};
