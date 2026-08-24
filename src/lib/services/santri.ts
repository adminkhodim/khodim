export interface SantriIdentity {
  id: string;
  nis: string;
  name: string;
  class: string;
  room: string;
  status: "Aktif" | "Nonaktif" | "Lulus" | "Cuti";
}

export interface SantriPersonalInfo {
  gender: "L" | "P";
  placeOfBirth: string;
  dateOfBirth: string;
  address: string;
}

export interface SantriGuardian {
  fatherName: string;
  motherName: string;
  phone: string;
}

export interface Santri extends SantriIdentity {
  personalInfo: SantriPersonalInfo;
  guardian: SantriGuardian;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const mockSantriDatabase: Santri[] = Array.from({ length: 45 }).map((_, i) => ({
  id: `SNT-${1000 + i}`,
  nis: `100${i.toString().padStart(3, "0")}`,
  name: `Santri Dummy ${i + 1}`,
  class: i % 2 === 0 ? "10 IPA" : "11 IPS",
  room: i % 3 === 0 ? "Asrama Umar" : "Asrama Abu Bakar",
  status: i % 10 === 0 ? "Nonaktif" : "Aktif",
  personalInfo: {
    gender: i % 2 === 0 ? "L" : "P",
    placeOfBirth: "Jakarta",
    dateOfBirth: `200${5 + (i % 3)}-0${1 + (i % 9)}-1${i % 9}`,
    address: "Jl. Pesantren No. " + (i + 1),
  },
  guardian: {
    fatherName: `Bapak ${i + 1}`,
    motherName: `Ibu ${i + 1}`,
    phone: `08123456789${i % 10}`,
  },
}));

export class SantriService {
  async getSantriList(
    page: number = 1,
    limit: number = 10,
    search: string = "",
    statusFilter: string = "All"
  ): Promise<PaginatedResult<Santri>> {
    return new Promise((resolve) => {
      setTimeout(() => {
        let filtered = mockSantriDatabase;
        
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter(
            (santri) =>
              santri.name.toLowerCase().includes(s) ||
              santri.nis.includes(s) ||
              santri.class.toLowerCase().includes(s)
          );
        }

        if (statusFilter !== "All") {
          filtered = filtered.filter((santri) => santri.status === statusFilter);
        }

        const total = filtered.length;
        const totalPages = Math.ceil(total / limit);
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const data = filtered.slice(startIndex, endIndex);

        resolve({
          data,
          total,
          page,
          limit,
          totalPages,
        });
      }, 500);
    });
  }

  async getSantriById(id: string): Promise<Santri | null> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const santri = mockSantriDatabase.find((s) => s.id === id) || null;
        resolve(santri);
      }, 300);
    });
  }
}

export const santriService = new SantriService();
