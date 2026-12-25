/* AFIELD catalog: one source of truth for the listing, product and checkout pages.
   Prices and garment specs are placeholders. See README.md before launch. */

const ART = {
  front: {
    src: 'assets/drop/hukum-art-front.webp', w: 815, h: 980, art: true, stage: '#e7e0d3',
    alt: 'Front print artwork: HUKUM in brush lettering above an inked portrait on red brush strokes, ANIRUDH beneath',
  },
  back: {
    src: 'assets/drop/hukum-art-back.webp', w: 823, h: 980, art: true, stage: '#e7e0d3',
    alt: 'Back print artwork: HUKUM above three inked portraits on red brush strokes, ANIRUDH in large brush lettering beneath',
  },
};

/* The live date and venue for the HUKUM drop. */
const DROP = {
  name: 'HUKUM',
  product: 'hukum',
  date: '15.01.2027',
  iso: '2027-01-15',
  venue: 'The O2, Greenwich',
  city: 'London',
};

const CATALOG = [
  {
    id: 'hukum',
    code: 'AF-05',
    name: 'HUKUM Oversized Tee',
    category: 'tees',
    price: 9800,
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
          { src: 'assets/drop/hukum-black-1.webp', w: 677, h: 1200, alt: 'Model wearing the HUKUM tee in washed black, front print' },
          { src: 'assets/drop/hukum-black-2.webp', w: 719, h: 1200, alt: 'Model wearing the HUKUM tee in washed black, standing in side light' },
          ART.front, ART.back,
        ],
      },
      {
        id: 'pine', name: 'Pine', swatch: '#4c6560', stage: '#f9f9f9',
        glow: ['#12443c', '#4c6560', '#cfd8cf'],
        images: [
          { src: 'assets/drop/hukum-pine-1.webp', w: 701, h: 1200, alt: 'Model wearing the HUKUM tee in pine, front print' },
          { src: 'assets/drop/hukum-pine-back.webp', w: 640, h: 1200, alt: 'Model seen from behind wearing the HUKUM tee in pine, full back print' },
          { src: 'assets/drop/hukum-pine-2.webp', w: 930, h: 1200, alt: 'Model seated wearing the HUKUM tee in pine' },
          ART.front, ART.back,
        ],
      },
      {
        id: 'bone', name: 'Bone', swatch: '#e8e1d0', stage: '#141414',
        glow: ['#7a5a36', '#c79a5e', '#e8e1d0'],
        images: [
          { src: 'assets/drop/hukum-bone-back.webp', w: 648, h: 1200, alt: 'Model seen from behind wearing the HUKUM tee in bone, full back print' },
          ART.front, ART.back,
        ],
      },
    ],
  },
  {
    id: 'af-03', code: 'AF-03', name: 'Field Jacket', category: 'outerwear', price: 38000,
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
    id: 'af-01', code: 'AF-01', name: 'Heavyweight Tee', category: 'tees', price: 8500,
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
    id: 'af-02', code: 'AF-02', name: 'Wide Leg Trouser', category: 'bottoms', price: 18000,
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
    id: 'af-04', code: 'AF-04', name: 'Utility Pack', category: 'accessories', price: 14500,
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

const money = (n) => '¥' + n.toLocaleString('en-US');
const findProduct = (id) => CATALOG.find((p) => p.id === id);
const findColor = (product, id) => product.colors.find((c) => c.id === id) || product.colors[0];
/* The drop reads as three tiles, one per colourway, not one product. */
const dropColors = () => {
  const p = findProduct(DROP.product);
  return p ? p.colors.map((c) => ({ product: p, color: c })) : [];
};
const restOfRange = () => CATALOG.filter((p) => p.id !== DROP.product);
