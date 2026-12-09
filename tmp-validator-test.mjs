import { formatPlateInput, normalizePlate, validatePlate } from './src/utils/plateValidator.js';

const valid = ['BK 7 QM', 'AA 52 KR', 'AD 836 LN', 'BE 9184 TP', 'BP 1234 AB', 'bk7qm', 'bp1234ab', 'be 9184 tp'];
const invalid = ['B 9921 ZZ', 'BK 12345 AB', 'BK 12A4 XZ', 'BK 123 ABC', 'BK 12 A', 'BK', '1234 AB', 'BK 1234 A1'];

console.log('--- valid cases ---');
for (const plate of valid) {
  const r = validatePlate(plate);
  console.log(plate, '=>', r.valid, r.normalized, r.error || '');
}
console.log('--- invalid cases ---');
for (const plate of invalid) {
  const r = validatePlate(plate);
  console.log(plate, '=>', r.valid, r.normalized, r.error || '');
}
console.log('--- progressive formatting ---');
for (const raw of ['B', 'BK', 'BK7', 'BK7Q', 'BK7QM', 'BE9184TP', 'bp1234ab', 'AA52KR', 'AD836LN']) {
  console.log(raw, '=>', formatPlateInput(raw));
}
console.log('--- normalize ---');
for (const plate of ['BK7QM', 'BP 12A4 XZ', 'b 9921 zz', 'be 9184 tp']) {
  console.log(plate, '=>', normalizePlate(plate));
}
