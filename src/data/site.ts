/** One place for facts used on many pages. */
export const site = {
  name: 'UpNorth',
  line: 'The Himalayan Experience',
  cover: 'The Himalayas, with people who call it home.',
  /** These follow the cover line on Home, in the same place and the same shape, as the page is scrolled. They greet a prospect: the place and its people first (Joydeep, 26 December 2026), then the invitation. */
  coverMore: ['Bring your people up north.', 'Fresh trails, wide open skies.', 'Arrive as a group. Leave as a team.', 'Mountains kept as wild as we found them.'],
  phones: ['+91 98160 53370', '+91 70182 66645'],
  whatsapp: '919816053370',
  email: 'contact@upnorth.co.in',
  address: ['UpNorth', 'Ghurdaur, Naggar', 'Kullu 175130', 'Himachal Pradesh, India'],
  baseAltitude: 1650,
  /** Replace the file in public/ to publish a new edition, and correct the size here. */
  /** Account name only, without the @. Given by UpNorth on 26 December 2026. It leads the photo row on Home and stands in the footer and phone menu on every page. */
  instagram: 'upnorthhimalaya' as string | null,
  brochure: { file: '/up-north-brochure-2027.pdf', saveAs: 'UpNorth brochure 2027.pdf' },
  /** The Bangloo, one of the homes at Treetops. treetopscottage.com carries casino spam (seen 26 December 2026): link to it again once it is clean. */
  treetops: 'https://www.airbnb.com/rooms/23896455',
};

/**
 * preview: "to be confirmed" labels and "to come" panels are visible, and search engines are told to stay away.
 * live: empty panels are left out. Set with SITE_STAGE=live (see docs/09-launch.md).
 */
export const isLive = process.env.SITE_STAGE === 'live';

export const activities = {
  treks: { slug: 'treks', nav: 'Treks', title: 'On foot', line: 'Eight treks, from forest ridges to high passes.', count: '8 treks', icon: 'person-simple-hike', photo: 'range-wide', photoTall: 'range-tall', one: 'trek' },
  cycling: { slug: 'cycling', nav: 'Cycling', title: 'On wheels', line: 'Three rides, from the valley floor to Khardung La.', count: '3 rides', icon: 'bicycle', photo: 'cycling', photoTall: 'cycling', one: 'ride' },
  climbing: { slug: 'climbing', nav: 'Climbing', title: 'On peaks', line: 'Seven climbs, 5,050 m to 6,593 m.', count: '7 climbs', icon: 'ice-axe', photo: 'climbers-snow', photoTall: 'climbers-snow', one: 'climb' },
  jeep: { slug: 'jeep', nav: 'Jeep journeys', title: 'By jeep', line: 'Two long roads through the high Himalayas.', count: '2 jeep journeys', icon: 'jeep', photo: 'road', photoTall: 'road', one: 'journey' },
} as const;
export type Activity = keyof typeof activities;

export const camps = { slug: 'camps', title: 'Adventure camps', line: 'The lesson they will still remember.', icon: 'rope-course', photo: 'forest-walk' };

export const beliefs = [
  { icon: 'path', title: 'Fresh ground', text: 'New routes in country we know, trodden lightly.' },
  { icon: 'shield-check', title: 'Safety', text: 'The guiding principle for everything we do.' },
  { icon: 'compass', title: 'Knowledge', text: 'We keep what 27 years have taught us, and keep learning.' },
  { icon: 'handshake', title: 'Relationships', text: 'New groups are welcome. Returning groups are looked after.' },
  { icon: 'mountains', title: 'Experience', text: 'We judge a trip by what people carry home from it.' },
];

export const safety = [
  { icon: 'first-aid-kit', title: 'First aid', text: 'A first aid kit travels with every trek.' },
  { icon: 'gauge', title: 'High altitude', text: 'Oxygen and a portable altitude chamber on high-altitude treks.' },
  { icon: 'van', title: 'Support vehicle', text: 'A backup vehicle follows the Manali to Leh ride.' },
  { icon: 'cooking-pot', title: 'Full field crew', text: 'Guides, a cook, a kitchen helper and mules on trek.' },
];
/** Facts UpNorth still has to supply. Fill `text` and the panel becomes a normal fact. Never guess. */
export const safetyToCome: { icon: string; title: string; text: string | null }[] = [
  { icon: 'seal-check', title: 'Guide qualifications', text: null },
  { icon: 'users-three', title: 'Guide-to-guest ratio', text: null },
  { icon: 'radio', title: 'Evacuation plan', text: null },
  { icon: 'medal', title: 'Groups served', text: null },
];

/** Real words only. Joydeep cleared these for use on 26 December 2026. */
export const quotes: { text: string; who: string }[] = [
  { text: 'Would recommend this to everyone who wants to stay in a peaceful and scenic environment with a lot of outdoor activities.', who: 'Parveen Thakur, guest' },
  { text: 'Beautiful camp site, best service and facility.', who: 'Pankaj Kumar, guest' },
];

export const facilities = [
  ['climbing-wall', 'Climbing wall'], ['rope-course', 'High ropes'], ['users-three', 'Team games'], ['campfire', 'Bonfire on request'], ['fork-knife', 'Fresh meals'],
  ['shower', 'Hot water'], ['wifi-high', 'Fast internet'], ['desk', 'Work desks'], ['tree-evergreen', 'Garden'], ['car-profile', 'Parking'],
] as const;

export const stays = [
  { name: 'Twin hut', beds: 2, note: null, wash: 'Attached washroom' },
  { name: 'Triple hut', beds: 3, note: null, wash: 'Attached washroom' },
  { name: 'Quad hut', beds: 4, note: null, wash: 'Attached washroom' },
  { name: 'Dormitory', beds: 1, note: 'Sleeps 10-12', wash: 'Attached washroom' },
  { name: 'Cottage tent', beds: 0, note: 'Twin beds or ground bedding', wash: 'Attached or shared' },
];

export const nearby = [
  { icon: 'castle-turret', name: 'Naggar Castle', text: 'Built around 1460, home of the rajas of Kullu.', km: 3 },
  { icon: 'paint-brush', name: 'Roerich Art Gallery', text: "The painter family's own house above the valley.", km: 4 },
  { icon: 'flower-lotus', name: 'Murlidhar Krishna Temple', text: 'A walk uphill from the castle.', km: 4 },
  { icon: 'drop', name: 'Jana Waterfall', text: 'Through deodar forest, a good picnic day.', km: 14 },
  { icon: 'tree-evergreen', name: 'Hadimba Temple', text: 'Sixteenth century, deep among deodars.', km: 23 },
  { icon: 'snowflake', name: 'Solang Valley', text: 'Snow in winter, paragliding in season.', km: 35 },
];

export const steps = [
  { icon: 'phone', title: 'Tell us who is coming', text: 'How many, how long, and what you want from it.' },
  { icon: 'map-trifold', title: 'We shape the route', text: "Set to your group's pace, season and experience." },
  { icon: 'backpack', title: 'We make it ready', text: 'Guides, camps, food and transport, all arranged.' },
  { icon: 'mountains', title: 'You go', text: 'And next time, we add something new.' },
];

/** Meet the team, in order. Portraits go in with `npm run photo`. Never write a line about a person that they have not supplied or published themselves.
 * Chandan's profile is edited from the text UpNorth supplied on 26 December 2026. */
export const team: { name: string; role: string; photo: string | null; /** A short statement of fact from their own profile, never a made-up quote. */ headline?: string; text: string | null; more?: string[] }[] = [
  { name: 'Chandan Sharma', role: 'Director, UpNorth and Treetops', photo: 'chandan-sharma', headline: 'At work in the Himalayas since 1998.', text: 'Chandan is a mountaineer, an entrepreneur and the founder of UpNorth. He is from Naggar.', more: [
    'His ground is trekking, mountaineering, cycling and outdoor learning. Each programme is built around the group that asked for it: friends, a school, an institution or a company.',
    'In every one, the weight is on safety, personal attention and an honest experience of the place.',
    'He also runs Treetops Cottage, a private address in Naggar: fully serviced luxury apartments, made for families.',
  ] },
];

export const groups = ['Schools and colleges', 'Trekking clubs', 'Companies', 'Families and friends', 'Tour agents'];

/** The last stretch by road, as the map in the brochure (page 27) draws it. */
export const way = [
  { name: 'Up the valley from Kullu', text: 'From Kullu, or the airport at Bhuntar, the road follows the Beas towards Manali.' },
  { name: 'Cross the river at Patlikuhal', text: 'Leave the Manali road here, cross the Beas and take the road that climbs towards Naggar.' },
  { name: 'Turn away from Naggar', text: 'At the top, Naggar is to the left. Go right, towards the Ganpati Temple.' },
  { name: 'Base camp, Ghurdaur', text: 'Turn off between Naggar and the Ganpati Temple, and you have arrived.' },
];
export const reach = [
  { by: 'By road', text: 'From Delhi through Chandigarh, Bilaspur, Mandi and Kullu', far: '540 km' },
  { by: 'By rail', text: 'To Chandigarh or Ambala, then by road', far: '8-9 hours' },
  { by: 'By air', text: 'To Bhuntar airport, then about 45 minutes by road', far: '30 km' },
];

/** From the current website, shortened. UpNorth to confirm before launch. */
export const included: Record<Activity, { yes: string[]; no: string[]; bring: string[] }> = {
  treks: {
    yes: ['Stay at base camp, as in the day plan', 'Alpine tents on the trek, 3 to 4 people each, with a separate toilet tent', 'Sleeping bags and mats', 'Fresh vegetarian meals', 'Transfers named in the day plan', 'Guide, cook, kitchen helper, and mules for the camp', 'First aid kit, with oxygen and a portable altitude chamber on high-altitude treks'],
    no: ['Travel to base camp and home, though we can arrange it', 'Insurance', 'Monument and camera charges', 'Costs of evacuation or hospital care', 'A porter or horse for personal bags', 'Bottled drinks and personal expenses'],
    bring: ['Photo identity card', 'Backpack and day pack with rain covers', 'Worn-in trekking shoes, and slippers for camp', 'Thermals, fleece and a warm jacket', 'Woollen cap, sun hat and gloves', 'Light raincoat or poncho', 'Water bottle, sunglasses and sun cream', 'Headlamp with spare batteries', 'Your own medicines'],
  },
  cycling: {
    yes: ['Stay and meals', 'Mountain bikes, a cycling guide and a mechanic', 'Backup vehicle', 'Tents, sleeping bags, mats and camp staff on longer rides'],
    no: ['Travel to base camp and home', 'Insurance', 'Costs of evacuation or hospital care', 'Personal expenses'],
    bring: ['Waterproof jacket and trousers', 'Thermals and a mid-weight fleece', 'Cycling or sports shoes, and mitts', 'Small day sack', 'Water bottle or hydration pack'],
  },
  climbing: {
    yes: ['Mountain guides and high-altitude porters', 'Permission paperwork and help with choosing the peak', 'Vehicles to the road head and back', 'Cook, kitchen team and all food in camp', 'Tents, sleeping bags and mats', 'Ice axe, boots, crampons, gaiters, helmet and harness', 'Oxygen and a medical kit as far as base camp'],
    no: ['Indian Mountaineering Foundation peak and liaison officer fees', 'Travel to Manali and home', 'Insurance, which we strongly recommend', 'Rescue, evacuation and hospital costs', 'Personal clothing'],
    bring: ['Photo identity card', 'Rucksack and day pack', 'Down jacket, windproof layers and thermals', 'Waterproof gloves and mittens', 'Glasses with full UV protection', 'Strong sun cream and lip balm', 'Head torch with spare batteries', 'Your own medicines'],
  },
  jeep: {
    yes: ['Vehicle for the whole route', 'Hotels or camps, two to a room, with breakfast and dinner', 'Permits where they are needed'],
    no: ['Travel to the start and home', 'Air fares', 'Insurance', 'Monument and camera charges', 'Costs from road blocks, weather or breakdown'],
    bring: ['Photo identity card', 'Warm layers, even in summer', 'Sunglasses and sun cream', 'Your own medicines'],
  },
};
