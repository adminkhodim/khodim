import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';

export default function PlaceholderPage() {
  return (
    <div>
      <PageHeader title='Placeholder' />
      <EmptyState icon='construction' title='Dalam Pembangunan' description='Halaman ini akan diimplementasikan pada fase berikutnya.' />
    </div>
  );
}
