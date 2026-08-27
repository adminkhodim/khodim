export interface TahfidzRecord {
  id: string;
  santriId: string;
  santriName: string;
  nis: string;
  date: string;
  juz: number;
  surah: string;
  verseRange: string;
  type: "Ziyadah" | "Murajaah";
  status: "Lancar" | "Ulang";
  notes?: string;
  muhafiz: string;
}

export interface TahfidzProgress {
  santriId: string;
  santriName: string;
  nis: string;
  class: string;
  room: string;
  halaqah: string;
  muhafiz: string;
  currentJuz: number;
  currentSurah: string;
  currentVerseRange: string;
  status: "Ziyadah" | "Murajaah";
  totalJuzMemorized: number; // 0-30
  lastSetoranDate: string;
}

export interface TahfidzStats {
  khatamBulanIni: number;
  rataRataHafalanBaru: number; // lines/day or verses/day, let's keep it as 5 baris/hari
  totalHafalanTerkumpul: number; // sum of totalJuzMemorized or simulated number
}

// Predefined list of Halaqah and Muhafiz
export const halaqahList = [
  "Halaqah Abu Bakar",
  "Halaqah Umar bin Khattab",
  "Halaqah Utsman bin Affan",
  "Halaqah Ali bin Abi Thalib",
  "Halaqah Khalid bin Walid"
];

export const muhafizList = [
  "Ustadz Ahmad Fauzan",
  "Ustadz Hamzah Fansuri",
  "Ustadz Abdul Somad",
  "Ustadz Adi Hidayat",
  "Ustadz Salim A. Fillah"
];

// Helper surah list for mock
const surahList = [
  "Al-Baqarah", "Ali 'Imran", "An-Nisa'", "Al-Ma'idah", "Al-An'am",
  "Al-A'raf", "Al-Anfal", "At-Tawbah", "Yunus", "Hud",
  "Yusuf", "Ar-Ra'd", "Ibrahim", "Al-Hijr", "An-Nahl",
  "Al-Isra'", "Al-Kahf", "Maryam", "Ta-Ha", "Al-Anbiya'",
  "Al-Hajj", "Al-Mu'minun", "An-Nur", "Al-Furqan", "Ash-Shu'ara'",
  "An-Naml", "Al-Qasas", "Al-Ankabut", "Ar-Rum", "Luqman",
  "As-Sajdah", "Al-Ahzab", "Saba'", "Fatir", "Ya-Sin"
];

// Seed initial progress for the 45 santri (matching the SNT-1000 to SNT-1044 IDs)
const mockTahfidzProgress: Map<string, TahfidzProgress> = new Map();
const mockTahfidzHistory: TahfidzRecord[] = [];

// Populate initial data
const initMockData = () => {
  // Ahmad Fauzi (SNT-1000)
  mockTahfidzProgress.set("SNT-1000", {
    santriId: "SNT-1000",
    santriName: "Ahmad Fauzi",
    nis: "100000",
    class: "10 IPA",
    room: "Asrama Umar",
    halaqah: halaqahList[0],
    muhafiz: muhafizList[0],
    currentJuz: 5,
    currentSurah: "Al-Ma'idah",
    currentVerseRange: "Hal 108",
    status: "Ziyadah",
    totalJuzMemorized: 5,
    lastSetoranDate: "2026-08-27T08:30:00+07:00"
  });

  mockTahfidzHistory.push({
    id: "REC-001",
    santriId: "SNT-1000",
    santriName: "Ahmad Fauzi",
    nis: "100000",
    date: "2026-08-27T08:30:00+07:00",
    juz: 5,
    surah: "Al-Ma'idah",
    verseRange: "1-10",
    type: "Ziyadah",
    status: "Lancar",
    muhafiz: muhafizList[0],
    notes: "Makhraj huruf jim dan qaf sudah bagus."
  });

  // Budi Santoso (SNT-1001)
  mockTahfidzProgress.set("SNT-1001", {
    santriId: "SNT-1001",
    santriName: "Budi Santoso",
    nis: "100001",
    class: "11 IPS",
    room: "Asrama Abu Bakar",
    halaqah: halaqahList[1],
    muhafiz: muhafizList[1],
    currentJuz: 29,
    currentSurah: "Al-Mulk",
    currentVerseRange: "Hal 562",
    status: "Murajaah",
    totalJuzMemorized: 29,
    lastSetoranDate: "2026-08-26T09:15:00+07:00"
  });

  mockTahfidzHistory.push({
    id: "REC-002",
    santriId: "SNT-1001",
    santriName: "Budi Santoso",
    nis: "100001",
    date: "2026-08-26T09:15:00+07:00",
    juz: 29,
    surah: "Al-Mulk",
    verseRange: "1-30",
    type: "Murajaah",
    status: "Lancar",
    muhafiz: muhafizList[1],
    notes: "Hafalan lancar, terus pertahankan."
  });

  // Generate other 43 dummy santri
  for (let i = 2; i < 45; i++) {
    const id = `SNT-${1000 + i}`;
    const nis = `100${i.toString().padStart(3, "0")}`;
    const name = `Santri Dummy ${i + 1}`;
    const hIdx = i % halaqahList.length;
    const mIdx = i % muhafizList.length;
    const juz = (i % 28) + 1; // 1 to 28 juz
    const surah = surahList[i % surahList.length];
    
    mockTahfidzProgress.set(id, {
      santriId: id,
      santriName: name,
      nis,
      class: i % 2 === 0 ? "10 IPA" : "11 IPS",
      room: i % 3 === 0 ? "Asrama Umar" : "Asrama Abu Bakar",
      halaqah: halaqahList[hIdx],
      muhafiz: muhafizList[mIdx],
      currentJuz: juz,
      currentSurah: surah,
      currentVerseRange: `Hal ${10 + (i * 12)}`,
      status: i % 4 === 0 ? "Murajaah" : "Ziyadah",
      totalJuzMemorized: juz,
      lastSetoranDate: `2026-08-${(27 - (i % 5)).toString().padStart(2, "0")}T09:00:00+07:00`
    });

    // Seed some history for each
    mockTahfidzHistory.push({
      id: `REC-${100 + i}`,
      santriId: id,
      santriName: name,
      nis,
      date: `2026-08-${(27 - (i % 5)).toString().padStart(2, "0")}T09:00:00+07:00`,
      juz,
      surah,
      verseRange: "1-15",
      type: i % 4 === 0 ? "Murajaah" : "Ziyadah",
      status: i % 7 === 0 ? "Ulang" : "Lancar",
      muhafiz: muhafizList[mIdx],
      notes: i % 7 === 0 ? "Perlu diulang bagian tengah surah." : "Lancar jaya."
    });
    
    // Seed an older history record
    mockTahfidzHistory.push({
      id: `REC-${200 + i}`,
      santriId: id,
      santriName: name,
      nis,
      date: `2026-08-${(20 - (i % 5)).toString().padStart(2, "0")}T09:10:00+07:00`,
      juz: Math.max(1, juz - 1),
      surah: surahList[(i - 1 + surahList.length) % surahList.length],
      verseRange: "15-30",
      type: "Ziyadah",
      status: "Lancar",
      muhafiz: muhafizList[mIdx],
      notes: "Cukup baik."
    });
  }
};

initMockData();

export class TahfidzService {
  async getTahfidzList(
    page: number = 1,
    limit: number = 10,
    search: string = "",
    halaqahFilter: string = "All",
    muhafizFilter: string = "All"
  ): Promise<{ data: TahfidzProgress[]; total: number; totalPages: number }> {
    return new Promise((resolve) => {
      setTimeout(() => {
        let filtered = Array.from(mockTahfidzProgress.values());

        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter(
            (item) =>
              item.santriName.toLowerCase().includes(s) ||
              item.nis.includes(s) ||
              item.santriId.toLowerCase().includes(s)
          );
        }

        if (halaqahFilter !== "All") {
          filtered = filtered.filter((item) => item.halaqah === halaqahFilter);
        }

        if (muhafizFilter !== "All") {
          filtered = filtered.filter((item) => item.muhafiz === muhafizFilter);
        }

        const total = filtered.length;
        const totalPages = Math.ceil(total / limit);
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const data = filtered.slice(startIndex, endIndex);

        resolve({
          data,
          total,
          totalPages
        });
      }, 300);
    });
  }

  async getTahfidzHistory(santriId: string): Promise<TahfidzRecord[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const history = mockTahfidzHistory
          .filter((rec) => rec.santriId === santriId)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        resolve(history);
      }, 200);
    });
  }

  async getTahfidzStats(): Promise<TahfidzStats> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const progressList = Array.from(mockTahfidzProgress.values());
        // Sum total juz memorized across all santri
        const totalJuz = progressList.reduce((acc, curr) => acc + curr.totalJuzMemorized, 0);
        // Khatam bulan ini (simulated/dummy count, let's say anyone with totalJuz == 30, plus a few others)
        const khatamCount = progressList.filter((item) => item.totalJuzMemorized === 30).length + 15;

        resolve({
          khatamBulanIni: khatamCount,
          rataRataHafalanBaru: 5, // 5 Baris/Hari
          totalHafalanTerkumpul: totalJuz
        });
      }, 200);
    });
  }

  async addTahfidzRecord(
    record: Omit<TahfidzRecord, "id" | "date" | "santriName" | "nis">
  ): Promise<TahfidzRecord> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const progress = mockTahfidzProgress.get(record.santriId);
        if (!progress) {
          reject(new Error("Santri tidak ditemukan"));
          return;
        }

        const newRecord: TahfidzRecord = {
          ...record,
          id: `REC-${Date.now()}`,
          date: new Date().toISOString(),
          santriName: progress.santriName,
          nis: progress.nis
        };

        // Add to history
        mockTahfidzHistory.push(newRecord);

        // Update progress of the santri
        const updatedProgress: TahfidzProgress = {
          ...progress,
          currentJuz: record.juz,
          currentSurah: record.surah,
          currentVerseRange: `Ayat ${record.verseRange}`,
          status: record.type,
          lastSetoranDate: newRecord.date,
          // If ziyadah and lancar, increment totalJuzMemorized (just a simple simulator)
          totalJuzMemorized: record.type === "Ziyadah" && record.status === "Lancar" 
            ? Math.min(30, Math.max(progress.totalJuzMemorized, record.juz)) 
            : progress.totalJuzMemorized
        };

        mockTahfidzProgress.set(record.santriId, updatedProgress);
        resolve(newRecord);
      }, 300);
    });
  }
}

export const tahfidzService = new TahfidzService();
