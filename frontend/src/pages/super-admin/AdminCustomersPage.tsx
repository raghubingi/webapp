import * as React from 'react'
import { Eye } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/modals/Modal'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import type { CustomerRecord } from '@/types'
import { formatCurrency, formatDate } from '@/utils/formatters'

export function AdminCustomersPage() {
  const { customers, properties, units, transactions } = useAppStore()
  const [selected, setSelected] = React.useState<CustomerRecord | null>(null)

  React.useEffect(() => {
    const token = useAuthStore.getState().accessToken
    if (!token) return
    let active = true
    Promise.allSettled([adminApi.getCustomers(), adminApi.getProperties()]).then(([custsRes, propsRes]) => {
      if (!active) return
      useAppStore.setState((state) => ({
        customers: custsRes.status === 'fulfilled' ? custsRes.value : state.customers,
        properties: propsRes.status === 'fulfilled' ? propsRes.value : state.properties,
      }))
    })
    return () => {
      active = false
    }
  }, [])

  const columns: Column<CustomerRecord>[] = [
    {
      key: 'name',
      header: 'Customer / Resident',
      sortable: true,
      sortValue: (c) => c.fullName,
      render: (c) => (
        <div>
          <p className="font-semibold text-[#0C1214] dark:text-white">{c.fullName}</p>
          <p className="text-xs text-[#5C6B73]">{c.email} • {c.phone}</p>
        </div>
      ),
    },
    {
      key: 'property',
      header: 'Assigned Property',
      render: (c) => {
        const prop = properties.find((p) => p.id === c.propertyId)
        const unit = units.find((u) => u.id === c.unitId)
        return (
          <div>
            <p className="text-xs font-semibold">{prop?.name ?? c.propertyId}</p>
            <p className="text-[11px] text-[#5C6B73]">{unit?.unitNumber ?? c.unitId} ({c.residentType})</p>
          </div>
        )
      },
    },
    {
      key: 'rent',
      header: 'Monthly Rent',
      sortable: true,
      sortValue: (c) => c.monthlyRent,
      render: (c) => <span className="font-semibold">{formatCurrency(c.monthlyRent)}</span>,
    },
    {
      key: 'balance',
      header: 'Outstanding',
      sortable: true,
      sortValue: (c) => c.outstandingBalance,
      render: (c) => (
        <span className={c.outstandingBalance > 0 ? 'font-semibold text-[#DC2626]' : 'text-[#16A34A] font-medium'}>
          {formatCurrency(c.outstandingBalance)}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions',
      header: 'Details',
      render: (c) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(c)}>
          <Eye className="h-3.5 w-3.5" /> View
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Customer Management"
        description="View all tenants, PG occupants, flat residents, and business lessees across the platform."
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Customers' }]}
      />

      <DataTable
        data={customers}
        columns={columns}
        keyExtractor={(c) => c.id}
        searchPlaceholder="Search customers by name, email, phone..."
        searchFilter={(c, q) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        }
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName ?? 'Customer Profile'}
        description={selected ? `${selected.residentType} • ${selected.email}` : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><p className="text-xs text-[#5C6B73]">Phone</p><p className="font-medium">{selected.phone}</p></div>
              <div><p className="text-xs text-[#5C6B73]">KYC Document</p><p className="font-medium">{selected.idDocumentType}: {selected.idDocumentNumber}</p></div>
              <div><p className="text-xs text-[#5C6B73]">Move-In Date</p><p>{formatDate(selected.moveInDate)}</p></div>
              <div><p className="text-xs text-[#5C6B73]">Deposit Held</p><p className="font-semibold">{formatCurrency(selected.deposit)}</p></div>
              <div><p className="text-xs text-[#5C6B73]">Monthly Rent</p><p className="font-semibold">{formatCurrency(selected.monthlyRent)}</p></div>
              <div><p className="text-xs text-[#5C6B73]">Outstanding Balance</p><p className="font-bold text-[#DC2626]">{formatCurrency(selected.outstandingBalance)}</p></div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73] mb-2">Payment History</h4>
              <div className="space-y-2">
                {transactions.filter((t) => t.customerId === selected.id).map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg border border-[#E5E3DC] p-3 text-xs">
                    <div>
                      <p className="font-semibold">{t.receiptNumber} • {t.method}</p>
                      <p className="text-[#5C6B73]">{formatDate(t.paidAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#0C1214]">{formatCurrency(t.amount)}</p>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                ))}
                {transactions.filter((t) => t.customerId === selected.id).length === 0 && (
                  <p className="text-xs text-[#5C6B73]">No transactions recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AnimatedPage>
  )
}
