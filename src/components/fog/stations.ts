/** Bundled major Indian Railways stations — autocomplete with zero API quota. */
export interface StationOption {
  code: string;
  name: string;
}

const RAW: Array<[string, string]> = [
  ['NDLS', 'New Delhi'], ['DLI', 'Delhi Jn'], ['NZM', 'Hazrat Nizamuddin'], ['ANVT', 'Anand Vihar Terminal'],
  ['AGC', 'Agra Cantt'], ['MTJ', 'Mathura Jn'], ['GWL', 'Gwalior Jn'], ['VGLJ', 'Jhansi Jn (Virangana Lakshmibai)'],
  ['BINA', 'Bina Jn'], ['BPL', 'Bhopal Jn'], ['RKMP', 'Rani Kamalapati'], ['ET', 'Itarsi Jn'],
  ['CNB', 'Kanpur Central'], ['LKO', 'Lucknow Jn'], ['LJN', 'Lucknow (Charbagh)'], ['BSB', 'Varanasi Jn'],
  ['DDU', 'Pt Deen Dayal Upadhyaya Jn'], ['PNBE', 'Patna Jn'], ['GAYA', 'Gaya Jn'], ['HWH', 'Howrah Jn'],
  ['SDAH', 'Sealdah'], ['KOAA', 'Kolkata'], ['NJP', 'New Jalpaiguri'], ['GHY', 'Guwahati'],
  ['CSMT', 'Mumbai CSMT'], ['LTT', 'Lokmanya Tilak Terminus'], ['MMCT', 'Mumbai Central'], ['BDTS', 'Bandra Terminus'],
  ['PUNE', 'Pune Jn'], ['NGP', 'Nagpur Jn'], ['ADI', 'Ahmedabad Jn'], ['ST', 'Surat'],
  ['BRC', 'Vadodara Jn'], ['RTM', 'Ratlam Jn'], ['INDB', 'Indore Jn'], ['UJN', 'Ujjain Jn'],
  ['JP', 'Jaipur Jn'], ['AII', 'Ajmer Jn'], ['JU', 'Jodhpur Jn'], ['BKN', 'Bikaner Jn'],
  ['UDZ', 'Udaipur City'], ['KOTA', 'Kota Jn'], ['SWM', 'Sawai Madhopur'], ['ALJN', 'Aligarh Jn'],
  ['TDL', 'Tundla Jn'], ['ALD', 'Prayagraj Jn'], ['PRYJ', 'Prayagraj Jn'], ['JBP', 'Jabalpur'],
  ['KTE', 'Katni Jn'], ['STA', 'Satna'], ['BSP', 'Bilaspur Jn'], ['R', 'Raipur Jn'],
  ['DURG', 'Durg Jn'], ['G', 'Gondia Jn'], ['BPQ', 'Balharshah'], ['WL', 'Warangal'],
  ['SC', 'Secunderabad Jn'], ['HYB', 'Hyderabad Deccan'], ['KCG', 'Kacheguda'], ['BZA', 'Vijayawada Jn'],
  ['GNT', 'Guntur Jn'], ['NLR', 'Nellore'], ['MAS', 'Chennai Central'], ['MS', 'Chennai Egmore'],
  ['TBM', 'Tambaram'], ['CBE', 'Coimbatore Jn'], ['MDU', 'Madurai Jn'], ['TPJ', 'Tiruchchirappalli Jn'],
  ['ERS', 'Ernakulam Jn'], ['TVC', 'Thiruvananthapuram Central'], ['CLT', 'Kozhikode'], ['MAJN', 'Mangaluru Jn'],
  ['SBC', 'KSR Bengaluru City'], ['YPR', 'Yesvantpur Jn'], ['SMVB', 'SMVT Bengaluru'], ['KJM', 'Krishnarajapuram'],
  ['MYS', 'Mysuru Jn'], ['UBL', 'Hubballi Jn'], ['DWR', 'Dharwad'], ['BGM', 'Belagavi'],
  ['GTL', 'Guntakal Jn'], ['RU', 'Renigunta Jn'], ['TPTY', 'Tirupati'], ['VSKP', 'Visakhapatnam Jn'],
  ['BBS', 'Bhubaneswar'], ['CTC', 'Cuttack Jn'], ['KGP', 'Kharagpur Jn'], ['TATA', 'Tatanagar Jn'],
  ['ROU', 'Rourkela Jn'], ['DHN', 'Dhanbad Jn'], ['ASN', 'Asansol Jn'], ['MLDT', 'Malda Town'],
  ['UMB', 'Ambala Cantt'], ['CDG', 'Chandigarh'], ['LDH', 'Ludhiana Jn'], ['ASR', 'Amritsar Jn'],
  ['JAT', 'Jammu Tawi'], ['SVDK', 'Shri Mata Vaishno Devi Katra'], ['DDN', 'Dehradun'], ['HW', 'Haridwar Jn'],
  ['MB', 'Moradabad Jn'], ['BE', 'Bareilly Jn'], ['GKP', 'Gorakhpur Jn'], ['CPR', 'Chhapra Jn'],
  ['BJU', 'Barauni Jn'], ['MFP', 'Muzaffarpur Jn'], ['DBG', 'Darbhanga Jn'], ['SPJ', 'Samastipur Jn'],
  ['KIR', 'Katihar Jn'], ['RNC', 'Ranchi Jn'], ['Hatia', 'Hatia'], ['HTE', 'Hatia'],
  ['SUR', 'Solapur Jn'], ['MRJ', 'Miraj Jn'], ['KOP', 'Kolhapur'], ['NK', 'Nashik Road'],
  ['MMR', 'Manmad Jn'], ['BSL', 'Bhusaval Jn'], ['KNW', 'Khandwa Jn'], ['AK', 'Akola Jn'],
  ['WR', 'Wardha Jn'], ['CD', 'Chandrapur'], ['SKZR', 'Sirpur Kaghaznagar'], ['KZJ', 'Kazipet Jn'],
  ['OGL', 'Ongole'], ['GDR', 'Gudur Jn'], ['KPD', 'Katpadi Jn'], ['JTJ', 'Jolarpettai Jn'],
  ['SA', 'Salem Jn'], ['ED', 'Erode Jn'], ['PGT', 'Palakkad Jn'], ['TCR', 'Thrissur'],
  ['KCVL', 'Kochuveli'], ['NCJ', 'Nagercoil Jn'], ['TEN', 'Tirunelveli Jn'], ['PDY', 'Puducherry'],
  ['AWY', 'Aluva'], ['QLN', 'Kollam Jn'], ['ALLP', 'Alappuzha'], ['CAN', 'Kannur'],
  ['MAQ', 'Mangaluru Central'], ['UD', 'Udupi'], ['KRMI', 'Karmali'], ['MAO', 'Madgaon Jn'],
  ['VSG', 'Vasco da Gama'], ['RN', 'Ratnagiri'], ['PNVL', 'Panvel'], ['TNA', 'Thane'],
  ['KYN', 'Kalyan Jn'], ['LNL', 'Lonavala'], ['DD', 'Daund Jn'], ['ANG', 'Ahmednagar'],
  ['AWB', 'Aurangabad (Chhatrapati Sambhajinagar)'], ['NED', 'Nanded'], ['PAU', 'Purna Jn'],
  ['LUR', 'Latur'], ['BID', 'Bidar'], ['GR', 'Gulbarga (Kalaburagi)'], ['SUR', 'Solapur Jn'],
  ['BAY', 'Ballari Jn'], ['HPT', 'Hosapete Jn'], ['GDG', 'Gadag Jn'], ['BJP', 'Bijapur (Vijayapura)'],
  ['RC', 'Raichur Jn'], ['ASK', 'Arsikere Jn'], ['DVG', 'Davangere'], ['HAS', 'Hassan Jn'],
  ['SKLR', 'Sakleshpur'], ['BWT', 'Bangarapet Jn'], ['KPN', 'Kuppam'], ['JTJ', 'Jolarpettai Jn'],
  ['AJJ', 'Arakkonam Jn'], ['PER', 'Perambur'], ['TRL', 'Tiruvallur'], ['CJ', 'Kanchipuram'],
  ['VM', 'Villupuram Jn'], ['PDY', 'Puducherry'], ['MV', 'Mayiladuthurai Jn'], ['TJ', 'Thanjavur Jn'],
  ['KKDI', 'Karaikkudi Jn'], ['RMM', 'Rameswaram'], ['VPT', 'Virudhunagar Jn'], ['TN', 'Thoothukudi'],
  ['CAPE', 'Kanniyakumari'], ['SRT', 'Satur'], ['CVP', 'Kovilpatti'], ['MEJ', 'Vanchi Maniyachchi Jn']
];

const seen = new Set<string>();
export const STATIONS: StationOption[] = RAW.filter(([code]) => {
  const c = code.toUpperCase();
  if (seen.has(c) || !/^[A-Z]{1,5}$/.test(c)) return false;
  seen.add(c);
  return true;
}).map(([code, name]) => ({ code: code.toUpperCase(), name }));

/** Approximate station coordinates for real-map fallback when live stops lack lat/lng. */
export const STATION_COORDS: Record<string, [number, number]> = {
  NDLS: [28.6429, 77.2191], DLI: [28.6612, 77.2273], NZM: [28.5889, 77.2546], ANVT: [28.6469, 77.3159],
  AGC: [27.1578, 77.9896], MTJ: [27.48, 77.673], GWL: [26.2166, 78.1824], VGLJ: [25.4484, 78.5542],
  BINA: [24.1711, 78.1833], BPL: [23.267, 77.4133], RKMP: [23.2223, 77.4397], ET: [22.6307, 77.9814],
  CNB: [26.4539, 80.3511], LKO: [26.8317, 80.9191], LJN: [26.8317, 80.9191], BSB: [25.3269, 82.9856],
  DDU: [25.2834, 83.1199], PNBE: [25.6022, 85.1376], GAYA: [24.8036, 84.9994], HWH: [22.5839, 88.3426],
  SDAH: [22.5675, 88.3709], KOAA: [22.5966, 88.3762], NJP: [26.6823, 88.4427], GHY: [26.1822, 91.7506],
  CSMT: [18.9398, 72.8355], LTT: [19.0657, 72.8919], MMCT: [18.9696, 72.8194], BDTS: [19.0544, 72.8402],
  PUNE: [18.5289, 73.8744], NGP: [21.1519, 79.0882], ADI: [23.0258, 72.6019], ST: [21.2049, 72.8405],
  BRC: [22.3106, 73.1812], RTM: [23.3404, 75.0383], INDB: [22.7179, 75.8676], UJN: [23.1772, 75.7852],
  JP: [26.9196, 75.7873], AII: [26.4563, 74.6428], JU: [26.2846, 73.0243], BKN: [28.0177, 73.3167],
  UDZ: [24.5679, 73.6995], KOTA: [25.2233, 75.8807], SWM: [26.0186, 76.3555], ALJN: [27.8842, 78.0768],
  TDL: [27.2097, 78.2327], ALD: [25.4445, 81.8267], PRYJ: [25.4445, 81.8267], JBP: [23.1779, 79.9326],
  KTE: [23.8362, 80.4027], STA: [24.5726, 80.8324], BSP: [22.0555, 82.1513], R: [21.2562, 81.6297],
  DURG: [21.1926, 81.2839], SC: [17.4339, 78.5016], HYB: [17.3924, 78.4691], KCG: [17.3894, 78.4913],
  BZA: [16.5183, 80.6197], GNT: [16.3008, 80.4469], MAS: [13.0827, 80.2755], MS: [13.0732, 80.2619],
  CBE: [10.9959, 76.9674], MDU: [9.9195, 78.1108], TPJ: [10.7944, 78.6856], ERS: [9.9816, 76.2999],
  TVC: [8.4875, 76.9525], CLT: [11.2529, 75.7805], SBC: [12.9781, 77.5696], YPR: [13.0238, 77.5509],
  SMVB: [13.0455, 77.6257], KJM: [13.0003, 77.6755], MYS: [12.3176, 76.6447], UBL: [15.3439, 75.1499],
  GTL: [15.1735, 77.3639], TPTY: [13.6288, 79.4192], VSKP: [17.7231, 83.2985], BBS: [20.2669, 85.8438],
  KGP: [22.3404, 87.322], TATA: [22.7688, 86.2005], RNC: [23.3528, 85.335], UMB: [30.3378, 76.8512],
  CDG: [30.7027, 76.8227], LDH: [30.9144, 75.8543], ASR: [31.6332, 74.8682], JAT: [32.7047, 74.8804],
  DDN: [30.3155, 78.0337], HW: [29.9469, 78.1553], MB: [28.8312, 78.7735], GKP: [26.7596, 83.3812],
  SUR: [17.6589, 75.9044], NK: [19.9975, 73.8418], MMR: [20.2536, 74.4337], BSL: [21.0478, 75.7856],
  MAO: [15.2746, 73.9796], PNVEL: [18.9894, 73.1196], PNVL: [18.9894, 73.1196], TNA: [19.186, 72.9759],
  KYN: [19.2359, 73.1306], LNL: [18.7546, 73.4019], NED: [19.1708, 77.3119], BWT: [12.9663, 78.1784],
  JTJ: [12.5702, 78.5685], KPD: [12.9368, 79.1326], SA: [11.6643, 78.146], ED: [11.3315, 77.7243],
  PGT: [10.7867, 76.6548], QLN: [8.8882, 76.592], MAQ: [12.8698, 74.8431], CAN: [11.8738, 75.3708]
};

export function stationCoords(code: string): [number, number] | undefined {
  return STATION_COORDS[code.trim().toUpperCase()];
}

export function stationName(code: string): string | undefined {
  return STATIONS.find((s) => s.code === code.trim().toUpperCase())?.name;
}

/** Accept a code, a name, or "CODE — Name" and resolve to a station code. */
export function resolveStationCode(input: string): string {
  const raw = input.trim();
  if (!raw) return '';
  const dash = raw.split(/[—–-]/)[0].trim().toUpperCase();
  if (/^[A-Z]{1,5}$/.test(dash) && STATIONS.some((s) => s.code === dash)) return dash;
  const lower = raw.toLowerCase();
  const exact = STATIONS.find((s) => s.name.toLowerCase() === lower);
  if (exact) return exact.code;
  const starts = STATIONS.find((s) => s.name.toLowerCase().startsWith(lower));
  if (starts) return starts.code;
  const contains = STATIONS.find((s) => s.name.toLowerCase().includes(lower));
  if (contains) return contains.code;
  return raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
}

export function searchStations(query: string, limit = 8): StationOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return STATIONS.slice(0, limit);
  const scored = STATIONS.map((s) => {
    const code = s.code.toLowerCase();
    const name = s.name.toLowerCase();
    let score = -1;
    if (code === q) score = 0;
    else if (code.startsWith(q)) score = 1;
    else if (name.startsWith(q)) score = 2;
    else if (name.includes(q)) score = 3;
    else if (code.includes(q)) score = 4;
    return { s, score };
  }).filter((x) => x.score >= 0);
  scored.sort((a, b) => a.score - b.score || a.s.name.localeCompare(b.s.name));
  return scored.slice(0, limit).map((x) => x.s);
}
