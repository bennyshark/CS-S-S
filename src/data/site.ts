// One source for every fact the page repeats. All values marked placeholder
// must be confirmed by the client before launch.
export const site = {
  name: 'CS Septic & Services',
  // Fake number from the brief. Never replace with a guessed real number.
  phone: {
    display: '(555) 010-0123',
    href: 'tel:+15550100123',
    label: 'Call CS Septic & Services at (555) 010-0123',
  },
  // Placeholder rating from the brief.
  rating: { score: '5.0', count: '120+' },
  // Placeholder: confirm counties with the client.
  area: 'South Carolina',
} as const;
