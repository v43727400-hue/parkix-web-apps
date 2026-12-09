import {
  addDays,
  calculateParkingFee,
  startOfDay,
  toDateInput,
} from '../utils/formatters';

const NOW = new Date();
const TODAY = startOfDay(NOW);

const stamp = `${NOW.getFullYear()}${String(NOW.getMonth() + 1).padStart(2, '0')}${String(NOW.getDate()).padStart(2, '0')}`;

/** Local datetime helper relative to today (negative day offsets go back in time). */
export function dateAt(dayOffset = 0, hour = 9, minute = 0) {
  const date = new Date(TODAY);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function minutesAgo(minutes) {
  return new Date(NOW.getTime() - minutes * 60000).toISOString();
}

export function timeAgoIso(minutes) {
  return minutesAgo(minutes);
}

export const vehicleSeed = [
  { id: 'VH-001', plate: 'BP 1234 AB', type: 'SUV', owner: 'Budi Santoso', brand: 'Toyota', model: 'Fortuner', color: 'Black', registeredAt: '2024-01-15', status: 'Active', phone: '+62 812-1100-2233', email: 'budi.santoso@email.id' },
  { id: 'VH-002', plate: 'BP 5678 CD', type: 'SUV', owner: 'Siti Rahmawati', brand: 'Honda', model: 'CR-V', color: 'White', registeredAt: '2024-02-03', status: 'Active', phone: '+62 812-2233-4455', email: 'siti.rahma@email.id' },
  { id: 'VH-003', plate: 'BP 9012 EF', type: 'MPV', owner: 'Ahmad Fauzi', brand: 'Toyota', model: 'Avanza', color: 'Silver', registeredAt: '2024-03-11', status: 'Active', phone: '+62 813-3344-5566', email: 'ahmad.fauzi@email.id' },
  { id: 'VH-004', plate: 'BP 2345 GH', type: 'Sedan', owner: 'Dewi Lestari', brand: 'Honda', model: 'City', color: 'Gray', registeredAt: '2024-04-22', status: 'Active', phone: '+62 811-4455-6677', email: 'dewi.lestari@email.id' },
  { id: 'VH-005', plate: 'BP 6789 OP', type: 'SUV', owner: 'Nur Aisyah', brand: 'Hyundai', model: 'Creta', color: 'White', registeredAt: '2024-05-09', status: 'Active', phone: '+62 812-5566-7788', email: 'nur.aisyah@email.id' },
  { id: 'VH-006', plate: 'BP 8901 ST', type: 'Hatchback', owner: 'Rina Marlina', brand: 'Honda', model: 'Brio', color: 'Red', registeredAt: '2024-05-27', status: 'Active', phone: '+62 815-6677-8899', email: 'rina.marlina@email.id' },
  { id: 'VH-007', plate: 'BP 9012 UV', type: 'MPV', owner: 'Agus Setiawan', brand: 'Toyota', model: 'Innova Zenix', color: 'Black', registeredAt: '2024-06-14', status: 'Active', phone: '+62 811-7788-9900', email: 'agus.setiawan@email.id' },
  { id: 'VH-008', plate: 'BP 1123 WX', type: 'EV', owner: 'Lina Kartika', brand: 'Wuling', model: 'Air EV', color: 'Blue', registeredAt: '2024-07-02', status: 'Active', phone: '+62 813-8899-0011', email: 'lina.kartika@email.id' },
  { id: 'VH-009', plate: 'BP 2234 YZ', type: 'Pickup', owner: 'Hendra Gunawan', brand: 'Isuzu', model: 'Panther', color: 'White', registeredAt: '2024-07-19', status: 'Active', phone: '+62 812-9900-1122', email: 'hendra.gunawan@email.id' },
  { id: 'VH-010', plate: 'BP 3345 AC', type: 'SUV', owner: 'Putri Maharani', brand: 'Honda', model: 'HR-V', color: 'Gray', registeredAt: '2024-08-08', status: 'Active', phone: '+62 811-0011-2233', email: 'putri.maharani@email.id' },
  { id: 'VH-011', plate: 'BP 3456 IJ', type: 'MPV', owner: 'Rizky Pratama', brand: 'Mitsubishi', model: 'Xpander', color: 'Silver', registeredAt: '2024-08-25', status: 'Active', phone: '+62 815-1122-3344', email: 'rizky.pratama@email.id' },
  { id: 'VH-012', plate: 'BP 7890 QR', type: 'SUV', owner: 'Fajar Nugroho', brand: 'Daihatsu', model: 'Terios', color: 'White', registeredAt: '2024-09-03', status: 'Active', phone: '+62 812-2233-4466', email: 'fajar.nugroho@email.id' },
  { id: 'VH-013', plate: 'BP 4567 KL', type: 'Hatchback', owner: 'Maya Anggraini', brand: 'Toyota', model: 'Yaris', color: 'White', registeredAt: '2024-09-21', status: 'Active', phone: '+62 813-3344-5577', email: 'maya.anggraini@email.id' },
  { id: 'VH-014', plate: 'BP 5678 MN', type: 'MPV', owner: 'Andi Wijaya', brand: 'Suzuki', model: 'Ertiga', color: 'Brown', registeredAt: '2024-10-06', status: 'Active', phone: '+62 811-4455-6688', email: 'andi.wijaya@email.id' },
  { id: 'VH-015', plate: 'BP 8899 TT', type: 'Sedan', owner: 'Reza Maulana', brand: 'Toyota', model: 'Camry', color: 'Black', registeredAt: '2024-10-18', status: 'Inactive', phone: '+62 812-5566-7799', email: 'reza.maulana@email.id' },
  { id: 'VH-016', plate: 'BP 4455 QR', type: 'SUV', owner: 'Indah Permata', brand: 'Nissan', model: 'Kicks', color: 'Orange', registeredAt: '2024-11-02', status: 'Active', phone: '+62 815-6677-8800', email: 'indah.permata@email.id' },
  { id: 'VH-017', plate: 'BP 7788 GH', type: 'MPV', owner: 'Bayu Saputra', brand: 'Honda', model: 'Mobilio', color: 'Silver', registeredAt: '2024-11-17', status: 'Active', phone: '+62 811-7788-9911', email: 'bayu.saputra@email.id' },
  { id: 'VH-018', plate: 'BP 6621 JK', type: 'Hatchback', owner: 'Ayu Wulandari', brand: 'Suzuki', model: 'Baleno', color: 'Red', registeredAt: '2024-12-01', status: 'Active', phone: '+62 813-8899-0022', email: 'ayu.wulandari@email.id' },
  { id: 'VH-019', plate: 'BP 3301 LM', type: 'Pickup', owner: 'Doni Kurniawan', brand: 'Toyota', model: 'Hilux', color: 'Gray', registeredAt: '2024-12-19', status: 'Active', phone: '+62 812-9900-1133', email: 'doni.kurniawan@email.id' },
  { id: 'VH-020', plate: 'BP 5540 NP', type: 'EV', owner: 'Citra Dewi', brand: 'BYD', model: 'Atto 3', color: 'Green', registeredAt: '2025-01-08', status: 'Active', phone: '+62 811-0011-2244', email: 'citra.dewi@email.id' },
  { id: 'VH-021', plate: 'BP 7712 RS', type: 'SUV', owner: 'Arif Hidayat', brand: 'Mitsubishi', model: 'Pajero Sport', color: 'Black', registeredAt: '2025-01-25', status: 'Active', phone: '+62 815-1122-3355', email: 'arif.hidayat@email.id' },
  { id: 'VH-022', plate: 'BP 2298 TU', type: 'Hatchback', owner: 'Nadia Safitri', brand: 'Honda', model: 'Jazz', color: 'Yellow', registeredAt: '2025-02-11', status: 'Active', phone: '+62 812-2233-4477', email: 'nadia.safitri@email.id' },
  { id: 'VH-023', plate: 'BP 8867 VW', type: 'MPV', owner: 'Galih Prakoso', brand: 'Toyota', model: 'Alphard', color: 'Black', registeredAt: '2025-03-04', status: 'Active', phone: '+62 813-3344-5588', email: 'galih.prakoso@email.id' },
  { id: 'VH-024', plate: 'BP 1567 XY', type: 'EV', owner: 'Intan Permatasari', brand: 'Hyundai', model: 'Ioniq 5', color: 'White', registeredAt: '2025-03-22', status: 'Active', phone: '+62 811-4455-6699', email: 'intan.permata@email.id' },
  { id: 'VH-025', plate: 'BK 7 QM', type: 'SUV', owner: 'Rudi Hartono', brand: 'Toyota', model: 'Rush', color: 'White', registeredAt: '2025-04-10', status: 'Active', phone: '+62 811-7766-5500', email: 'rudi.hartono@email.id' },
  { id: 'VH-026', plate: 'AA 52 KR', type: 'MPV', owner: 'Sari Wulandari', brand: 'Toyota', model: 'Veloz', color: 'Silver', registeredAt: '2025-05-06', status: 'Active', phone: '+62 812-6655-4433', email: 'sari.wulandari@email.id' },
  { id: 'VH-027', plate: 'AD 836 LN', type: 'Hatchback', owner: 'Joko Susilo', brand: 'Honda', model: 'Brio', color: 'Red', registeredAt: '2025-06-12', status: 'Active', phone: '+62 813-5544-3322', email: 'joko.susilo@email.id' },
  { id: 'VH-028', plate: 'BE 9184 TP', type: 'Sedan', owner: 'Dian Lestari', brand: 'Toyota', model: 'Camry', color: 'Black', registeredAt: '2025-07-21', status: 'Active', phone: '+62 815-4433-2211', email: 'dian.lestari@email.id' },
];

const vehicleByPlate = new Map(vehicleSeed.map((vehicle) => [vehicle.plate, vehicle]));

export const SLOT_IDS = [
  ...Array.from({ length: 8 }, (_, i) => `A${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 8 }, (_, i) => `B${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 8 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`),
];

const activeSpecs = [
  { slotId: 'A01', plate: 'BP 1234 AB', ago: 486 },
  { slotId: 'A02', plate: 'BP 5678 CD', ago: 412 },
  { slotId: 'A03', plate: 'BP 9012 EF', ago: 367 },
  { slotId: 'A05', plate: 'BP 2345 GH', ago: 311 },
  { slotId: 'A07', plate: 'BP 3345 AC', ago: 96 },
  { slotId: 'B02', plate: 'BP 6789 OP', ago: 268 },
  { slotId: 'B04', plate: 'BP 7890 QR', ago: 44 },
  { slotId: 'B06', plate: 'BP 2234 YZ', ago: 126 },
  { slotId: 'C01', plate: 'BP 8901 ST', ago: 222 },
  { slotId: 'C03', plate: 'BP 9012 UV', ago: 188 },
  { slotId: 'C05', plate: 'BP 1123 WX', ago: 154 },
  { slotId: 'C07', plate: 'BP 3456 IJ', ago: 61 },
];

export const activeTransactionSeed = activeSpecs.map((spec, index) => {
  const vehicle = vehicleByPlate.get(spec.plate);
  return {
    id: `TRX-${stamp}-${String(101 + index).padStart(4, '0')}`,
    plate: spec.plate,
    vehicleId: vehicle?.id ?? null,
    vehicleType: vehicle?.type ?? 'Car',
    owner: vehicle?.owner ?? 'Registered Vehicle',
    entryTime: minutesAgo(spec.ago),
    exitTime: null,
    durationMinutes: null,
    slotId: spec.slotId,
    status: 'Active',
    fee: null,
    paymentMethod: null,
    paymentStatus: 'Pending',
    gate: 'Gate Masuk A',
    method: 'ALPR',
    operator: 'Automated',
    imageSeed: index + 1,
    note: 'Plate verified automatically',
  };
});

const activeBySlot = new Map(activeTransactionSeed.map((trx) => [trx.slotId, trx]));

const reservedSpecs = {
  B03: { plate: 'BP 4567 KL', reservationId: `RSV-${stamp}-010` },
  B05: { plate: 'BP 5678 MN', reservationId: `RSV-${stamp}-009` },
  C02: { plate: 'BP 1123 WX', reservationId: `RSV-${stamp}-008` },
};

export const parkingSlotSeed = SLOT_IDS.map((id) => {
  const zone = id[0];
  const active = activeBySlot.get(id);
  const reserved = reservedSpecs[id];
  let status = 'available';
  if (active) status = 'occupied';
  else if (reserved) status = 'reserved';
  else if (id === 'A08') status = 'maintenance';

  return {
    id,
    zone,
    floor: zone === 'C' ? 'Lantai 2' : 'Lantai 1',
    sensorId: `IRS-${id}`,
    sensorOnline: id !== 'C08',
    status,
    plate: active?.plate ?? reserved?.plate ?? null,
    vehicleType: active?.vehicleType ?? null,
    entryTime: active?.entryTime ?? null,
    transactionId: active?.id ?? null,
    reservationId: reserved?.reservationId ?? null,
    reservedFor: reserved?.plate ?? null,
    lastSync: minutesAgo(2),
    note: id === 'A08' ? 'Sensor calibration in progress' : '',
  };
});

function seededRandom(seed) {
  let value = seed;
  return function random() {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

const random = seededRandom(20261203);
const allSlots = SLOT_IDS;
const durationPool = [35, 45, 52, 68, 75, 89, 96, 112, 128, 145, 168, 190, 214, 245, 278, 320, 365, 410];
const nonActiveVehicles = vehicleSeed.filter(
  (vehicle) => !activeSpecs.some((spec) => spec.plate === vehicle.plate),
);

/** Six vehicles completed and left earlier today. */
const completedToday = [0, 1, 2, 3, 4, 5].map((index) => {
  const vehicle = nonActiveVehicles[index];
  const ago = 340 - index * 37;
  const duration = [118, 92, 76, 141, 63, 104][index];
  const exitAgo = ago - duration;
  return {
    id: `TRX-${stamp}-${String(51 + index).padStart(4, '0')}`,
    plate: vehicle.plate,
    vehicleId: vehicle.id,
    vehicleType: vehicle.type,
    owner: vehicle.owner,
    entryTime: minutesAgo(ago),
    exitTime: minutesAgo(exitAgo),
    durationMinutes: duration,
    slotId: ['A01', 'B01', 'C01', 'A03', 'B02', 'C03'][index],
    status: 'Completed',
    fee: calculateParkingFee(duration),
    paymentMethod: ['QRIS', 'E-Wallet', 'Cash'][index % 3],
    paymentStatus: 'Paid',
    gate: 'Gate Keluar A',
    method: index === 2 ? 'Manual' : 'ALPR',
    operator: index === 2 ? 'Admin' : 'Automated',
    imageSeed: index + 20,
    note: '',
  };
});

const generatedHistory = [];
let historySequence = 200;
for (let day = 1; day <= 180; day += 1) {
  const weekday = addDays(TODAY, -day).getDay();
  const base = weekday === 0 || weekday === 6 ? 2 : 3;
  const count = base + Math.floor(random() * 4);
  for (let i = 0; i < count; i += 1) {
    const vehicle = vehicleSeed[Math.floor(random() * vehicleSeed.length)];
    const entryHour = 6 + Math.floor(random() * 15);
    const entryMinute = Math.floor(random() * 60);
    const duration = durationPool[Math.floor(random() * durationPool.length)];
    const entry = new Date(TODAY);
    entry.setDate(entry.getDate() - day);
    entry.setHours(entryHour, entryMinute, 0, 0);
    const exit = new Date(entry.getTime() + duration * 60000);
    const cancelled = random() < 0.035;
    historySequence += 1;
    generatedHistory.push({
      id: `TRX-${entry.getFullYear()}${String(entry.getMonth() + 1).padStart(2, '0')}${String(entry.getDate()).padStart(2, '0')}-${String(historySequence).padStart(4, '0')}`,
      plate: vehicle.plate,
      vehicleId: vehicle.id,
      vehicleType: vehicle.type,
      owner: vehicle.owner,
      entryTime: entry.toISOString(),
      exitTime: cancelled ? null : exit.toISOString(),
      durationMinutes: cancelled ? null : duration,
      slotId: allSlots[Math.floor(random() * allSlots.length)],
      status: cancelled ? 'Cancelled' : 'Completed',
      fee: cancelled ? 0 : calculateParkingFee(duration),
      paymentMethod: cancelled ? null : ['QRIS', 'E-Wallet', 'Cash'][Math.floor(random() * 3)],
      paymentStatus: cancelled ? 'Voided' : 'Paid',
      gate: 'Gate Keluar A',
      method: random() < 0.08 ? 'Manual' : 'ALPR',
      operator: random() < 0.08 ? 'Admin' : 'Automated',
      imageSeed: historySequence,
      note: cancelled ? 'Entry cancelled by operator' : '',
    });
  }
}

export const transactionSeed = [
  ...activeTransactionSeed,
  ...completedToday,
  ...generatedHistory,
].sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));

export const reservationSeed = [
  {
    id: `RSV-${stamp}-010`,
    plate: 'BP 4567 KL',
    owner: 'Maya Anggraini',
    vehicleId: 'VH-013',
    slotId: 'B03',
    date: toDateInput(NOW),
    time: '16:30',
    status: 'Confirmed',
    source: 'Android App',
    createdAt: minutesAgo(190),
    note: 'Premium slot near the lift lobby.',
  },
  {
    id: `RSV-${stamp}-009`,
    plate: 'BP 5678 MN',
    owner: 'Andi Wijaya',
    vehicleId: 'VH-014',
    slotId: 'B05',
    date: toDateInput(NOW),
    time: '17:00',
    status: 'Confirmed',
    source: 'Web Dashboard',
    createdAt: minutesAgo(165),
    note: '',
  },
  {
    id: `RSV-${stamp}-008`,
    plate: 'BP 1123 WX',
    owner: 'Lina Kartika',
    vehicleId: 'VH-008',
    slotId: 'C02',
    date: toDateInput(NOW),
    time: '18:15',
    status: 'Pending',
    source: 'Android App',
    createdAt: minutesAgo(58),
    note: 'Awaiting payment confirmation.',
  },
  {
    id: `RSV-${stamp}-007`,
    plate: 'BP 8901 ST',
    owner: 'Rina Marlina',
    vehicleId: 'VH-006',
    slotId: 'B01',
    date: toDateInput(NOW),
    time: '09:00',
    status: 'Completed',
    source: 'Android App',
    createdAt: dateAt(-1, 18, 12),
    note: 'Checked in and completed.',
  },
  {
    id: `RSV-${stamp}-006`,
    plate: 'BP 2234 YZ',
    owner: 'Hendra Gunawan',
    vehicleId: 'VH-009',
    slotId: 'C04',
    date: toDateInput(addDays(NOW, -1)),
    time: '14:00',
    status: 'Cancelled',
    source: 'Web Dashboard',
    createdAt: dateAt(-2, 11, 25),
    note: 'Cancelled by administrator.',
  },
  {
    id: `RSV-${stamp}-005`,
    plate: 'BP 3345 AC',
    owner: 'Putri Maharani',
    vehicleId: 'VH-010',
    slotId: 'A06',
    date: toDateInput(addDays(NOW, -1)),
    time: '11:30',
    status: 'Expired',
    source: 'Android App',
    createdAt: dateAt(-2, 8, 40),
    note: 'Guest did not arrive within grace period.',
  },
  {
    id: `RSV-${stamp}-004`,
    plate: 'BP 7890 QR',
    owner: 'Fajar Nugroho',
    vehicleId: 'VH-012',
    slotId: 'A04',
    date: toDateInput(addDays(NOW, 1)),
    time: '10:00',
    status: 'Confirmed',
    source: 'Android App',
    createdAt: minutesAgo(320),
    note: 'Upcoming reservation.',
  },
  {
    id: `RSV-${stamp}-003`,
    plate: 'BP 5540 NP',
    owner: 'Citra Dewi',
    vehicleId: 'VH-020',
    slotId: 'C06',
    date: toDateInput(addDays(NOW, 1)),
    time: '13:45',
    status: 'Pending',
    source: 'Android App',
    createdAt: minutesAgo(90),
    note: 'EV charging slot requested.',
  },
];

export const alprLogSeed = [
  {
    id: `ALPR-${stamp}-0086`,
    plate: 'BP 1234 AB',
    rawText: 'BP1234AB',
    confidence: 98.4,
    result: 'valid',
    status: 'Verified',
    timestamp: minutesAgo(3),
    cameraId: 'CAM-ENTRY-01',
    cameraName: 'Gate Masuk A',
    direction: 'entry',
    processingMs: 214,
    yoloMs: 92,
    ocrMs: 122,
    mode: 'simulation',
    note: 'Automatic verification',
  },
  {
    id: `ALPR-${stamp}-0085`,
    plate: 'BP 6789 OP',
    rawText: 'BP 6789 OP',
    confidence: 96.2,
    result: 'valid',
    status: 'Verified',
    timestamp: minutesAgo(12),
    cameraId: 'CAM-ENTRY-01',
    cameraName: 'Gate Masuk A',
    direction: 'entry',
    processingMs: 236,
    yoloMs: 101,
    ocrMs: 135,
    mode: 'simulation',
    note: 'Automatic verification',
  },
  {
    id: `ALPR-${stamp}-0084`,
    plate: 'BP 12A4 XZ',
    rawText: 'BP 12A4 XZ',
    confidence: 71.3,
    result: 'invalid_format',
    status: 'Invalid Format',
    timestamp: minutesAgo(28),
    cameraId: 'CAM-ENTRY-01',
    cameraName: 'Gate Masuk A',
    direction: 'entry',
    processingMs: 288,
    yoloMs: 118,
    ocrMs: 170,
    mode: 'simulation',
    note: 'Non-numeric character detected in digit group.',
  },
  {
    id: `ALPR-${stamp}-0083`,
    plate: 'BP 2345 GH',
    rawText: 'BP2345GH',
    confidence: 97.6,
    result: 'valid',
    status: 'Verified',
    timestamp: minutesAgo(44),
    cameraId: 'CAM-EXIT-01',
    cameraName: 'Gate Keluar A',
    direction: 'exit',
    processingMs: 198,
    yoloMs: 86,
    ocrMs: 112,
    mode: 'simulation',
    note: 'Matched active transaction',
  },
  {
    id: `ALPR-${stamp}-0082`,
    plate: 'BP 4455 QR',
    rawText: 'BP 4455 O?',
    confidence: 74.6,
    result: 'low_confidence',
    status: 'Low Confidence',
    timestamp: minutesAgo(63),
    cameraId: 'CAM-ENTRY-01',
    cameraName: 'Gate Masuk A',
    direction: 'entry',
    processingMs: 301,
    yoloMs: 127,
    ocrMs: 174,
    mode: 'simulation',
    note: 'Below configured confidence threshold.',
  },
  {
    id: `ALPR-${stamp}-0081`,
    plate: 'BP 9012 EF',
    rawText: 'BP9012EF',
    confidence: 95.8,
    result: 'valid',
    status: 'Recognized',
    timestamp: minutesAgo(85),
    cameraId: 'CAM-ENTRY-02',
    cameraName: 'Gate Masuk B',
    direction: 'entry',
    processingMs: 221,
    yoloMs: 94,
    ocrMs: 127,
    mode: 'simulation',
    note: 'Awaiting operator review.',
  },
  {
    id: `ALPR-${stamp}-0080`,
    plate: 'B 9921 ZZ',
    rawText: 'B 9921 ZZ',
    confidence: 82.1,
    result: 'invalid_format',
    status: 'Rejected',
    timestamp: minutesAgo(104),
    cameraId: 'CAM-EXIT-01',
    cameraName: 'Gate Keluar A',
    direction: 'exit',
    processingMs: 264,
    yoloMs: 109,
    ocrMs: 155,
    mode: 'simulation',
    note: 'Region prefix not registered for this site.',
  },
  {
    id: `ALPR-${stamp}-0079`,
    plate: 'BP 8867 VW',
    rawText: 'BP8867VW',
    confidence: 93.4,
    result: 'valid',
    status: 'Recognized',
    timestamp: minutesAgo(137),
    cameraId: 'CAM-ENTRY-02',
    cameraName: 'Gate Masuk B',
    direction: 'entry',
    processingMs: 229,
    yoloMs: 97,
    ocrMs: 132,
    mode: 'simulation',
    note: '',
  },
];

/** Test cases used by the simulated ALPR capture in the browser prototype. */
export const alprTestCases = [
  { plate: 'BP 7788 GH', rawText: 'BP7788GH', confidence: 97.8, result: 'valid' },
  { plate: 'BP 5540 NP', rawText: 'BP 5540 NP', confidence: 95.1, result: 'valid' },
  { plate: 'BK 7 QM', rawText: 'BK7QM', confidence: 96.2, result: 'valid' },
  { plate: 'AA 52 KR', rawText: 'AA52KR', confidence: 94.8, result: 'valid' },
  { plate: 'AD 836 LN', rawText: 'AD836LN', confidence: 95.9, result: 'valid' },
  { plate: 'BE 9184 TP', rawText: 'BE9184TP', confidence: 93.7, result: 'valid' },
  { plate: 'BP 7712 RS', rawText: 'BP 7712 R5', confidence: 78.4, result: 'low_confidence' },
  { plate: 'BP 12A4 XZ', rawText: 'BP 12A4 XZ', confidence: 68.9, result: 'invalid_format' },
  { plate: 'B 9921 ZZ', rawText: 'B 9921 ZZ', confidence: 84.3, result: 'invalid_format' },
  { plate: 'BP 2298 TU', rawText: 'BP2298TU', confidence: 96.4, result: 'valid' },
  { plate: 'BP 6621 JK', rawText: 'BP6621JK', confidence: 94.2, result: 'valid' },
];

export const cameraSeed = [
  { id: 'CAM-ENTRY-01', name: 'Gate Masuk A', location: 'Entrance · Lane 1', type: 'USB Camera', status: 'online', resolution: '1080p', fps: 30, ip: '192.168.1.21' },
  { id: 'CAM-EXIT-01', name: 'Gate Keluar A', location: 'Exit · Lane 1', type: 'IP Camera', status: 'online', resolution: '1080p', fps: 25, ip: '192.168.1.22' },
  { id: 'CAM-ENTRY-02', name: 'Gate Masuk B', location: 'Entrance · Lane 2', type: 'USB Camera', status: 'online', resolution: '720p', fps: 30, ip: '192.168.1.23' },
  { id: 'CAM-OVERVIEW-01', name: 'Area Overview', location: 'Zone A · Ceiling', type: 'IP Camera', status: 'offline', resolution: '1440p', fps: 0, ip: '192.168.1.24' },
];

export const systemSeed = {
  laptop: {
    hostname: 'PARKIX-CORE-01',
    os: 'Windows 11 Pro 24H2',
    cpuModel: 'Intel Core i7-1260P',
    cores: '12 cores · 16 threads',
    ramTotal: 16,
    ip: '192.168.1.10',
    uptime: '6d 14h 22m',
    mode: 'Simulation',
    nodePort: 4000,
    pythonPort: 8000,
    startedAt: minutesAgo(9480),
  },
  services: [
    { key: 'processing', name: 'Laptop Processing Service', detail: 'Node.js worker · localhost:4000', status: 'online', metric: '12 ms' },
    { key: 'camera', name: 'Camera Connection', detail: '3 of 4 cameras streaming', status: 'online', metric: '1080p' },
    { key: 'ai', name: 'AI Recognition Engine', detail: 'YOLOv8n + EasyOCR · simulation', status: 'processing', metric: '214 ms' },
    { key: 'sensor', name: 'IR Sensor Network', detail: '23 of 24 sensors reporting', status: 'warning', metric: '23 / 24' },
    { key: 'database', name: 'MySQL Database', detail: 'parkix_db · localhost:3306', status: 'online', metric: 'Synced' },
  ],
  ai: {
    yolo: { name: 'YOLOv8n', status: 'Loaded', version: 'YOLOv8n · local', averageMs: 97 },
    ocr: { name: 'EasyOCR', status: 'Loaded', language: 'Indonesian (id)', averageMs: 126 },
    threshold: 85,
    averageConfidence: 94.7,
    processedToday: 186,
    mode: 'Simulation',
  },
  db: {
    engine: 'MySQL 8.0',
    host: 'localhost:3306',
    schema: 'parkix_db',
    status: 'Connected',
    syncStatus: 'In sync',
    lastSync: minutesAgo(1),
    latency: '4 ms',
    tables: 9,
    size: '218 MB',
  },
};

export const systemLogSeed = [
  { id: 'LOG-001', time: minutesAgo(2), level: 'info', source: 'ALPR', message: 'BP 1234 AB verified with 98.4% confidence at Gate Masuk A.' },
  { id: 'LOG-002', time: minutesAgo(8), level: 'info', source: 'Sensor', message: 'IRS-B04 occupancy confirmed. Slot B04 updated to occupied.' },
  { id: 'LOG-003', time: minutesAgo(16), level: 'warning', source: 'Camera', message: 'CAM-OVERVIEW-01 stream unavailable. Reconnection attempt in progress.' },
  { id: 'LOG-004', time: minutesAgo(24), level: 'warning', source: 'ALPR', message: 'Low confidence recognition BP 4455 O? queued for manual review.' },
  { id: 'LOG-005', time: minutesAgo(31), level: 'info', source: 'Database', message: 'Scheduled synchronization completed — 9 tables in sync.' },
  { id: 'LOG-006', time: minutesAgo(42), level: 'error', source: 'Sensor', message: 'IRS-C08 heartbeat missed. Sensor marked offline for inspection.' },
  { id: 'LOG-007', time: minutesAgo(55), level: 'info', source: 'System', message: 'Processing unit health check passed. CPU temperature 54°C.' },
  { id: 'LOG-008', time: minutesAgo(73), level: 'info', source: 'Auth', message: 'Administrator session started from 192.168.1.10.' },
];

export const notificationSeed = [
  { id: 'NTF-01', title: 'Low confidence recognition', description: 'BP 4455 O? needs manual verification at Gate Masuk A.', time: minutesAgo(18), type: 'warning', read: false },
  { id: 'NTF-02', title: 'IR sensor offline', description: 'IRS-C08 has stopped reporting occupancy data.', time: minutesAgo(42), type: 'error', read: false },
  { id: 'NTF-03', title: 'Reservation confirmed', description: 'BP 4567 KL confirmed for slot B03 at 16:30.', time: minutesAgo(190), type: 'success', read: true },
  { id: 'NTF-04', title: 'Database synchronized', description: 'All 9 tables synchronized in 4 ms.', time: minutesAgo(31), type: 'info', read: true },
];

export const settingsSeed = {
  profile: {
    name: 'Administrator',
    email: 'admin@parkix.id',
    phone: '+62 812-3456-7890',
    role: 'Super Administrator',
    site: 'Parkix Parking Hub — Batam',
  },
  alpr: {
    confidenceThreshold: 85,
    autoVerify: true,
    autoOpenGate: true,
    activeCamera: 'CAM-ENTRY-01',
    region: 'ANY',
    workingHoursOnly: false,
  },
  system: {
    siteName: 'Parkix Parking Hub — Batam',
    timezone: 'Asia/Jakarta',
    currency: 'IDR',
    operatingHoursStart: '06:00',
    operatingHoursEnd: '23:00',
    capacity: 24,
    firstHourRate: 5000,
    nextHourRate: 3000,
  },
  notifications: {
    invalidPlate: true,
    sensorOffline: true,
    dailySummary: true,
    email: true,
    desktop: false,
  },
  integrations: {
    apiBaseUrl: 'http://localhost:4000/api',
    aiServiceUrl: 'http://localhost:8000',
    cameraRtsp: 'rtsp://192.168.1.21:554/stream1',
    mysqlHost: 'localhost:3306',
    environment: 'simulation',
  },
};

export const weeklyActivitySeed = [
  { day: 'Mon', incoming: 68, outgoing: 61 },
  { day: 'Tue', incoming: 74, outgoing: 70 },
  { day: 'Wed', incoming: 69, outgoing: 72 },
  { day: 'Thu', incoming: 88, outgoing: 79 },
  { day: 'Fri', incoming: 96, outgoing: 90 },
  { day: 'Sat', incoming: 112, outgoing: 104 },
  { day: 'Sun', incoming: 83, outgoing: 88 },
];

export const monthlyActivitySeed = [
  { month: 'Jul', incoming: 1840, outgoing: 1792 },
  { month: 'Aug', incoming: 1965, outgoing: 1908 },
  { month: 'Sep', incoming: 2104, outgoing: 2051 },
  { month: 'Oct', incoming: 2280, outgoing: 2214 },
  { month: 'Nov', incoming: 2418, outgoing: 2370 },
  { month: 'Dec', incoming: 926, outgoing: 881 },
];

export const hourlyOccupancySeed = [
  { hour: '06', entries: 12, occupancy: 21 },
  { hour: '07', entries: 34, occupancy: 38 },
  { hour: '08', entries: 58, occupancy: 61 },
  { hour: '09', entries: 71, occupancy: 72 },
  { hour: '10', entries: 64, occupancy: 68 },
  { hour: '11', entries: 59, occupancy: 66 },
  { hour: '12', entries: 48, occupancy: 63 },
  { hour: '13', entries: 54, occupancy: 70 },
  { hour: '14', entries: 62, occupancy: 74 },
  { hour: '15', entries: 67, occupancy: 78 },
  { hour: '16', entries: 76, occupancy: 83 },
  { hour: '17', entries: 88, occupancy: 91 },
  { hour: '18', entries: 79, occupancy: 87 },
  { hour: '19', entries: 61, occupancy: 80 },
  { hour: '20', entries: 42, occupancy: 64 },
  { hour: '21', entries: 27, occupancy: 48 },
  { hour: '22', entries: 15, occupancy: 32 },
];

export const demoCredentials = {
  email: 'admin@parkix.id',
  password: 'admin123',
};
