'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminFormSection from '@/components/admin/AdminFormSection';
import StoreProfileForm from '@/components/admin/StoreProfileForm';
import { api } from '@/lib/apiClient';

export default function AdminSettings() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/store-profile')
      .then((data) => setProfile(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        description="Theme colours, WhatsApp order number, seller contact, and store defaults."
      />

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      {profile ? (
        <StoreProfileForm initial={profile} />
      ) : error ? null : (
        <p className="mb-6 text-sm text-neutral-500">Loading store settings…</p>
      )}

      <div className="space-y-5">
        <AdminFormSection
          title="Policies"
          description="Shipping, returns, privacy, and terms pages."
        >
          <Link href="/admin/policies" className="text-sm font-medium text-neutral-950 underline">
            Edit policies
          </Link>
        </AdminFormSection>

        <AdminFormSection
          title="Footer"
          description="Help and social links shown in the storefront footer."
        >
          <Link href="/admin/footer" className="text-sm font-medium text-neutral-950 underline">
            Edit footer links
          </Link>
        </AdminFormSection>
      </div>
    </div>
  );
}
