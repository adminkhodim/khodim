import React from "react";
import { Santri } from "../../../lib/services/santri";
import { Icon } from "../../../components/ui/Icon";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { Avatar } from "../../../components/ui/Avatar";

interface SantriDetailPanelProps {
  santri: Santri;
  onClose: () => void;
}

export function SantriDetailPanel({ santri, onClose }: SantriDetailPanelProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-on-surface">Detail Santri</h2>
        <button onClick={onClose} className="p-1 text-on-surface-variant hover:bg-surface-container rounded-md md:hidden">
          <Icon name="close" />
        </button>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <Avatar size="lg" fallback={santri.name.substring(0,2).toUpperCase()} />
        <div>
          <h3 className="text-xl font-bold text-on-surface">{santri.name}</h3>
          <p className="text-sm text-on-surface-variant">{santri.nis}</p>
        </div>
      </div>

      <div className="space-y-6 flex-1 overflow-y-auto">
        <div>
          <h4 className="text-sm font-semibold text-on-surface mb-2 border-b border-outline-variant pb-1">Informasi Akademik</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-on-surface-variant text-xs">Status</p>
              <Badge variant={santri.status === 'Aktif' ? 'success' : 'default'} className="mt-1">{santri.status}</Badge>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs">Kelas</p>
              <p className="text-on-surface font-medium">{santri.class}</p>
            </div>
            <div className="col-span-2">
              <p className="text-on-surface-variant text-xs">Asrama</p>
              <p className="text-on-surface font-medium">{santri.room}</p>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-on-surface mb-2 border-b border-outline-variant pb-1">Informasi Pribadi</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-on-surface-variant text-xs">Jenis Kelamin</p>
              <p className="text-on-surface font-medium">{santri.personalInfo.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs">TTL</p>
              <p className="text-on-surface font-medium">{santri.personalInfo.placeOfBirth}, {santri.personalInfo.dateOfBirth}</p>
            </div>
            <div className="col-span-2">
              <p className="text-on-surface-variant text-xs">Alamat</p>
              <p className="text-on-surface font-medium">{santri.personalInfo.address}</p>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-on-surface mb-2 border-b border-outline-variant pb-1">Wali Santri</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-on-surface-variant text-xs">Nama Ayah</p>
              <p className="text-on-surface font-medium">{santri.guardian.fatherName}</p>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs">Nama Ibu</p>
              <p className="text-on-surface font-medium">{santri.guardian.motherName}</p>
            </div>
            <div className="col-span-2">
              <p className="text-on-surface-variant text-xs">No. Telepon</p>
              <p className="text-on-surface font-medium flex items-center gap-2">
                {santri.guardian.phone}
                <Icon name="content_copy" className="text-[14px] text-on-surface-variant cursor-pointer" />
              </p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-6 pt-4 border-t border-outline-variant flex gap-2">
        <Button variant="outline" className="flex-1">Edit</Button>
        <Button className="flex-1">Riwayat</Button>
      </div>
    </div>
  );
}
