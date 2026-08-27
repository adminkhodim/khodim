import React, { useState, useEffect } from "react";
import { Drawer } from "@/components/shared/Drawer";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { muhafizList } from "@/lib/services/tahfidz";

interface CatatSetoranDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    santriId: string;
    juz: number;
    surah: string;
    verseRange: string;
    type: "Ziyadah" | "Murajaah";
    status: "Lancar" | "Ulang";
    notes?: string;
    muhafiz: string;
  }) => Promise<void>;
  santriList: { id: string; name: string; class: string }[];
}

export function CatatSetoranDrawer({ isOpen, onClose, onSubmit, santriList }: CatatSetoranDrawerProps) {
  const [santriId, setSantriId] = useState("");
  const [juz, setJuz] = useState(1);
  const [surah, setSurah] = useState("");
  const [verseRange, setVerseRange] = useState("");
  const [type, setType] = useState<"Ziyadah" | "Murajaah">("Ziyadah");
  const [status, setStatus] = useState<"Lancar" | "Ulang">("Lancar");
  const [muhafiz, setMuhafiz] = useState(muhafizList[0]);
  const [notes, setNotes] = useState("");
  
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when opened
  useEffect(() => {
    if (isOpen) {
      setSantriId(santriList[0]?.id || "");
      setJuz(1);
      setSurah("");
      setVerseRange("");
      setType("Ziyadah");
      setStatus("Lancar");
      setMuhafiz(muhafizList[0]);
      setNotes("");
      setErrors({});
    }
  }, [isOpen, santriList]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!santriId) newErrors.santriId = "Pilih santri terlebih dahulu";
    if (!surah.trim()) newErrors.surah = "Nama surah tidak boleh kosong";
    if (!verseRange.trim()) newErrors.verseRange = "Rentang ayat/halaman wajib diisi";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        santriId,
        juz: Number(juz),
        surah: surah.trim(),
        verseRange: verseRange.trim(),
        type,
        status,
        notes: notes.trim() || undefined,
        muhafiz
      });
      onClose();
    } catch (err) {
      console.error(err);
      setErrors({ api: "Gagal menyimpan catatan setoran" });
    } finally {
      setSubmitting(false);
    }
  };

  const santriOptions = santriList.map((s) => ({
    value: s.id,
    label: `${s.name} (${s.class})`
  }));

  const juzOptions = Array.from({ length: 30 }, (_, i) => ({
    value: String(i + 1),
    label: `Juz ${i + 1}`
  }));

  const muhafizOptions = muhafizList.map((m) => ({
    value: m,
    label: m
  }));

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Catat Setoran Hafalan">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 pb-6">
        {errors.api && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-xs font-semibold">
            {errors.api}
          </div>
        )}

        {/* Select Santri */}
        <Select
          label="Pilih Santri"
          options={santriOptions}
          value={santriId}
          onChange={(e) => setSantriId(e.target.value)}
          error={errors.santriId}
        />

        {/* Juz & Surah */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-1">
            <Select
              label="Juz"
              options={juzOptions}
              value={String(juz)}
              onChange={(e) => setJuz(Number(e.target.value))}
            />
          </div>
          <div className="col-span-2">
            <Input
              label="Surah"
              placeholder="Misal: Al-Baqarah"
              value={surah}
              onChange={(e) => setSurah(e.target.value)}
              error={errors.surah}
            />
          </div>
        </div>

        {/* Verse Range / Pages */}
        <Input
          label="Rentang Ayat / Halaman"
          placeholder="Misal: 1-10 atau Hal 108"
          value={verseRange}
          onChange={(e) => setVerseRange(e.target.value)}
          error={errors.verseRange}
        />

        {/* Type selection: Ziyadah / Muraja'ah */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-2">
            Jenis Setoran
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType("Ziyadah")}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition-all ${
                type === "Ziyadah"
                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                  : "border-outline bg-surface text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <Icon name={type === "Ziyadah" ? "check_circle" : "circle"} className="text-[18px]" />
              Ziyadah (Baru)
            </button>
            <button
              type="button"
              onClick={() => setType("Murajaah")}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition-all ${
                type === "Murajaah"
                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                  : "border-outline bg-surface text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <Icon name={type === "Murajaah" ? "check_circle" : "circle"} className="text-[18px]" />
              Muraja'ah (Ulang)
            </button>
          </div>
        </div>

        {/* Status: Lancar / Ulang */}
        <div>
          <label className="block text-sm font-medium text-on-surface mb-2">
            Penilaian Kelancaran
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setStatus("Lancar")}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition-all ${
                status === "Lancar"
                  ? "border-primary bg-[#f5fff7] text-[#006948] shadow-sm"
                  : "border-outline bg-surface text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <Icon name="check_circle" className="text-[18px]" />
              Lancar
            </button>
            <button
              type="button"
              onClick={() => setStatus("Ulang")}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition-all ${
                status === "Ulang"
                  ? "border-[#ba1a1a] bg-[#fffbf0] text-[#7a5a00] shadow-sm"
                  : "border-outline bg-surface text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <Icon name="replay" className="text-[18px]" />
              Ulang
            </button>
          </div>
        </div>

        {/* Muhafiz Select */}
        <Select
          label="Muhafiz Penerima"
          options={muhafizOptions}
          value={muhafiz}
          onChange={(e) => setMuhafiz(e.target.value)}
        />

        {/* Notes */}
        <div className="flex flex-col gap-1.5 w-full">
          <label className="text-sm font-medium text-on-surface">Catatan Tambahan (Opsional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misal: Perbaiki panjang pendek mad pada ayat 5..."
            rows={3}
            className="flex w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 resize-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={submitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={submitting}
            icon={submitting ? undefined : <Icon name="save" />}
          >
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
