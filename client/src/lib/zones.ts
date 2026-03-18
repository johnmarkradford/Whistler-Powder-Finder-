export interface Zone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  span: number;
  z: number;
  mountain: 'whistler' | 'blackcomb';
}

export const ZONES: Zone[] = [
  // WHISTLER
  { id: 'w_peak',     name: 'WHISTLER PEAK',     lat: 50.0657, lng: -122.9292, span: 0.040, z: 15, mountain: 'whistler' },
  { id: 'w_bowl',     name: 'WHISTLER BOWL',      lat: 50.0630, lng: -122.9330, span: 0.022, z: 16, mountain: 'whistler' },
  { id: 'harmony',    name: 'HARMONY BOWL',       lat: 50.0730, lng: -122.9440, span: 0.028, z: 16, mountain: 'whistler' },
  { id: 'symphony',   name: 'SYMPHONY BOWL',      lat: 50.0800, lng: -122.9540, span: 0.026, z: 16, mountain: 'whistler' },
  { id: 'flute',      name: 'FLUTE BOWL',         lat: 50.0855, lng: -122.9650, span: 0.024, z: 16, mountain: 'whistler' },
  { id: 'west_bowl',  name: 'WEST BOWL / PIQUE',  lat: 50.0705, lng: -122.9480, span: 0.022, z: 16, mountain: 'whistler' },
  { id: 'peak_chair', name: 'PEAK CHAIR ZONE',    lat: 50.0645, lng: -122.9340, span: 0.018, z: 16, mountain: 'whistler' },
  // BLACKCOMB
  { id: 'b_peak',     name: 'BLACKCOMB PEAK',     lat: 50.0964, lng: -122.8906, span: 0.040, z: 15, mountain: 'blackcomb' },
  { id: 'crystal',    name: 'CRYSTAL ZONE',       lat: 50.0920, lng: -122.8780, span: 0.018, z: 16, mountain: 'blackcomb' },
  { id: 'spanky',     name: "SPANKY'S LADDER",    lat: 50.0900, lng: -122.8835, span: 0.018, z: 16, mountain: 'blackcomb' },
  { id: 'horstman',   name: 'HORSTMAN GLACIER',   lat: 50.0995, lng: -122.8850, span: 0.028, z: 16, mountain: 'blackcomb' },
  { id: 'showcase',   name: 'SHOWCASE T-BAR',     lat: 50.1010, lng: -122.8870, span: 0.022, z: 16, mountain: 'blackcomb' },
  { id: 'jersey',     name: 'JERSEY CREAM BOWL',  lat: 50.0935, lng: -122.8960, span: 0.022, z: 16, mountain: 'blackcomb' },
  { id: 'ruby',       name: 'RUBY BOWL',          lat: 50.0870, lng: -122.8775, span: 0.020, z: 16, mountain: 'blackcomb' },
  { id: 'couloir_ext', name: 'COULOIR EXTREME',   lat: 50.0985, lng: -122.8830, span: 0.015, z: 16, mountain: 'blackcomb' },
];

export const WHISTLER_CENTER = { lat: 50.0657, lng: -122.9292 };
export const BLACKCOMB_CENTER = { lat: 50.0964, lng: -122.8906 };
export const FULL_EXTENT_CENTER = { lat: 50.082, lng: -122.910 };
