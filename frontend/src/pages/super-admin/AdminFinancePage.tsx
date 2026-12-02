import * as React from 'react'
import { Receipt, RotateCcw, IndianRupee, CheckCircle2, CreditCard, Zap, Gauge, DoorOpen } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Select } from '@/components/common/Input'
import { ReceiptModal } from '@/components/modals/ReceiptModal'
import { DailyBillPill, ElectricityLoadBar } from '@/components/common/ElectricityLoadBar'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { adminApi } from '@/services/api/adminApi'
import { apiRequest } from '@/services/api/client'
import type { ElectricityBill, PaymentTransaction, RoomUnit } from '@/types'
import { formatCurrency, formatDateTime, exportToCsv } from '@/utils/formatters'
import { toast } from 'sonner'

export function AdminPaymentsPage({ mode = 'payments' }: { mode?: 'payments' | 'transactions' }) {
  const { transactions, properties, refundTransaction } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [typeFilter, setTypeFilter] = React.useState('ALL')
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)
  const [refundingId, setRefundingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([adminApi.getTransactions(), adminApi.getProperties()])
      .then(([remoteTxns, remoteProps]) => {
        if (active) {
          useAppStore.setState({ transactions: remoteTxns, properties: remoteProps })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const filtered = React.useMemo(
    () => (typeFilter === 'ALL' ? transactions : transactions.filter((t) => t.type === typeFilter)),
    [transactions, typeFilter]
  )

  const paidTotal = transactions.filter((t) => t.status === 'Paid').reduce((s, t) => s + t.amount, 0)
  const refundedTotal = transactions.filter((t) => t.status === 'Refunded').reduce((s, t) => s + t.amount, 0)

  const columns: Column<PaymentTransaction>[] = [
    {
      key: 'ref',
      header: 'Receipt / Ref',
      render: (t) => (
        <div>
          <p className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{t.receiptNumber}</p>
          <p className="font-mono text-[11px] text-[#5C6B73]">{t.transactionRef}</p>
        </div>
      ),
    },
    {
      key: 'payer',
      header: 'Payer & Property',
      sortable: true,
      sortValue: (t) => t.payerName,
      render: (t) => {
        const p = properties.find((x) => x.id === t.propertyId)
        return (
          <div>
            <p className="font-semibold">{t.payerName}</p>
            <p className="text-xs text-[#5C6B73]">{p?.name ?? t.propertyId}</p>
          </div>
        )
      },
    },
    { key: 'type', header: 'Type', render: (t) => <span className="text-xs font-medium">{t.type}</span> },
    { key: 'method', header: 'Method', render: (t) => <span className="text-xs text-[#5C6B73]">{t.method}</span> },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      sortValue: (t) => t.amount,
      render: (t) => <span className="font-bold">{formatCurrency(t.amount)}</span>,
    },
    { key: 'date', header: 'Date', render: (t) => <span className="text-xs text-[#5C6B73]">{formatDateTime(t.paidAt)}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setReceiptTxn(t)}>
            <Receipt className="h-3.5 w-3.5" /> Receipt
          </Button>
          {t.status === 'Paid' && (
            <Button
              size="sm"
              variant="ghost"
              className="text-[#DC2626]"
              disabled={refundingId === t.id}
              onClick={async () => {
                if (accessToken) {
                  setRefundingId(t.id)
                  try {
                    const refunded = await adminApi.refundTransaction(t.id)
                    useAppStore.setState((s) => ({
                      transactions: s.transactions.map((item) => (item.id === t.id ? refunded : item)),
                    }))
                    toast.warning(`Refund processed for ${t.receiptNumber}`)
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Failed to process refund.')
                  } finally {
                    setRefundingId(null)
                  }
                  return
                }
                refundTransaction(t.id)
                toast.warning(`Demo refund processed for ${t.receiptNumber}`)
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Refund
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title={mode === 'payments' ? 'Payment Management' : 'Transaction History'}
        description="Track platform subscriptions, rent collections, demo refunds, and receipt records."
        breadcrumbs={[
          { label: 'Super Admin', to: '/admin/dashboard' },
          { label: mode === 'payments' ? 'Payments' : 'Transaction History' },
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportToCsv(
                'propmaster_transactions',
                filtered.map((t) => ({
                  Receipt: t.receiptNumber,
                  Reference: t.transactionRef,
                  Payer: t.payerName,
                  Type: t.type,
                  Amount: t.amount,
                  Method: t.method,
                  Status: t.status,
                  Date: t.paidAt,
                }))
              )
              toast.success('Exported transactions CSV')
            }}
          >
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Gross Settled Volume" value={formatCurrency(paidTotal)} icon={<IndianRupee className="h-5 w-5" />} accent="green" />
        <StatCard title="Total Transactions" value={transactions.length} icon={<CreditCard className="h-5 w-5" />} accent="blue" />
        <StatCard title="Demo Refunds" value={formatCurrency(refundedTotal)} icon={<CheckCircle2 className="h-5 w-5" />} accent="amber" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(t) => t.id}
        searchPlaceholder="Search by payer, receipt, reference..."
        searchFilter={(t, q) =>
          t.payerName.toLowerCase().includes(q) ||
          t.receiptNumber.toLowerCase().includes(q) ||
          t.transactionRef.toLowerCase().includes(q)
        }
        toolbarExtra={
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-40 py-1.5 text-xs">
            <option value="ALL">All Categories</option>
            <option value="Rent">Rent</option>
            <option value="Electricity">Electricity</option>
            <option value="Subscription">Subscription</option>
            <option value="Deposit">Deposit</option>
            <option value="Maintenance">Maintenance</option>
          </Select>
        }
      />

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}

export function AdminElectricityPage() {
  const { electricityBills, properties, units, customers, settings, payElectricityBill } = useAppStore()
  const accessToken = useAuthStore((s) => s.accessToken)
  const [propertyFilter, setPropertyFilter] = React.useState('ALL')
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)
  const [settlingId, setSettlingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      adminApi.getElectricityBills(),
      adminApi.getProperties(),
      apiRequest<RoomUnit[]>('/units').catch(() => null),
      adminApi.getCustomers().catch(() => null),
      adminApi.getSettings(),
    ])
      .then(([remoteBills, remoteProps, remoteUnits, remoteCustomers, remoteSettings]) => {
        if (!active) return
        useAppStore.setState((s) => ({
          electricityBills: remoteBills,
          properties: remoteProps,
          units: remoteUnits ?? s.units,
          customers: remoteCustomers ?? s.customers,
          settings: remoteSettings,
        }))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const filtered = React.useMemo(
    () =>
      propertyFilter === 'ALL'
        ? electricityBills
        : electricityBills.filter((b) => b.propertyId === propertyFilter),
    [electricityBills, propertyFilter]
  )

  const totalKwh = filtered.reduce((s, b) => s + b.unitsConsumed, 0)
  const totalBilled = filtered.reduce((s, b) => s + b.totalAmount, 0)
  const pendingTotal = filtered.filter((b) => b.status !== 'Paid').reduce((s, b) => s + b.totalAmount, 0)

  const handleSettle = async (bill: ElectricityBill) => {
    const unit = units.find((u) => u.id === bill.unitId)
    const resident = customers.find((c) => c.unitId === bill.unitId && c.status === 'Active')
    const payerName = resident?.fullName ?? unit?.customerName ?? `${unit?.unitNumber ?? 'Room'} Occupant`

    if (accessToken) {
      setSettlingId(bill.id)
      try {
        const txn = await adminApi.settleElectricityBill({
          billId: bill.id,
          payerName,
          customerId: resident?.id,
          method: 'UPI (Demo)',
        })
        useAppStore.setState((s) => ({
          electricityBills: s.electricityBills.map((b) =>
            b.id === bill.id ? { ...b, status: 'Paid', paidAt: txn.paidAt } : b
          ),
          transactions: [txn, ...s.transactions],
        }))
        toast.success(`Settled ${bill.billNumber} (${formatCurrency(bill.totalAmount)})`)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to settle electricity bill.')
      } finally {
        setSettlingId(null)
      }
      return
    }

    const txn = payElectricityBill({
      billId: bill.id,
      payerName,
      customerId: resident?.id,
      method: 'UPI (Demo)',
    })
    if (txn) {
      toast.success(`Settled ${bill.billNumber} (${formatCurrency(bill.totalAmount)})`)
      setReceiptTxn(txn)
    }
  }

  const columns: Column<ElectricityBill>[] = [
    {
      key: 'bill',
      header: 'Bill #',
      render: (b) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{b.billNumber}</span>,
    },
    {
      key: 'propRoom',
      header: 'Property & Room',
      render: (b) => {
        const prop = properties.find((p) => p.id === b.propertyId)
        const unit = units.find((u) => u.id === b.unitId)
        const meterNo = b.meterNumber ?? unit?.meterNumber
        return (
          <div>
            <p className="font-semibold">
              {unit?.unitNumber ?? b.unitId}{' '}
              {meterNo && (
                <span className="ml-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  {meterNo}
                </span>
              )}
            </p>
            <p className="text-xs text-[#5C6B73]">{prop?.name ?? b.propertyId}</p>
          </div>
        )
      },
    },
    { key: 'month', header: 'Month', render: (b) => <span className="text-xs">{b.billingMonth}</span> },
    {
      key: 'meter',
      header: 'Meter (kWh)',
      render: (b) => (
        <span className="font-mono text-xs text-[#5C6B73]">
          {b.previousReading} → <strong className="text-[#11181C] dark:text-white">{b.currentReading}</strong>
        </span>
      ),
    },
    {
      key: 'units',
      header: 'Usage',
      sortable: true,
      sortValue: (b) => b.unitsConsumed,
      render: (b) => <span className="font-bold text-amber-600 dark:text-amber-400">{b.unitsConsumed} kWh</span>,
    },
    {
      key: 'daily',
      header: 'Daily Bill',
      render: (b) => <DailyBillPill unitsConsumed={b.unitsConsumed} totalAmount={b.totalAmount} />,
    },
    {
      key: 'load',
      header: 'Load Limit',
      render: (b) => {
        const unit = units.find((u) => u.id === b.unitId)
        const limit = b.loadLimit ?? unit?.loadLimit ?? settings.electricityLoadLimit ?? 300
        return <ElectricityLoadBar unitsConsumed={b.unitsConsumed} limit={limit} compact className="min-w-[140px]" />
      },
    },
    {
      key: 'total',
      header: 'Amount',
      sortable: true,
      sortValue: (b) => b.totalAmount,
      render: (b) => <span className="font-bold">{formatCurrency(b.totalAmount)}</span>,
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (b) =>
        b.status !== 'Paid' ? (
          <Button size="sm" variant="outline" disabled={settlingId === b.id} onClick={() => handleSettle(b)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> {settlingId === b.id ? 'Settling...' : 'Settle'}
          </Button>
        ) : (
          <span className="text-xs text-[#16A34A] font-medium">Paid</span>
        ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Electricity & Utility Billing"
        description={`Platform-wide room electricity monitoring (Default tariff: ₹${settings.electricityRatePerUnit ?? 8}/kWh).`}
        breadcrumbs={[{ label: 'Super Admin', to: '/admin/dashboard' }, { label: 'Electricity Billing' }]}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportToCsv(
                'propmaster_electricity_bills',
                filtered.map((b) => ({
                  BillNumber: b.billNumber,
                  Property: properties.find((p) => p.id === b.propertyId)?.name ?? b.propertyId,
                  Room: units.find((u) => u.id === b.unitId)?.unitNumber ?? b.unitId,
                  Month: b.billingMonth,
                  PreviousKwh: b.previousReading,
                  CurrentKwh: b.currentReading,
                  UnitsConsumed: b.unitsConsumed,
                  TotalAmount: b.totalAmount,
                  Status: b.status,
                }))
              )
              toast.success('Exported electricity bills CSV')
            }}
          >
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total kWh Monitored" value={`${totalKwh.toLocaleString('en-IN')} kWh`} icon={<Gauge className="h-5 w-5" />} accent="amber" />
        <StatCard title="Total Electricity Billed" value={formatCurrency(totalBilled)} icon={<Zap className="h-5 w-5" />} accent="blue" />
        <StatCard title="Pending Dues" value={formatCurrency(pendingTotal)} icon={<IndianRupee className="h-5 w-5" />} accent={pendingTotal > 0 ? 'red' : 'green'} />
        <StatCard title="Default Tariff" value={`₹${settings.electricityRatePerUnit ?? 8} / kWh`} subtitle="Configurable in Settings" icon={<DoorOpen className="h-5 w-5" />} accent="navy" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Search bill #, room, or billing month..."
        searchFilter={(b, q) => {
          const unitName = units.find((u) => u.id === b.unitId)?.unitNumber ?? ''
          return (
            b.billNumber.toLowerCase().includes(q) ||
            unitName.toLowerCase().includes(q) ||
            b.billingMonth.toLowerCase().includes(q)
          )
        }}
        toolbarExtra={
          <Select value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="w-52 py-1.5 text-xs">
            <option value="ALL">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        }
      />

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}
