// The access code is the owner's secret key. New ones are 12 characters; older trees have long ones.
export const showCode = (key) => (key.length === 12 ? key.match(/.{4}/g).join('-') : key);
// Accepts a code typed any way, or a whole secret link pasted in.
export function readCode(input) {
  const raw = (input.includes('key=') ? input.split('key=')[1] : input).replace(/[\s-]/g, '');
  return raw.length === 12 ? raw.toUpperCase() : raw.toLowerCase();
}
