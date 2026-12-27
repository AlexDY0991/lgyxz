// Longge's appearance: weapon + 3 * shield + 9 * cloak. Zero is the original.
// Never use the retired dye/dyes fields: old saves still get those refunds.
export const validLivery=n=>Number.isInteger(n)&&n>=0&&n<36
export const unpackLivery=n=>[n%3,Math.floor(n/3)%3,Math.floor(n/9)]
export const packLivery=([weapon,shield,cloak])=>weapon+3*shield+9*cloak
export const cloakColors=[0xb53536,0x22bbaa,0x547de0,0xffdd9b]
