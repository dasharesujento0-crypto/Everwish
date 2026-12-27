// Change these without touching any component.
export const site = {
  // SUPPORT PAYMENTS. For each wallet add your QR picture and/or number. Empty wallets are hidden.
  // QR: save the picture in the public folder, e.g. public/gcash-qr.png, then write '/gcash-qr.png'.
  pay: {
    gcash: { qr: '', number: '09704968043' },
    maya: { qr: '', number: '09704968043' },
    // GoTyme needs your GoTyme ACCOUNT number (in the GoTyme app), not your mobile number.
    gotyme: { qr: '', number: '' },
  },
  // Shown so supporters can check they are sending to the right person. '' hides it.
  receiver: 'Jessica Nathalie R.',
  // Your public links. Delete any you do not want visitors to see.
  contact: {
    facebook: 'https://www.facebook.com/nyxia.willow/',
    email: 'dasharesujento0@gmail.com',
    phone: '09704968043',
  },
  demoUnlockAt: '2027-01-01T00:00:00+08:00', // demo mode only; the real date lives in the database
};
export const wallets = { gcash: 'GCash', maya: 'Maya', gotyme: 'GoTyme' };
export const treats = [
  { id: 'cookies', icon: '🍪', php: 60 },
  { id: 'coffee', icon: '☕', php: 90 },
  { id: 'milktea', icon: '🧋', php: 120 },
];
// hang: true means it hangs on a branch; false means it rests under the tree.
export const gifts = {
  tag: { icon: '🏷️', hang: true },
  ribbon: { icon: '🎀', hang: true },
  scarf: { icon: '🧣', hang: true },
  flower: { icon: '🌷', hang: false },
  present: { icon: '🎁', hang: false },
  cookie: { icon: '🍪', hang: false },
  money: { icon: '🧧', hang: false },
};
export const options = {
  leaves: { aurora: ['#7B6CFF', '#4FD8E8', '#5CF2B0', '#C77DFF'], blossom: ['#FFC2E2', '#FFDFF0', '#D9B8FF'], emerald: ['#5FD3A6', '#A8F0CE', '#3FAE8C'], golden: ['#FFD36E', '#FFEBB0', '#F2A950'], frost: ['#BFE8FF', '#EAF8FF', '#A9B8F0'], none: null },
  lights: { warm: ['#FFD58A'], pink: ['#FFB7E8'], mint: ['#A8F4EA'], blue: ['#A9CBFF'], rainbow: ['#FFB81F', '#FF3D9A', '#22E6B0', '#4D9BFF'] },
  ground: { moss: '#4E8265', snow: '#E4E6F8', blossom: '#C98BB4', moonstone: '#6A5FA8' },
  sky: { midnight: ['#0E0828', '#332463'], aurora: ['#07182F', '#245A6E'], dusk: ['#1E0E40', '#7E467F'], ember: ['#170B1E', '#5A2C33'] },
  paper: { kraft: '#D9AE6F', ivory: '#FBF4E2', blush: '#F8CFE0', mint: '#CBEFE4' },
  topper: { year: null, star: null, none: null },
};
export const defaultTree = { display_name: '', message: '', leaves: 'aurora', lights: 'rainbow', ground: 'moss', sky: 'midnight', paper: 'kraft', topper: 'year', butterflies: true, fireworks: true, snow: true, accepts_wishes: true };
// Daytime colors, used in light mode (the names match options above).
export const daySky = { midnight: ['#A9D4F5', '#FDF3FA'], aurora: ['#A6E3E0', '#F2FCF8'], dusk: ['#C9B7F2', '#FFE9EE'], ember: ['#FFC9A8', '#FFF5E4'] };
export const dayLeaves = { aurora: ['#3E9C6B', '#57B374', '#2F845C', '#7CC47F'], blossom: ['#F08FBE', '#F7B2D3', '#E2709F'], emerald: ['#2F9E6E', '#54B98A', '#23805A'], golden: ['#E3A32C', '#F0BE4E', '#C98416'], frost: ['#86B8D6', '#B5D5E8', '#6D9FC4'], none: null };

export const reservedSlugs = ['admin', 'api', 'u', 'create', 'support', 'privacy', 'terms', 'everwish', 'demo'];
