// Estimated septic tank pumping frequency, in years, for year-round homes.
// Source: Ohio State University Extension fact sheet AEX-740, "Septic System
// Maintenance" (K. Mancl and B. Slater, 2016), Table 1, every row and column,
// checked value by value against the page. A garbage disposal means pumping
// more often.
export const PEOPLE = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const pumping: { gallons: number; years: number[] }[] = [
  { gallons: 500, years: [5.8, 2.6, 1.5, 1, 0.7, 0.4, 0.3, 0.2, 0.1] },
  { gallons: 750, years: [9.1, 4.2, 2.6, 1.8, 1.3, 1, 0.7, 0.6, 0.4] },
  { gallons: 1000, years: [12.4, 5.9, 3.7, 2.6, 2.0, 1.5, 1.2, 1, 0.8] },
  { gallons: 1500, years: [18.9, 9.1, 5.9, 4.2, 3.3, 2.6, 2.1, 1.8, 1.5] },
  { gallons: 2000, years: [25.4, 12.4, 8, 5.9, 4.5, 3.7, 3.1, 2.6, 2.2] },
  { gallons: 2500, years: [31.9, 15.6, 10.2, 7.5, 5.9, 4.8, 4.4, 4, 3.0] },
];

export const SOURCE = {
  name: 'Ohio State University Extension',
  url: 'https://ohioline.osu.edu/factsheet/aex-740',
};
