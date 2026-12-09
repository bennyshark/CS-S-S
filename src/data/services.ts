// Services and the parts of a septic system they belong to.
// `services` feeds the photo cards; `parts` feeds the "How it works"
// explainer. Each service points at the part it fixes, so a card can open
// the explainer on the right tab.
import type { ImageMetadata } from 'astro';
import repair from '../assets/photos/svc-repair.jpg';
import fresh from '../assets/photos/process.jpg';
import field from '../assets/photos/svc-field.jpg';
import aerobic from '../assets/photos/svc-aerobic.jpg';
import pump from '../assets/photos/svc-pump.jpg';
import lids from '../assets/photos/svc-lids.jpg';

export type PartId = 'system' | 'tank' | 'risers' | 'aerobic' | 'pump' | 'field';

export type Service = {
  name: string;
  line: string;
  part: PartId;
  photo: ImageMetadata;
  alt: string;
};

export const services: Service[] = [
  {
    name: 'Septic repair',
    line: 'Backups, smells, broken baffles and cracked lines, found and fixed.',
    part: 'tank',
    photo: repair,
    alt: 'A worker in a deep excavation beside a digger bucket',
  },
  {
    name: 'New septic systems',
    line: 'Complete systems for new homes and full replacements.',
    part: 'system',
    photo: fresh,
    alt: 'An excavator digging on a cleared site',
  },
  {
    name: 'Drain fields',
    line: 'Soggy ground or slow drains, tested, repaired or rebuilt.',
    part: 'field',
    photo: field,
    alt: 'A drain field trench with a perforated pipe on a gravel bed',
  },
  {
    name: 'Aerobic systems',
    line: 'Aerators, blowers and treatment units kept running.',
    part: 'aerobic',
    photo: aerobic,
    alt: 'Tank risers standing on a freshly graded installation',
  },
  {
    name: 'Pumps & lift stations',
    line: 'Pumps, floats and alarms for systems that pump uphill.',
    part: 'pump',
    photo: pump,
    alt: 'An open riser showing the pump’s float and power cables',
  },
  {
    name: 'Risers & lids',
    line: 'Tank openings brought up to the lawn, safe and easy to find.',
    part: 'risers',
    photo: lids,
    alt: 'Two green septic lids set flush in a grass bank',
  },
];

export type Part = {
  id: PartId;
  name: string;
  service: string;
  does: string;
  signs: string[];
  help: string;
};

// Tab order follows the water: house, tank, risers, aerobic unit, pump, field.
export const parts: Part[] = [
  {
    id: 'system',
    name: 'The whole system',
    service: 'New septic systems',
    does: 'Wastewater leaves the house, settles in the tank, is treated, and soaks safely into the soil of the drain field.',
    signs: ['Building a new home', 'An old system that keeps failing', 'Adding bedrooms or baths'],
    help: 'We plan and install complete systems for new homes and full replacements.',
  },
  {
    id: 'tank',
    name: 'Septic tank',
    service: 'Septic repair',
    does: 'Holds wastewater long enough for solids to settle, so only liquid moves on through the system.',
    signs: ['Slow drains', 'Gurgling pipes', 'Sewage smell'],
    help: 'We find and fix cracked tanks, broken baffles and blocked lines.',
  },
  {
    id: 'risers',
    name: 'Risers & lids',
    service: 'Risers & lids',
    does: 'Bring the tank’s openings up to the lawn, so it can be found and serviced without digging.',
    signs: ['Can’t find the tank', 'Lid buried under grass', 'Cracked or loose lid'],
    help: 'We install risers and secure lids at ground level.',
  },
  {
    id: 'aerobic',
    name: 'Aerobic unit',
    service: 'Aerobic systems',
    does: 'Adds air to the wastewater so bacteria can clean it further before it leaves the system.',
    signs: ['Blower not running', 'Alarm light on', 'Strong odour'],
    help: 'We service and repair aerators, blowers and treatment units.',
  },
  {
    id: 'pump',
    name: 'Pump tank',
    service: 'Pumps & lift stations',
    does: 'Collects treated water and pumps it uphill or across the yard when gravity can’t.',
    signs: ['Alarm sounding', 'Water near the lid', 'Pump runs nonstop'],
    help: 'We repair and replace pumps, floats and alarm panels.',
  },
  {
    id: 'field',
    name: 'Drain field',
    service: 'Drain fields',
    does: 'Spreads the water through gravel trenches so the soil can filter it naturally.',
    signs: ['Soggy patches', 'Extra-green grass strips', 'Backups after rain'],
    help: 'We test, repair and rebuild drain fields.',
  },
];
