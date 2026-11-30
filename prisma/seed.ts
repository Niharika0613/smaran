// Smaran seed — REAL classic Indian songs (metadata only; audio is procedurally synthesized).
// Audio recordings are copyrighted and cannot be shipped; titles/artists/years are factual metadata.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  await db.patientPreference.deleteMany();
  await db.sessionEvent.deleteMany();
  await db.vitalsSnapshot.deleteMany();
  await db.physicianNote.deleteMany();
  await db.mmseRecord.deleteMany();
  await db.photo.deleteMany();
  await db.milestone.deleteMany();
  await db.track.deleteMany();
  await db.patient.deleteMany();

  // ─── REAL track library (metadata) — classics across 1950–1975 ───────────
  const T = [
    // Hindi film classics (pan-Indian)
    { title: "Awaara Hoon", artist: "Mukesh", year: 1951, tempo: 76, category: "Film", baseFrequency: 220, moodTag: "nostalgic", raga: null },
    { title: "Mera Joota Hai Japani", artist: "Mukesh", year: 1955, tempo: 72, category: "Film", baseFrequency: 196, moodTag: "joyful", raga: null },
    { title: "Pyar Hua Ikrar Hua", artist: "Lata Mangeshkar, Manna Dey", year: 1956, tempo: 64, category: "Film Romance", baseFrequency: 174, moodTag: "serene", raga: null },
    { title: "Jab Pyar Kisi Se Hota Hai", artist: "Mohammed Rafi", year: 1961, tempo: 70, category: "Film", baseFrequency: 220, moodTag: "joyful", raga: null },
    { title: "Chand Si Mehbooba Ho Meri", artist: "Mukesh", year: 1965, tempo: 68, category: "Film", baseFrequency: 185, moodTag: "nostalgic", raga: null },
    { title: "Din Dhal Jaye", artist: "Kishore Kumar", year: 1965, tempo: 58, category: "Film (Guide)", baseFrequency: 164, moodTag: "evening-calm", raga: null },
    { title: "Piya Tose Naina Lage Re", artist: "Lata Mangeshkar", year: 1965, tempo: 66, category: "Film (Guide)", baseFrequency: 174, moodTag: "serene", raga: null },
    { title: "Mere Sapno Ki Rani", artist: "Kishore Kumar", year: 1969, tempo: 78, category: "Film (Aradhana)", baseFrequency: 233, moodTag: "joyful", raga: null },
    { title: "Roop Tera Mastana", artist: "Kishore Kumar", year: 1969, tempo: 60, category: "Film (Aradhana)", baseFrequency: 174, moodTag: "nostalgic", raga: null },
    { title: "Badan Pe Sitare Lapete Hain", artist: "Mohammed Rafi", year: 1969, tempo: 82, category: "Film", baseFrequency: 233, moodTag: "joyful", raga: null },
    { title: "Mera Gaon Mera Desh", artist: "Lata Mangeshkar", year: 1971, tempo: 74, category: "Film", baseFrequency: 196, moodTag: "nostalgic", raga: null },
    { title: "Kahin Door Jab Din Dhal Jaaye", artist: "Mukesh", year: 1971, tempo: 56, category: "Film (Anand)", baseFrequency: 155, moodTag: "evening-calm", raga: null },
    { title: "Zindagi Kaisi Hai Paheli", artist: "Manna Dey", year: 1971, tempo: 60, category: "Film (Anand)", baseFrequency: 164, moodTag: "serene", raga: null },
    { title: "Chingari Koi Bhadke", artist: "Kishore Kumar", year: 1972, tempo: 56, category: "Film (Amar Prem)", baseFrequency: 155, moodTag: "evening-calm", raga: null },
    { title: "Raina Beeti Jaaye", artist: "Lata Mangeshkar", year: 1972, tempo: 54, category: "Film (Amar Prem)", baseFrequency: 146, moodTag: "evening-calm", raga: null },
    { title: "Kora Kagaz Tha Yeh Man Mera", artist: "Kishore Kumar, Lata Mangeshkar", year: 1974, tempo: 62, category: "Film", baseFrequency: 164, moodTag: "nostalgic", raga: null },
    { title: "Dil Aisa Kisi Ne Mera Toda", artist: "Manna Dey", year: 1975, tempo: 64, category: "Film", baseFrequency: 174, moodTag: "nostalgic", raga: null },
    // Bengali / Rabindrasangeet (Dr. Mukherjee era 1950–1960)
    { title: "Purano Sei Diner Kotha", artist: "Hemanta Mukhopadhyay (Rabindrasangeet)", year: 1954, tempo: 66, category: "Rabindrasangeet", baseFrequency: 185, moodTag: "nostalgic", raga: null },
    { title: "Amaro Porano Jaha Chay", artist: "Suchitra Mitra (Rabindrasangeet)", year: 1956, tempo: 60, category: "Rabindrasangeet", baseFrequency: 164, moodTag: "serene", raga: null },
    { title: "Tumi Robe Nirobe", artist: "Hemanta Mukhopadhyay (Rabindrasangeet)", year: 1958, tempo: 58, category: "Rabindrasangeet", baseFrequency: 155, moodTag: "evening-calm", raga: null },
    { title: "Jibono Jabodhano", artist: "Suchitra Mitra (Rabindrasangeet)", year: 1955, tempo: 64, category: "Rabindrasangeet", baseFrequency: 174, moodTag: "devotional", raga: null },
    { title: "Ei Korechhoy Bhalo", artist: "Hemanta Mukhopadhyay", year: 1957, tempo: 62, category: "Bengali Film", baseFrequency: 164, moodTag: "nostalgic", raga: null },
    // Marathi / abhang (Col. Rao era 1963–1973)
    { title: "Indrayani Kathi", artist: "Pandit Bhimsen Joshi (Abhang)", year: 1965, tempo: 72, category: "Devotional (Abhang)", baseFrequency: 196, moodTag: "devotional", raga: null },
    { title: "Teerth Vittala", artist: "Pandit Bhimsen Joshi (Abhang)", year: 1967, tempo: 70, category: "Devotional (Abhang)", baseFrequency: 185, moodTag: "devotional", raga: null },
    { title: "Mala Mhanaat Shyamache", artist: "Lata Mangeshkar (Marathi)", year: 1963, tempo: 68, category: "Marathi", baseFrequency: 185, moodTag: "nostalgic", raga: null },
    // Devotional / classical (cross-era)
    { title: "Raghupati Raghav Raja Ram", artist: "Traditional (chorus)", year: 1960, tempo: 72, category: "Devotional (Bhajan)", baseFrequency: 196, moodTag: "devotional", raga: null },
    { title: "Vaishnav Jan To", artist: "Traditional (chorus)", year: 1960, tempo: 70, category: "Devotional (Bhajan)", baseFrequency: 185, moodTag: "devotional", raga: null },
    { title: "Raga Yaman — Alaap", artist: "Pandit Bhimsen Joshi", year: 1968, tempo: 64, category: "Classical", baseFrequency: 220, moodTag: "serene", raga: "Yaman" },
    { title: "Raga Bhairavi — Thumri", artist: "Ustad Bade Ghulam Ali Khan", year: 1960, tempo: 58, category: "Classical", baseFrequency: 155, moodTag: "evening-calm", raga: "Bhairavi" },
  ];
  const tracks = await Promise.all(T.map((t) => db.track.create({ data: { ...t, durationSec: 900 } })));
  const byTitle = new Map(tracks.map((t) => [t.title, t.id]));
  const pick = (title: string) => byTitle.get(title)!;

  const monthsBack = (m: number) => new Date(Date.now() - m * 30 * 864e5);

  // ─── Patient 1: Col. Ramesh Rao (b.1948 → era 1963–1973) ─────────────────
  const rao = await db.patient.create({ data: {
    name: "Col. Ramesh Rao", birthYear: 1948, hometown: "Pune, Maharashtra",
    culture: "Marathi", diagnosis: "Moderate Alzheimer's", primaryLanguage: "Marathi",
    sundowningWindow: "16:30-19:00", avatarColor: "#b08968",
    onsetYear: 2019, severity: "Moderate", stage: "Middle",
    comorbidities: "Hypertension, mild hearing loss", medications: "Donepezil 5mg",
  }});
  await db.milestone.create({ data: { patientId: rao.id, year: 1965, title: "IMA Parade, Dehradun",
    memoryDescription: "Commissioning parade at the Indian Military Academy. Marched past in olive greens; father flew in from Pune.",
    songTitle: "Jab Pyar Kisi Se Hota Hai", songArtist: "Mohammed Rafi", songYear: 1961,
    photos: { create: [
      { url: "/archival/ima-parade-1965.png", caption: "IMA passing-out parade, Dehradun", year: 1965 },
      { url: "/archival/olive-uniform.png", caption: "Olive greens, first posting", year: 1965 },
    ]}}});
  await db.milestone.create({ data: { patientId: rao.id, year: 1968, title: "First Posting — Kashmir Valley",
    memoryDescription: "Two-year posting near Srinagar. Pine scent, shikara rides on Dal Lake at dusk.",
    songTitle: "Mere Sapno Ki Rani", songArtist: "Kishore Kumar", songYear: 1969,
    photos: { create: [{ url: "/archival/dal-lake-1968.png", caption: "Dal Lake at sunset, Srinagar", year: 1968 }]}}});
  await db.milestone.create({ data: { patientId: rao.id, year: 1970, title: "Shimla Leave",
    memoryDescription: "Summer leave in Shimla. Walked the Mall Road every evening with family.",
    songTitle: "Kahin Door Jab Din Dhal Jaaye", songArtist: "Mukesh", songYear: 1971,
    photos: { create: [{ url: "/archival/shimla-mall-1970.png", caption: "Mall Road, Shimla", year: 1970 }]}}});
  await db.milestone.create({ data: { patientId: rao.id, year: 1972, title: "Wedding, Pune",
    memoryDescription: "Arranged marriage at a Pune temple. She wore a red Paithani; marigold garlands everywhere.",
    songTitle: "Chingari Koi Bhadke", songArtist: "Kishore Kumar", songYear: 1972,
    photos: { create: [{ url: "/archival/pune-wedding-1972.png", caption: "Wedding mandap, Pune", year: 1972 }]}}});
  await Promise.all([
    db.patientPreference.create({ data: { patientId: rao.id, trackId: pick("Mere Sapno Ki Rani"), note: "Hummed on the Kashmir posting" }}),
    db.patientPreference.create({ data: { patientId: rao.id, trackId: pick("Chingari Koi Bhadke"), note: "Their wedding year" }}),
    db.patientPreference.create({ data: { patientId: rao.id, trackId: pick("Indrayani Kathi"), note: "Sunday morning abhang" }}),
    db.patientPreference.create({ data: { patientId: rao.id, trackId: pick("Teerth Vittala") }}),
  ]);
  await Promise.all([
    db.mmseRecord.create({ data: { patientId: rao.id, date: monthsBack(10), score: 22, note: "Baseline post-diagnosis" }}),
    db.mmseRecord.create({ data: { patientId: rao.id, date: monthsBack(7), score: 20, note: "Slight decline, sundowning onset" }}),
    db.mmseRecord.create({ data: { patientId: rao.id, date: monthsBack(5), score: 19, note: "Music therapy initiated" }}),
    db.mmseRecord.create({ data: { patientId: rao.id, date: monthsBack(2), score: 19, note: "Stabilised; iso-principle sessions daily" }}),
    db.mmseRecord.create({ data: { patientId: rao.id, date: monthsBack(0), score: 20, note: "Mild improvement in recall" }}),
  ]);
  await Promise.all([
    db.physicianNote.create({ data: { patientId: rao.id, date: monthsBack(5), author: "Dr. K. Mehta, Neurologist", content: "Evening agitation peaking 17:00. Sedative dose held; begin non-pharmacological reminiscence protocol. Music window 1963–1973." }}),
    db.physicianNote.create({ data: { patientId: rao.id, date: monthsBack(2), author: "Dr. K. Mehta, Neurologist", content: "Caregiver reports reduced pacing during 16:30–19:00. Photo+music anchoring effective. Continue." }}),
  ]);
  await Promise.all([
    db.sessionEvent.create({ data: { patientId: rao.id, trackId: pick("Mere Sapno Ki Rani"), action: "complete", weight: 2, durationSec: 780 }}),
    db.sessionEvent.create({ data: { patientId: rao.id, trackId: pick("Mere Sapno Ki Rani"), action: "zoom", weight: 3 }}),
    db.sessionEvent.create({ data: { patientId: rao.id, trackId: pick("Kahin Door Jab Din Dhal Jaaye"), action: "complete", weight: 2, durationSec: 900 }}),
    db.sessionEvent.create({ data: { patientId: rao.id, trackId: pick("Indrayani Kathi"), action: "complete", weight: 2 }}),
    db.sessionEvent.create({ data: { patientId: rao.id, trackId: pick("Chingari Koi Bhadke"), action: "skip", weight: -1 }}),
  ]);
  await Promise.all([
    db.vitalsSnapshot.create({ data: { patientId: rao.id, timestamp: monthsBack(1), heartRate: 108, spo2: 95, stressIndex: 78, state: "agitation", note: "Pre-session, sundowning spike" }}),
    db.vitalsSnapshot.create({ data: { patientId: rao.id, timestamp: monthsBack(1), heartRate: 74, spo2: 97, stressIndex: 40, state: "baseline", note: "Mid-session" }}),
    db.vitalsSnapshot.create({ data: { patientId: rao.id, timestamp: monthsBack(1), heartRate: 62, spo2: 98, stressIndex: 18, state: "deep-relaxation", note: "Post iso-principle deceleration" }}),
  ]);

  // ─── Patient 2: Nirmala Sharma (b.1942 → era 1957–1967) ─────────────────
  const nirmala = await db.patient.create({ data: {
    name: "Nirmala Sharma", birthYear: 1942, hometown: "Varanasi, Uttar Pradesh",
    culture: "Hindustani", diagnosis: "Mild-Moderate Vascular Dementia", primaryLanguage: "Hindi",
    sundowningWindow: "17:00-19:30", avatarColor: "#a45c3a",
    onsetYear: 2020, severity: "Mild-Moderate", stage: "Early-Middle",
    comorbidities: "Type 2 diabetes, hypertension", medications: "Memantine 5mg, Metformin",
  }});
  await db.milestone.create({ data: { patientId: nirmala.id, year: 1960, title: "Wedding by the Ganges",
    memoryDescription: "Married at a ghatside ceremony in Varanasi. Conch shells, marigold, monsoon rain.",
    songTitle: "Pyar Hua Ikrar Hua", songArtist: "Lata Mangeshkar, Manna Dey", songYear: 1956,
    photos: { create: [{ url: "/archival/varanasi-ghat-1960.png", caption: "Ghatside wedding, Varanasi", year: 1960 }]}}});
  await db.milestone.create({ data: { patientId: nirmala.id, year: 1963, title: "First Daughter Born",
    memoryDescription: "Eldest daughter born in the family home. Lullabies every night on the terrace.",
    songTitle: "Piya Tose Naina Lage Re", songArtist: "Lata Mangeshkar", songYear: 1965,
    photos: { create: [{ url: "/archival/terrace-lullaby-1963.png", caption: "Terrace cradle, Varanasi", year: 1963 }]}}});
  await db.milestone.create({ data: { patientId: nirmala.id, year: 1965, title: "Evening Aarti at Dashashwamedh",
    memoryDescription: "Every evening the family walked to Dashashwamedh Ghat for Ganga aarti. Bells, lamps, river wind.",
    songTitle: "Vaishnav Jan To", songArtist: "Traditional (chorus)", songYear: 1960,
    photos: { create: [{ url: "/archival/ganga-aarti-1965.png", caption: "Ganga aarti, Dashashwamedh", year: 1965 }]}}});
  await Promise.all([
    db.patientPreference.create({ data: { patientId: nirmala.id, trackId: pick("Pyar Hua Ikrar Hua"), note: "Wedding song" }}),
    db.patientPreference.create({ data: { patientId: nirmala.id, trackId: pick("Piya Tose Naina Lage Re"), note: "Sang to her daughter" }}),
    db.patientPreference.create({ data: { patientId: nirmala.id, trackId: pick("Vaishnav Jan To") }}),
    db.patientPreference.create({ data: { patientId: nirmala.id, trackId: pick("Raghupati Raghav Raja Ram") }}),
  ]);
  await Promise.all([
    db.mmseRecord.create({ data: { patientId: nirmala.id, date: monthsBack(9), score: 24, note: "Early vascular changes" }}),
    db.mmseRecord.create({ data: { patientId: nirmala.id, date: monthsBack(6), score: 22, note: "Word-finding difficulty" }}),
    db.mmseRecord.create({ data: { patientId: nirmala.id, date: monthsBack(3), score: 21, note: "Music + photo therapy started" }}),
    db.mmseRecord.create({ data: { patientId: nirmala.id, date: monthsBack(0), score: 22, note: "Recall steadied" }}),
  ]);
  await db.physicianNote.create({ data: { patientId: nirmala.id, date: monthsBack(3), author: "Dr. S. Iyer, Geriatrician", content: "Vascular dementia, mild-moderate. Sundowning 17:00–19:30. Hindi devotional + film window 1957–1967. Varanasi photos anchored." }});
  await Promise.all([
    db.sessionEvent.create({ data: { patientId: nirmala.id, trackId: pick("Pyar Hua Ikrar Hua"), action: "complete", weight: 2, durationSec: 840 }}),
    db.sessionEvent.create({ data: { patientId: nirmala.id, trackId: pick("Pyar Hua Ikrar Hua"), action: "zoom", weight: 3 }}),
    db.sessionEvent.create({ data: { patientId: nirmala.id, trackId: pick("Vaishnav Jan To"), action: "complete", weight: 2 }}),
    db.sessionEvent.create({ data: { patientId: nirmala.id, trackId: pick("Raina Beeti Jaaye"), action: "skip", weight: -1 }}),
  ]);
  await Promise.all([
    db.vitalsSnapshot.create({ data: { patientId: nirmala.id, timestamp: monthsBack(1), heartRate: 96, spo2: 96, stressIndex: 68, state: "agitation", note: "Restlessness at dusk" }}),
    db.vitalsSnapshot.create({ data: { patientId: nirmala.id, timestamp: monthsBack(1), heartRate: 72, spo2: 98, stressIndex: 38, state: "baseline", note: "Settled mid-session" }}),
    db.vitalsSnapshot.create({ data: { patientId: nirmala.id, timestamp: monthsBack(1), heartRate: 64, spo2: 99, stressIndex: 20, state: "deep-relaxation", note: "Post-session calm" }}),
  ]);

  // ─── Patient 3: Dr. Anil Mukherjee (b.1935 → era 1950–1960) ─────────────
  const anil = await db.patient.create({ data: {
    name: "Dr. Anil Mukherjee", birthYear: 1935, hometown: "Kolkata, West Bengal",
    culture: "Bengali", diagnosis: "Moderate Alzheimer's", primaryLanguage: "Bengali",
    sundowningWindow: "16:00-18:30", avatarColor: "#7d5a3a",
    onsetYear: 2018, severity: "Moderate", stage: "Middle",
    comorbidities: "Arthritis, BPH", medications: "Rivastigmine patch",
  }});
  await db.milestone.create({ data: { patientId: anil.id, year: 1953, title: "Presidency College",
    memoryDescription: "Studied at Presidency College, Kolkata. Adda at Coffee House every evening.",
    songTitle: "Purano Sei Diner Kotha", songArtist: "Hemanta Mukhopadhyay (Rabindrasangeet)", songYear: 1954,
    photos: { create: [{ url: "/archival/coffee-house-1953.png", caption: "Coffee House adda, College Street", year: 1953 }]}}});
  await db.milestone.create({ data: { patientId: anil.id, year: 1955, title: "Medical College Graduation",
    memoryDescription: "Graduated from Medical College, Kolkata. Took the Hippocratic oath in a hall of black coats.",
    songTitle: "Jibono Jabodhano", songArtist: "Suchitra Mitra (Rabindrasangeet)", songYear: 1955,
    photos: { create: [{ url: "/archival/medical-grad-1955.png", caption: "Medical graduation, Kolkata", year: 1955 }]}}});
  await db.milestone.create({ data: { patientId: anil.id, year: 1958, title: "Marriage in North Kolkata",
    memoryDescription: "Married in a north Kolkata house. She sang Rabindrasangeet; shiuli flowers in the courtyard.",
    songTitle: "Tumi Robe Nirobe", songArtist: "Hemanta Mukhopadhyay (Rabindrasangeet)", songYear: 1958,
    photos: { create: [{ url: "/archival/kolkata-wedding-1958.png", caption: "Courtyard wedding, north Kolkata", year: 1958 }]}}});
  await Promise.all([
    db.patientPreference.create({ data: { patientId: anil.id, trackId: pick("Purano Sei Diner Kotha"), note: "Coffee House days" }}),
    db.patientPreference.create({ data: { patientId: anil.id, trackId: pick("Tumi Robe Nirobe"), note: "She sang this at the wedding" }}),
    db.patientPreference.create({ data: { patientId: anil.id, trackId: pick("Jibono Jabodhano") }}),
    db.patientPreference.create({ data: { patientId: anil.id, trackId: pick("Amaro Porano Jaha Chay") }}),
  ]);
  await Promise.all([
    db.mmseRecord.create({ data: { patientId: anil.id, date: monthsBack(11), score: 20, note: "Moderate stage" }}),
    db.mmseRecord.create({ data: { patientId: anil.id, date: monthsBack(8), score: 18, note: "Names of colleagues fading" }}),
    db.mmseRecord.create({ data: { patientId: anil.id, date: monthsBack(5), score: 17, note: "Began reminiscence therapy" }}),
    db.mmseRecord.create({ data: { patientId: anil.id, date: monthsBack(2), score: 18, note: "Bengali songs + Presidency photos" }}),
    db.mmseRecord.create({ data: { patientId: anil.id, date: monthsBack(0), score: 18, note: "Stable; recall of 1950s intact" }}),
  ]);
  await db.physicianNote.create({ data: { patientId: anil.id, date: monthsBack(5), author: "Dr. R. Banerjee, Neurologist", content: "Moderate Alzheimer's. Strong musical-memory preservation. Era 1950–1960, Bengali Rabindrasangeet. Coffee House & Presidency photos anchored." }});
  await Promise.all([
    db.sessionEvent.create({ data: { patientId: anil.id, trackId: pick("Purano Sei Diner Kotha"), action: "complete", weight: 2, durationSec: 900 }}),
    db.sessionEvent.create({ data: { patientId: anil.id, trackId: pick("Purano Sei Diner Kotha"), action: "replay", weight: 2 }}),
    db.sessionEvent.create({ data: { patientId: anil.id, trackId: pick("Tumi Robe Nirobe"), action: "complete", weight: 2 }}),
    db.sessionEvent.create({ data: { patientId: anil.id, trackId: pick("Tumi Robe Nirobe"), action: "zoom", weight: 3 }}),
    db.sessionEvent.create({ data: { patientId: anil.id, trackId: pick("Raga Bhairavi — Thumri"), action: "skip", weight: -1 }}),
  ]);
  await Promise.all([
    db.vitalsSnapshot.create({ data: { patientId: anil.id, timestamp: monthsBack(1), heartRate: 102, spo2: 95, stressIndex: 72, state: "agitation", note: "Pacing before session" }}),
    db.vitalsSnapshot.create({ data: { patientId: anil.id, timestamp: monthsBack(1), heartRate: 76, spo2: 97, stressIndex: 42, state: "baseline", note: "Mid-session" }}),
    db.vitalsSnapshot.create({ data: { patientId: anil.id, timestamp: monthsBack(1), heartRate: 60, spo2: 98, stressIndex: 16, state: "deep-relaxation", note: "Deceleration complete" }}),
  ]);

  console.log(`Seeded Smaran: ${3} patients, ${tracks.length} real tracks.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
