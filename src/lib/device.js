// Older or low-memory phones get a lighter tree so it stays smooth.
export const lite = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;
