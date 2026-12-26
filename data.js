/* AFIELD catalog: one source of truth for the listing, product and checkout pages.
   Prices are held in pence sterling and converted for display. Garment specs are
   placeholders. See README.md before launch. */

/* [NEEDS: live FX. These rates were fixed by hand and will drift — a shop must price in
   each currency itself, or convert at the rate it settles at.] */
const MONEY = {
  GBP: { rate: 1,    step: 0.01 },
  EUR: { rate: 1.17, step: 0.01 },
  USD: { rate: 1.27, step: 0.01 },
  CAD: { rate: 1.73, step: 0.01 },
  AUD: { rate: 1.93, step: 0.01 },
  AED: { rate: 4.66, step: 0.01 },
  SGD: { rate: 1.71, step: 0.01 },
  INR: { rate: 106,  step: 1 },
  JPY: { rate: 191,  step: 1 },
};

/* Where we ship, and what each country pays in. */
const COUNTRIES = [
  ['GB', 'United Kingdom', 'GBP'],
  ['IE', 'Ireland', 'EUR'],
  ['DE', 'Germany', 'EUR'],
  ['FR', 'France', 'EUR'],
  ['NL', 'Netherlands', 'EUR'],
  ['ES', 'Spain', 'EUR'],
  ['US', 'United States', 'USD'],
  ['CA', 'Canada', 'CAD'],
  ['AU', 'Australia', 'AUD'],
  ['AE', 'United Arab Emirates', 'AED'],
  ['SG', 'Singapore', 'SGD'],
  ['IN', 'India', 'INR'],
  ['JP', 'Japan', 'JPY'],
];
const HOME_COUNTRY = 'GB';
const countryOf = (code) => COUNTRIES.find((c) => c[0] === code) || COUNTRIES[0];
const currencyOf = (code) => countryOf(code)[2];


/* The live date and venue for the HUKUM drop. */
const DROP = {
  name: 'HUKUM',
  product: 'hukum',
  date: '15.01.2027',
  iso: '2027-01-15',
  venue: 'The O2, Greenwich',
  city: 'London',
  /* The banner film walks through the three colourways. These are the seconds at which
     each one takes over, so the mesh behind the film can follow it. */
  film: { duration: 5.97, cues: [['black', 0], ['pine', 1.9], ['bone', 3.9]] },
};
const colorwayAt = (t) => {
  let id = DROP.film.cues[0][0];
  for (const [cid, at] of DROP.film.cues) if (t >= at) id = cid;
  return id;
};
const cueFor = (id) => (DROP.film.cues.find((c) => c[0] === id) || DROP.film.cues[0])[1];

const CATALOG = [
  {
    id: 'hukum',
    code: 'AF-05',
    name: 'HUKUM Oversized Tee',
    category: 'tees',
    price: 899,
    featured: true,
    blurb: 'Garment-dyed heavyweight cotton, boxy oversized cut, screen printed front and back.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: [
      ['The print', 'Hand-drawn HUKUM artwork, screen printed on the front and across the back in black, red and bone. Printed in a single limited run for the live date.'],
      ['Fabric and fit', 'Heavyweight combed cotton, garment dyed and enzyme washed so it arrives already broken in. Boxy oversized cut with a dropped shoulder. [NEEDS: confirmed fabric weight, composition and the size the model wears.]'],
      ['Care', 'Wash cold, inside out. Do not iron directly on the print. Line dry in shade.'],
      ['Delivery and returns', '[NEEDS: carrier, delivery times, shipping cost and the returns window for the UK drop.]'],
    ],
    colors: [
      {
        id: 'black', name: 'Washed Black', swatch: '#232020', stage: '#a7a7a7',
        glow: ['#c10801', '#e85002', '#d9c3ab'],
        images: [
          { src: 'assets/drop/hukum-black-front-flat.webp', small: 'assets/drop/hukum-black-front-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in washed black, front print, shown on its own' },
          { src: 'assets/drop/hukum-black-back-flat.webp', small: 'assets/drop/hukum-black-back-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in washed black, full back print, shown on its own' },
          { src: 'assets/drop/hukum-black-1.webp', w: 677, h: 1200, alt: 'Model wearing the HUKUM tee in washed black, front print' },
          { src: 'assets/drop/hukum-black-2.webp', w: 719, h: 1200, alt: 'Model wearing the HUKUM tee in washed black, standing in side light' },
        ],
      },
      {
        id: 'pine', name: 'Pine', swatch: '#4c6560', stage: '#f9f9f9',
        glow: ['#12443c', '#4c6560', '#cfd8cf'],
        images: [
          { src: 'assets/drop/hukum-pine-front-flat.webp', small: 'assets/drop/hukum-pine-front-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in pine, front print, shown on its own' },
          { src: 'assets/drop/hukum-pine-back-flat.webp', small: 'assets/drop/hukum-pine-back-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in pine, full back print, shown on its own' },
          { src: 'assets/drop/hukum-pine-1.webp', w: 701, h: 1200, alt: 'Model wearing the HUKUM tee in pine, front print' },
          { src: 'assets/drop/hukum-pine-back.webp', w: 640, h: 1200, alt: 'Model seen from behind wearing the HUKUM tee in pine, full back print' },
          { src: 'assets/drop/hukum-pine-2.webp', w: 930, h: 1200, alt: 'Model seated wearing the HUKUM tee in pine' },
        ],
      },
      {
        id: 'bone', name: 'Bone', swatch: '#e8e1d0', stage: '#141414',
        glow: ['#7a5a36', '#c79a5e', '#e8e1d0'],
        images: [
          { src: 'assets/drop/hukum-bone-front-flat.webp', small: 'assets/drop/hukum-bone-front-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in bone, front print, shown on its own' },
          { src: 'assets/drop/hukum-bone-back-flat.webp', small: 'assets/drop/hukum-bone-back-flat-620.webp', w: 900, h: 1200, flat: true,
            alt: 'The HUKUM tee in bone, full back print, shown on its own' },
          { src: 'assets/drop/hukum-bone-back.webp', w: 648, h: 1200, alt: 'Model seen from behind wearing the HUKUM tee in bone, full back print' },
        ],
      },
    ],
  },
  {
    id: 'af-03', code: 'AF-03', name: 'Field Jacket', category: 'outerwear', price: 18900,
    blurb: 'Waxed cotton canvas. Five pockets. Removable liner.',
    sizes: ['S', 'M', 'L', 'XL'],
    specs: [
      ['Fabric and fit', 'Waxed cotton canvas with a relaxed body. [NEEDS: confirmed weight, lining and measurements.]'],
      ['Delivery and returns', '[NEEDS: carrier, delivery times and returns window.]'],
    ],
    colors: [{ id: 'olive', name: 'Olive', swatch: '#8a8a5c', stage: '#101010',
      images: [{ src: 'assets/af-03-photo.webp', small: 'assets/af-03-photo-450.webp', w: 900, h: 1200, photo: true,
        alt: 'Close crop of a hand drawing up the zip of an olive field jacket in low light' }] }],
  },
  {
    id: 'af-01', code: 'AF-01', name: 'Heavyweight Tee', category: 'tees', price: 899,
    blurb: '360gsm cotton. Dropped shoulder. Garment washed.',
    sizes: ['S', 'M', 'L', 'XL'],
    specs: [
      ['Fabric and fit', '360gsm cotton, garment washed, dropped shoulder. [NEEDS: confirmed composition and measurements.]'],
      ['Delivery and returns', '[NEEDS: carrier, delivery times and returns window.]'],
    ],
    colors: [{ id: 'black', name: 'Black', swatch: '#232020', stage: '#101010',
      images: [{ src: 'assets/af-01-photo.webp', small: 'assets/af-01-photo-450.webp', w: 900, h: 1200, photo: true,
        alt: 'Man in a black heavyweight tee against a near-black studio wall' }] }],
  },
  {
    id: 'af-02', code: 'AF-02', name: 'Wide Leg Trouser', category: 'bottoms', price: 8900,
    blurb: 'Japanese linen blend. Relaxed, tapered hem.',
    sizes: ['S', 'M', 'L', 'XL'],
    specs: [
      ['Fabric and fit', 'Linen blend, relaxed through the leg with a tapered hem. [NEEDS: confirmed composition and measurements.]'],
      ['Delivery and returns', '[NEEDS: carrier, delivery times and returns window.]'],
    ],
    colors: [{ id: 'bone', name: 'Bone', swatch: '#e8e1d0', stage: '#101010',
      images: [{ src: 'assets/af-02-photo.webp', small: 'assets/af-02-photo-450.webp', w: 900, h: 1200, photo: true,
        alt: 'Seated figure in bone wide leg trousers against a black backdrop' }] }],
  },
  {
    id: 'af-04', code: 'AF-04', name: 'Utility Pack', category: 'accessories', price: 6900,
    blurb: 'Waxed canvas roll top. Padded back. Inner zip pocket.',
    sizes: ['One size'],
    specs: [
      ['Fabric', 'Waxed canvas with a roll top closure, padded back panel and an inner zip pocket. [NEEDS: confirmed dimensions and capacity.]'],
      ['Delivery and returns', '[NEEDS: carrier, delivery times and returns window.]'],
    ],
    colors: [{ id: 'stone', name: 'Stone', swatch: '#8d8d8d', stage: '#101010',
      images: [{ src: 'assets/af-04-photo.webp', small: 'assets/af-04-photo-450.webp', w: 900, h: 1200, photo: true,
        alt: 'Roll top utility pack on a stand in a dark studio' }] }],
  },
];

const CATEGORIES = [
  ['all', 'All'], ['tees', 'Tees'], ['outerwear', 'Outerwear'], ['bottoms', 'Bottoms'], ['accessories', 'Accessories'],
];

/* Prices are pence sterling everywhere in this file; money() is the only place they
   become a currency a person reads. */
let COUNTRY = HOME_COUNTRY;
const money = (pence, country = COUNTRY) => {
  const currency = currencyOf(country);
  const { rate, step } = MONEY[currency];
  const value = Math.round((pence / 100) * rate / step) * step;
  const places = step < 1 ? 2 : 0;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency, minimumFractionDigits: places, maximumFractionDigits: places,
  }).format(value);
};
/* Currencies with no subunit at all: a gateway is charged in whole units for these, and
   in hundredths for everything else. This is NOT the same thing as MONEY's `step`, which
   only says how finely a price is rounded for display — the rupee is shown rounded to
   whole rupees here, but Razorpay still charges in paise. Conflating the two undercharges
   by a factor of a hundred. */
const ZERO_DECIMAL = ['JPY'];

/* The same conversion money() does, but as a number in the currency's smallest unit —
   what a payment gateway charges in. Kept beside money() so the two can never disagree
   about what a bag costs. */
const amountMinor = (pence, country = COUNTRY) => {
  const currency = currencyOf(country);
  const { rate, step } = MONEY[currency];
  const value = Math.round((pence / 100) * rate / step) * step;
  return { currency, amount: Math.round(value * (ZERO_DECIMAL.includes(currency) ? 1 : 100)) };
};
const findProduct = (id) => CATALOG.find((p) => p.id === id);
const findColor = (product, id) => product.colors.find((c) => c.id === id) || product.colors[0];
/* The drop reads as three tiles, one per colourway, not one product. */
const dropColors = () => {
  const p = findProduct(DROP.product);
  return p ? p.colors.map((c) => ({ product: p, color: c })) : [];
};
const restOfRange = () => CATALOG.filter((p) => p.id !== DROP.product);
