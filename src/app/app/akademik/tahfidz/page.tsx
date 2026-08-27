"use client";

import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/shared/Drawer";
import { Icon } from "@/components/ui/Icon";
import { Toast } from "@/components/shared/Toast";

import { TahfidzStats } from "@/features/akademik/components/TahfidzStats";
import { TahfidzTable } from "@/features/akademik/components/TahfidzTable";
import { TahfidzDetailPanel } from "@/features/akademik/components/TahfidzDetailPanel";
import { CatatSetoranDrawer } from "@/features/akademik/components/CatatSetoranDrawer";

import {
  tahfidzService,
  TahfidzProgress,
  TahfidzRecord,
  TahfidzStats as StatsType,
  halaqahList,
  muhafizList
} from "@/lib/services/tahfidz";

export default function TahfidzPage() {
  const [stats, setStats] = useState<StatsType | null>(null);
  const [data, setData] = useState<{ data: TahfidzProgress[]; total: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [halaqahFilter, setHalaqahFilter] = useState("All");
  const [muhafizFilter, setMuhafizFilter] = useState("All");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Selection Detail
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedProgress, setSelectedProgress] = useState<TahfidzProgress | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<TahfidzRecord[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Drawer & Overlay State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [allSantriForSelection, setAllSantriForSelection] = useState<{ id: string; name: string; class: string }[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Mobile responsiveness check
  const [isMobile, setIsMobile] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024); // lg boundary
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Stats & List Data
  useEffect(() => {
    let ignore = false;
    const fetchData = async () => {
      setLoading(true);
      setError(false);
      try {
        const [statsRes, listRes] = await Promise.all([
          tahfidzService.getTahfidzStats(),
          tahfidzService.getTahfidzList(page, limit, debouncedSearch, halaqahFilter, muhafizFilter)
        ]);

        if (!ignore) {
          setStats(statsRes);
          setData(listRes);
        }
      } catch (e) {
        if (!ignore) setError(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchData();
    return () => {
      ignore = true;
    };
  }, [page, limit, debouncedSearch, halaqahFilter, muhafizFilter, retryCount]);

  // Fetch full list of santri once for Drawer dropdown selection
  useEffect(() => {
    const fetchAllSantri = async () => {
      try {
        // Fetch a large limit (e.g. 100) to get all santri for selection
        const res = await tahfidzService.getTahfidzList(1, 100);
        setAllSantriForSelection(
          res.data.map((s) => ({
            id: s.santriId,
            name: s.santriName,
            class: s.class
          }))
        );
      } catch (e) {
        console.error("Gagal memuat list santri untuk dropdown", e);
      }
    };
    fetchAllSantri();
  }, []);

  // Sync selected progress detail if data changes (e.g., after new setoran submission)
  useEffect(() => {
    if (selectedId && data) {
      const updated = data.data.find((s) => s.santriId === selectedId);
      if (updated) {
        setSelectedProgress(updated);
      }
    }
  }, [selectedId, data]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleRowClick = async (santriId: string) => {
    setSelectedId(santriId);
    setLoadingDetail(true);
    try {
      const progressMatch = data?.data.find((s) => s.santriId === santriId) || null;
      setSelectedProgress(progressMatch);

      const historyRes = await tahfidzService.getTahfidzHistory(santriId);
      setSelectedHistory(historyRes);
    } catch (e) {
      console.error(e);
      showToast("Gagal memuat riwayat setoran santri", "error");
    } finally {
      setLoadingDetail(false);
    }
  };

  const closeDetail = () => {
    setSelectedId(null);
    setSelectedProgress(null);
    setSelectedHistory([]);
  };

  const handleDrawerSubmit = async (formData: {
    santriId: string;
    juz: number;
    surah: string;
    verseRange: string;
    type: "Ziyadah" | "Murajaah";
    status: "Lancar" | "Ulang";
    notes?: string;
    muhafiz: string;
  }) => {
    await tahfidzService.addTahfidzRecord(formData);
    showToast("Catatan setoran berhasil disimpan!");

    // Refresh list and stats
    setRetryCount((c) => c + 1);

    // If currently displaying this santri's detail, refresh history too
    if (selectedId === formData.santriId) {
      const historyRes = await tahfidzService.getTahfidzHistory(formData.santriId);
      setSelectedHistory(historyRes);
    }
  };

  // Prepend options for select inputs
  const halaqahOptions = [
    { value: "All", label: "Semua Halaqah" },
    ...halaqahList.map((h) => ({ value: h, label: h }))
  ];

  const muhafizOptions = [
    { value: "All", label: "Semua Muhafiz" },
    ...muhafizList.map((m) => ({ value: m, label: m }))
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-100px)]">
      {/* Header */}
      <PageHeader
        title="Tahfidz Al-Qur'an"
        subtitle="Pencatatan dan pemantauan perkembangan hafalan Al-Qur'an santri."
        actions={
          <Button icon={<Icon name="add" />} onClick={() => setIsDrawerOpen(true)}>
            Catat Setoran
          </Button>
        }
      />

      {/* Stats Cards */}
      {stats && <TahfidzStats stats={stats} />}

      {/* Filters */}
      <div className="flex gap-4 mb-6 flex-col md:flex-row">
        <div className="w-full md:w-64">
          <Input
            placeholder="Cari santri..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full md:w-48">
          <Select
            options={halaqahOptions}
            value={halaqahFilter}
            onChange={(e) => {
              setHalaqahFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full md:w-48">
          <Select
            options={muhafizOptions}
            value={muhafizFilter}
            onChange={(e) => {
              setMuhafizFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex gap-6 min-h-0">
        {/* Left Side: Table & Pagination */}
        <div className={`flex-1 flex flex-col min-h-0 ${selectedId && !isMobile ? "max-w-[calc(100%-400px)]" : "w-full"}`}>
          {error ? (
            <ErrorState onRetry={() => setRetryCount((c) => c + 1)} />
          ) : loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : data && data.data.length > 0 ? (
            <>
              {/* Scrollable table container */}
              <div className="flex-1 overflow-y-auto">
                <TahfidzTable data={data.data} onRowClick={handleRowClick} selectedId={selectedId} />
              </div>

              {/* Pagination controls */}
              <div className="mt-4 flex items-center justify-between border-t border-outline-variant pt-4">
                <p className="text-sm text-on-surface-variant">
                  Menampilkan {((page - 1) * limit) + 1} - {Math.min(page * limit, data.total)} dari {data.total} santri
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === data.totalPages}
                    onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                  >
                    Selanjutnya
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              icon="person_off"
              title="Tidak Ada Data"
              description="Tidak ditemukan progres santri yang sesuai kriteria pencarian Anda."
            />
          )}
        </div>

        {/* Right Side: Detail Panel (Desktop Layout) */}
        {selectedId && !isMobile && selectedProgress && (
          <div className="w-96 shrink-0 border-l border-outline-variant pl-6 overflow-y-auto">
            {loadingDetail ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/2 mb-6" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <TahfidzDetailPanel
                progress={selectedProgress}
                history={selectedHistory}
                onClose={closeDetail}
              />
            )}
          </div>
        )}
      </div>

      {/* Drawer Detail Panel (Mobile Layout) */}
      <Drawer
        isOpen={selectedId !== null && isMobile}
        onClose={closeDetail}
        title="Detail Progres Hafalan"
      >
        {loadingDetail ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : selectedProgress ? (
          <TahfidzDetailPanel
            progress={selectedProgress}
            history={selectedHistory}
            onClose={closeDetail}
          />
        ) : null}
      </Drawer>

      {/* Catat Setoran Drawer form */}
      <CatatSetoranDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSubmit={handleDrawerSubmit}
        santriList={allSantriForSelection}
      />

      {/* Toast Alert */}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
