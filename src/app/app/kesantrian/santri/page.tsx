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
import { SantriTable } from "@/features/santri/components/SantriTable";
import { SantriDetailPanel } from "@/features/santri/components/SantriDetailPanel";
import { santriService, Santri, PaginatedResult } from "@/lib/services/santri";
import { Icon } from "@/components/ui/Icon";

export default function SantriPage() {
  const [data, setData] = useState<PaginatedResult<Santri> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSantri, setSelectedSantri] = useState<Santri | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Debounce for search
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    const fetchSantri = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await santriService.getSantriList(page, limit, debouncedSearch, statusFilter);
        if (!ignore) setData(res);
      } catch (e) {
        if (!ignore) setError(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchSantri();
    return () => { ignore = true; };
  }, [page, limit, debouncedSearch, statusFilter, retryCount]);

  const handleRowClick = async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    const detail = await santriService.getSantriById(id);
    setSelectedSantri(detail);
    setLoadingDetail(false);
  };

  const closeDetail = () => {
    setSelectedId(null);
    setSelectedSantri(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)]">
      <PageHeader 
        title="Data Santri" 
        actions={
          <Button icon={<Icon name="add" />}>Tambah Santri</Button>
        } 
      />

      <div className="flex gap-4 mb-6 flex-col md:flex-row">
        <div className="w-full md:w-64">
          <Input 
            placeholder="Cari nama, NIS, kelas..." 
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full md:w-48">
          <Select 
            options={[
              { value: "All", label: "Semua Status" },
              { value: "Aktif", label: "Aktif" },
              { value: "Nonaktif", label: "Nonaktif" },
            ]}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="flex-1 flex gap-6 min-h-0">
        <div className={`flex-1 flex flex-col min-h-0 ${selectedId ? 'hidden md:flex' : 'flex'}`}>
          {error ? (
            <ErrorState onRetry={() => setRetryCount(c => c + 1)} />
          ) : loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : data && data.data.length > 0 ? (
            <>
              <div className="flex-1 overflow-y-auto">
                <SantriTable data={data.data} onRowClick={handleRowClick} selectedId={selectedId} />
              </div>
              
              <div className="mt-4 flex items-center justify-between border-t border-outline-variant pt-4">
                <p className="text-sm text-on-surface-variant">
                  Menampilkan {((data.page - 1) * data.limit) + 1} - {Math.min(data.page * data.limit, data.total)} dari {data.total}
                </p>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={data.page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    disabled={data.page === data.totalPages}
                    onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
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
              description="Tidak ditemukan santri yang sesuai dengan kriteria pencarian." 
            />
          )}
        </div>

        {/* Detail Panel - Desktop */}
        {selectedId && (
          <div className="hidden md:block w-96 shrink-0 border-l border-outline-variant pl-6 overflow-y-auto">
            {loadingDetail ? (
               <div className="space-y-4">
                 <Skeleton className="h-8 w-1/2 mb-6" />
                 <Skeleton className="h-16 w-full" />
                 <Skeleton className="h-32 w-full" />
               </div>
            ) : selectedSantri ? (
              <SantriDetailPanel santri={selectedSantri} onClose={closeDetail} />
            ) : null}
          </div>
        )}
      </div>

      {/* Detail Panel - Mobile (Drawer) */}
      <Drawer
        isOpen={selectedId !== null && isMobile}
        onClose={closeDetail}
        title="Detail Santri"
      >
         {loadingDetail ? (
           <div className="space-y-4">
             <Skeleton className="h-16 w-full" />
             <Skeleton className="h-32 w-full" />
           </div>
         ) : selectedSantri ? (
           <SantriDetailPanel santri={selectedSantri} onClose={closeDetail} />
         ) : null}
      </Drawer>
    </div>
  );
}
