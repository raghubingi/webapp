import * as React from 'react'
import { Plus, Receipt, CheckCircle2, Zap, Gauge, DoorOpen } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/modals/Modal'
import { FormField, Input, Select } from '@/components/common/Input'
import { ReceiptModal } from '@/components/modals/ReceiptModal'
import { DailyBillPill, ElectricityLoadBar } from '@/components/common/ElectricityLoadBar'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { managerApi } from '@/services/api/managerApi'
import type { ElectricityBill, PaymentTransaction, RentInvoice } from '@/types'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/formatters'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'

export function ManagerRentPage() {
  const { currentUser, accessToken } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { invoices, customers, properties, units, recordPayment, createRentInvoice } = useAppStore()
  const myInvoices = invoices.filter((i) => assignedIds.includes(i.propertyId))
  const myCustomers = customers.filter((c) => assignedIds.includes(c.propertyId) && c.status !== 'Moved Out')
  const [tab, setTab] = React.useState<'ALL' | 'Pending' | 'Overdue' | 'Paid'>('ALL')
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)
  const [openCreate, setOpenCreate] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [collectingId, setCollectingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getInvoices(),
      managerApi.getCustomers(),
      managerApi.getProperties(),
      managerApi.getUnits(),
    ])
      .then(([remoteInvoices, remoteCustomers, remoteProps, remoteUnits]) => {
        if (!active) return
        useAppStore.setState({
          invoices: remoteInvoices,
          customers: remoteCustomers,
          properties: remoteProps,
          units: remoteUnits,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const defaultCust = myCustomers[0]
  const [invForm, setInvForm] = React.useState({
    customerId: defaultCust?.id ?? '',
    billingMonth: 'December 2026',
    rentAmount: defaultCust?.monthlyRent ?? 14500,
    maintenanceAmount: 0,
    lateFee: 0,
    dueDate: '2026-12-05',
  })

  React.useEffect(() => {
    if (!invForm.customerId && myCustomers[0]) {
      const picked = myCustomers[0]
      const pickedUnit = units.find((u) => u.id === picked.unitId)
      setInvForm((prev) => ({
        ...prev,
        customerId: picked.id,
        rentAmount: picked.monthlyRent,
        maintenanceAmount: pickedUnit?.maintenanceCharge ?? 0,
      }))
    }
  }, [invForm.customerId, myCustomers, units])

  const previewTotal = invForm.rentAmount + invForm.maintenanceAmount + invForm.lateFee

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault()
    const cust = customers.find((c) => c.id === invForm.customerId)
    if (!cust) return toast.error('Select a customer')
    if (previewTotal <= 0) return toast.error('Invoice total must be greater than 0')

    if (accessToken) {
      setSaving(true)
      try {
        const created = await managerApi.createRentInvoice({
          customerId: cust.id,
          propertyId: cust.propertyId,
          unitId: cust.unitId,
          billingMonth: invForm.billingMonth,
          rentAmount: invForm.rentAmount,
          maintenanceAmount: invForm.maintenanceAmount,
          lateFee: invForm.lateFee,
          totalAmount: previewTotal,
          paidAmount: 0,
          dueDate: invForm.dueDate,
          status: 'Pending',
        })
        useAppStore.setState((s) => ({
          invoices: [created, ...s.invoices],
          customers: s.customers.map((c) =>
            c.id === cust.id ? { ...c, outstandingBalance: c.outstandingBalance + created.totalAmount } : c
          ),
        }))
        toast.success(`Generated ${created.invoiceNumber} (${formatCurrency(created.totalAmount)}) for ${cust.fullName}`)
        setOpenCreate(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to generate invoice.')
      } finally {
        setSaving(false)
      }
      return
    }

    const created = createRentInvoice({
      customerId: cust.id,
      propertyId: cust.propertyId,
      unitId: cust.unitId,
      billingMonth: invForm.billingMonth,
      rentAmount: invForm.rentAmount,
      maintenanceAmount: invForm.maintenanceAmount,
      lateFee: invForm.lateFee,
      totalAmount: previewTotal,
      paidAmount: 0,
      dueDate: invForm.dueDate,
      status: 'Pending',
    })
    toast.success(`Generated ${created.invoiceNumber} (${formatCurrency(previewTotal)}) for ${cust.fullName}`)
    setOpenCreate(false)
  }

  const filtered = tab === 'ALL' ? myInvoices : myInvoices.filter((i) => i.status === tab)

  const handleCollect = async (inv: RentInvoice) => {
    const cust = customers.find((c) => c.id === inv.customerId)
    const remaining = inv.totalAmount - inv.paidAmount

    if (accessToken) {
      setCollectingId(inv.id)
      try {
        const txn = await managerApi.recordPayment({
          customerId: inv.customerId,
          propertyId: inv.propertyId,
          invoiceId: inv.id,
          payerName: cust?.fullName ?? 'Tenant',
          amount: remaining,
          method: 'UPI (Demo)',
          type: 'Rent',
          notes: `Rent collected for ${inv.billingMonth} (${inv.invoiceNumber})`,
        })
        useAppStore.setState((s) => ({
          transactions: [txn, ...s.transactions],
          invoices: s.invoices.map((item) =>
            item.id === inv.id ? { ...item, paidAmount: item.totalAmount, status: 'Paid' } : item
          ),
          customers: s.customers.map((c) =>
            c.id === inv.customerId
              ? { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - remaining) }
              : c
          ),
        }))
        toast.success(`Collected ${formatCurrency(remaining)} for ${inv.invoiceNumber}`)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to record payment.')
      } finally {
        setCollectingId(null)
      }
      return
    }

    const txn = recordPayment({
      customerId: inv.customerId,
      propertyId: inv.propertyId,
      invoiceId: inv.id,
      payerName: cust?.fullName ?? 'Tenant',
      amount: remaining,
      method: 'UPI (Demo)',
      type: 'Rent',
      notes: `Rent collected for ${inv.billingMonth} (${inv.invoiceNumber})`,
    })
    toast.success(`Collected ${formatCurrency(remaining)} for ${inv.invoiceNumber}`)
    setReceiptTxn(txn)
  }

  const columns: Column<RentInvoice>[] = [
    { key: 'inv', header: 'Invoice #', render: (i) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{i.invoiceNumber}</span> },
    {
      key: 'tenant',
      header: 'Customer & Property',
      render: (i) => (
        <div>
          <p className="font-semibold">{customers.find((c) => c.id === i.customerId)?.fullName}</p>
          <p className="text-xs text-[#5C6B73]">{properties.find((p) => p.id === i.propertyId)?.name}</p>
        </div>
      ),
    },
    { key: 'month', header: 'Billing Cycle', render: (i) => <span className="text-xs">{i.billingMonth}</span> },
    { key: 'total', header: 'Total Due', render: (i) => <span className="font-bold">{formatCurrency(i.totalAmount)}</span> },
    { key: 'due', header: 'Due Date', render: (i) => <span className="text-xs text-[#5C6B73]">{formatDate(i.dueDate)}</span> },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (i) =>
        i.status !== 'Paid' ? (
          <Button size="sm" variant="success" disabled={collectingId === i.id} onClick={() => handleCollect(i)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> {collectingId === i.id ? 'Saving...' : 'Record Paid'}
          </Button>
        ) : (
          <span className="text-xs text-[#16A34A] font-medium">Settled</span>
        ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Rent Management"
        description="Track monthly rent invoices, pending balances, and overdue accounts."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Rent Management' }]}
        actions={
          <Button variant="accent" onClick={() => setOpenCreate(true)}>
            <Plus className="h-4 w-4" /> Generate Rent Invoice
          </Button>
        }
      />

      <div className="mb-4 flex gap-2">
        {(['ALL', 'Pending', 'Overdue', 'Paid'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors',
              tab === t ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40' : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
            )}
          >
            {t === 'ALL' ? 'All Invoices' : t}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(i) => i.id}
        searchPlaceholder="Search invoice or billing month..."
        searchFilter={(i, q) => i.invoiceNumber.toLowerCase().includes(q) || i.billingMonth.toLowerCase().includes(q)}
      />

      <Modal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Generate Monthly Rent Invoice"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button variant="accent" disabled={saving} onClick={handleGenerateInvoice}>{saving ? 'Generating...' : 'Generate Invoice'}</Button>
          </>
        }
      >
        <form onSubmit={handleGenerateInvoice} className="space-y-4">
          <FormField label="Tenant / Customer" required>
            <Select
              value={invForm.customerId}
              onChange={(e) => {
                const picked = myCustomers.find((c) => c.id === e.target.value)
                const pickedUnit = picked ? units.find((u) => u.id === picked.unitId) : undefined
                setInvForm({
                  ...invForm,
                  customerId: e.target.value,
                  rentAmount: picked?.monthlyRent ?? 14500,
                  maintenanceAmount: pickedUnit?.maintenanceCharge ?? 0,
                })
              }}
            >
              {myCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} — {units.find((u) => u.id === c.unitId)?.unitNumber ?? c.unitId}
                </option>
              ))}
            </Select>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Billing Month" required>
              <Input value={invForm.billingMonth} onChange={(e) => setInvForm({ ...invForm, billingMonth: e.target.value })} />
            </FormField>
            <FormField label="Due Date" required>
              <Input type="date" value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField label="Rent (₹)" required>
              <Input type="number" min={0} value={invForm.rentAmount} onChange={(e) => setInvForm({ ...invForm, rentAmount: Number(e.target.value) })} />
            </FormField>
            <FormField label="Maintenance (₹)">
              <Input type="number" min={0} value={invForm.maintenanceAmount} onChange={(e) => setInvForm({ ...invForm, maintenanceAmount: Number(e.target.value) })} />
            </FormField>
            <FormField label="Late Fee (₹)">
              <Input type="number" min={0} value={invForm.lateFee} onChange={(e) => setInvForm({ ...invForm, lateFee: Number(e.target.value) })} />
            </FormField>
          </div>

          <div className="rounded-xl bg-[#F0FDFA]/80 dark:bg-teal-950/40 border border-[#CCFBF1]/70 dark:border-teal-800/40 p-3.5 flex items-center justify-between text-xs">
            <span>Invoice Total (added to tenant balance):</span>
            <strong className="text-sm text-[#0F766E] dark:text-teal-300">{formatCurrency(previewTotal)}</strong>
          </div>
        </form>
      </Modal>

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}

export function ManagerPaymentsPage() {
  const { currentUser, accessToken } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { transactions, customers, properties, recordPayment } = useAppStore()
  const myTxns = transactions.filter((t) => assignedIds.includes(t.propertyId))
  const myCustomers = customers.filter((c) => assignedIds.includes(c.propertyId))

  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)
  const [form, setForm] = React.useState({
    customerId: myCustomers[0]?.id ?? '',
    amount: 14500,
    method: 'UPI (Demo)' as PaymentTransaction['method'],
    notes: 'Monthly rent payment recorded by manager',
  })

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getTransactions(),
      managerApi.getCustomers(),
      managerApi.getProperties(),
    ])
      .then(([remoteTxns, remoteCustomers, remoteProps]) => {
        if (!active) return
        useAppStore.setState({
          transactions: remoteTxns,
          customers: remoteCustomers,
          properties: remoteProps,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  React.useEffect(() => {
    if (!form.customerId && myCustomers[0]) {
      setForm((prev) => ({
        ...prev,
        customerId: myCustomers[0].id,
      }))
    }
  }, [form.customerId, myCustomers])

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    const cust = customers.find((c) => c.id === form.customerId)
    if (!cust) return toast.error('Select a customer')
    if (form.amount <= 0) return toast.error('Amount must be greater than 0')

    if (accessToken) {
      setSaving(true)
      try {
        const txn = await managerApi.recordPayment({
          customerId: cust.id,
          propertyId: cust.propertyId,
          payerName: cust.fullName,
          amount: form.amount,
          method: form.method,
          type: 'Rent',
          notes: form.notes,
        })
        useAppStore.setState((s) => ({
          transactions: [txn, ...s.transactions],
          customers: s.customers.map((c) =>
            c.id === cust.id
              ? { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - form.amount) }
              : c
          ),
        }))
        toast.success(`Recorded payment of ${formatCurrency(form.amount)}`)
        setOpen(false)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to record payment.')
      } finally {
        setSaving(false)
      }
      return
    }

    const txn = recordPayment({
      customerId: cust.id,
      propertyId: cust.propertyId,
      payerName: cust.fullName,
      amount: form.amount,
      method: form.method,
      type: 'Rent',
      notes: form.notes,
    })
    toast.success(`Recorded demo payment of ${formatCurrency(form.amount)}`)
    setOpen(false)
    setReceiptTxn(txn)
  }

  const columns: Column<PaymentTransaction>[] = [
    { key: 'rcpt', header: 'Receipt #', render: (t) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{t.receiptNumber}</span> },
    { key: 'payer', header: 'Customer', render: (t) => <div><p className="font-semibold">{t.payerName}</p><p className="text-xs text-[#5C6B73]">{properties.find((p) => p.id === t.propertyId)?.name}</p></div> },
    { key: 'method', header: 'Method', render: (t) => <span className="text-xs text-[#5C6B73]">{t.method}</span> },
    { key: 'amount', header: 'Amount', render: (t) => <span className="font-bold">{formatCurrency(t.amount)}</span> },
    { key: 'date', header: 'Date', render: (t) => <span className="text-xs text-[#5C6B73]">{formatDateTime(t.paidAt)}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      header: 'Receipt',
      render: (t) => (
        <Button size="sm" variant="outline" onClick={() => setReceiptTxn(t)}>
          <Receipt className="h-3.5 w-3.5" /> Preview
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Payment Collection"
        description="Record demo payment collections and issue instant payment receipts."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Payment Collection' }]}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Record Demo Collection
          </Button>
        }
      />

      <DataTable
        data={myTxns}
        columns={columns}
        keyExtractor={(t) => t.id}
        searchPlaceholder="Search receipts or customer..."
        searchFilter={(t, q) => t.payerName.toLowerCase().includes(q) || t.receiptNumber.toLowerCase().includes(q)}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Demo Payment Collection"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={saving} onClick={handleRecord}>{saving ? 'Saving...' : 'Save & Generate Receipt'}</Button>
          </>
        }
      >
        <form onSubmit={handleRecord} className="space-y-4">
          <FormField label="Customer" required>
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {myCustomers.map((c) => <option key={c.id} value={c.id}>{c.fullName} (Due: {formatCurrency(c.outstandingBalance)})</option>)}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Amount (₹)" required><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></FormField>
            <FormField label="Method">
              <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentTransaction['method'] })}>
                <option value="UPI (Demo)">UPI (Demo)</option>
                <option value="Bank Transfer (Demo)">Bank Transfer (Demo)</option>
                <option value="Cash (Recorded)">Cash (Recorded)</option>
                <option value="Credit/Debit Card (Demo)">Credit/Debit Card (Demo)</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Notes"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
        </form>
      </Modal>

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}

export function ManagerElectricityPage() {
  const { currentUser, accessToken } = useAuthStore()
  const assignedIds = currentUser?.assignedPropertyIds ?? ['PROP-001', 'PROP-002', 'PROP-005']
  const { electricityBills, properties, units, customers, settings, recordElectricityReading, payElectricityBill } = useAppStore()

  const myProperties = properties.filter((p) => assignedIds.includes(p.id))
  const myUnits = units.filter((u) => assignedIds.includes(u.propertyId))
  const myBills = electricityBills.filter((b) => assignedIds.includes(b.propertyId))

  const [tab, setTab] = React.useState<'ALL' | 'Pending' | 'Overdue' | 'Paid'>('ALL')
  const [propertyFilter, setPropertyFilter] = React.useState('ALL')
  const [open, setOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [payingId, setPayingId] = React.useState<string | null>(null)
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      managerApi.getElectricityBills(),
      managerApi.getProperties(),
      managerApi.getUnits(),
      managerApi.getCustomers(),
      managerApi.getSettings(),
    ])
      .then(([remoteBills, remoteProps, remoteUnits, remoteCustomers, remoteSettings]) => {
        if (!active) return
        useAppStore.setState({
          electricityBills: remoteBills,
          properties: remoteProps,
          units: remoteUnits,
          customers: remoteCustomers,
          settings: remoteSettings,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const defaultUnit = myUnits[0]
  const lastReadingFor = React.useCallback(
    (unitId: string) => {
      const prev = electricityBills.find((b) => b.unitId === unitId)
      return prev?.currentReading ?? 1000
    },
    [electricityBills]
  )

  const [form, setForm] = React.useState({
    propertyId: defaultUnit?.propertyId ?? assignedIds[0] ?? '',
    unitId: defaultUnit?.id ?? '',
    meterNumber: defaultUnit?.meterNumber ?? 'MTR-101',
    billingMonth: 'December 2026',
    previousReading: defaultUnit ? lastReadingFor(defaultUnit.id) : 1000,
    currentReading: defaultUnit ? lastReadingFor(defaultUnit.id) + 120 : 1120,
    ratePerUnit: settings.electricityRatePerUnit ?? 8,
    fixedCharge: 150,
    loadLimit: defaultUnit?.loadLimit ?? settings.electricityLoadLimit ?? 300,
    dueDate: '2026-12-10',
    notes: 'Monthly room sub-meter reading',
  })

  React.useEffect(() => {
    if (!form.unitId && myUnits[0]) {
      const first = myUnits[0]
      const prevReading = lastReadingFor(first.id)
      setForm((prev) => ({
        ...prev,
        propertyId: first.propertyId,
        unitId: first.id,
        meterNumber: first.meterNumber ?? `MTR-${first.unitNumber.replace(/\s+/g, '')}`,
        previousReading: prevReading,
        currentReading: prevReading + 120,
        ratePerUnit: settings.electricityRatePerUnit ?? prev.ratePerUnit,
        loadLimit: first.loadLimit ?? settings.electricityLoadLimit ?? prev.loadLimit,
      }))
    }
  }, [form.unitId, myUnits, lastReadingFor, settings.electricityRatePerUnit, settings.electricityLoadLimit])

  const propertyUnits = myUnits.filter((u) => u.propertyId === form.propertyId)

  const filtered = myBills.filter((b) => {
    if (tab !== 'ALL' && b.status !== tab) return false
    if (propertyFilter !== 'ALL' && b.propertyId !== propertyFilter) return false
    return true
  })

  const totalKwh = myBills.reduce((s, b) => s + b.unitsConsumed, 0)
  const totalBilled = myBills.reduce((s, b) => s + b.totalAmount, 0)
  const pendingAmount = myBills.filter((b) => b.status !== 'Paid').reduce((s, b) => s + b.totalAmount, 0)
  const meteredRooms = new Set(myBills.map((b) => b.unitId)).size

  const previewUnits = Math.max(0, form.currentReading - form.previousReading)
  const previewTotal = Math.round(previewUnits * form.ratePerUnit + form.fixedCharge)

  const handleSaveReading = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.unitId) return toast.error('Select a room/unit')
    if (form.currentReading < form.previousReading) {
      return toast.error('Current reading cannot be less than previous reading')
    }

    if (accessToken) {
      setSaving(true)
      try {
        const bill = await managerApi.recordElectricityReading({
          propertyId: form.propertyId,
          unitId: form.unitId,
          meterNumber: form.meterNumber,
          billingMonth: form.billingMonth,
          previousReading: form.previousReading,
          currentReading: form.currentReading,
          ratePerUnit: form.ratePerUnit,
          fixedCharge: form.fixedCharge,
          loadLimit: form.loadLimit,
          dueDate: form.dueDate,
          notes: form.notes,
        })
        useAppStore.setState((s) => ({
          electricityBills: [bill, ...s.electricityBills],
          units: s.units.map((u) =>
            u.id === form.unitId
              ? {
                  ...u,
                  meterNumber: form.meterNumber || u.meterNumber,
                  loadLimit: form.loadLimit || u.loadLimit,
                }
              : u
          ),
        }))
        toast.success(`Recorded ${bill.unitsConsumed} kWh (${formatCurrency(bill.totalAmount)}) for ${bill.billNumber}`)
        setOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to record meter reading.')
      } finally {
        setSaving(false)
      }
      return
    }

    const bill = recordElectricityReading({
      ...form,
      actorName: currentUser?.name ?? 'Property Manager',
      actorRole: 'MANAGER',
    })
    toast.success(`Recorded ${bill.unitsConsumed} kWh (${formatCurrency(bill.totalAmount)}) for ${bill.billNumber}`)
    setOpen(false)
  }

  const handleMarkPaid = async (bill: ElectricityBill) => {
    const unit = units.find((u) => u.id === bill.unitId)
    const resident = customers.find((c) => c.unitId === bill.unitId && c.status === 'Active')
    const payerName = resident?.fullName ?? unit?.customerName ?? `${unit?.unitNumber ?? 'Room'} Occupant`

    if (accessToken) {
      setPayingId(bill.id)
      try {
        const txn = await managerApi.payElectricityBill({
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
        toast.success(`Electricity bill ${bill.billNumber} marked as Paid`)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to settle electricity bill.')
      } finally {
        setPayingId(null)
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
      toast.success(`Electricity bill ${bill.billNumber} marked as Paid`)
      setReceiptTxn(txn)
    }
  }

  const columns: Column<ElectricityBill>[] = [
    {
      key: 'room',
      header: 'Room / Unit',
      render: (b) => {
        const unit = units.find((u) => u.id === b.unitId)
        const prop = properties.find((p) => p.id === b.propertyId)
        const occupant = customers.find((c) => c.unitId === b.unitId && c.status === 'Active')
        const meterNo = b.meterNumber ?? unit?.meterNumber
        return (
          <div>
            <p className="font-bold text-[#0C1214] dark:text-white">
              {unit?.unitNumber ?? b.unitId}{' '}
              {meterNo && (
                <span className="ml-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  {meterNo}
                </span>
              )}
            </p>
            <p className="text-xs text-[#5C6B73]">
              {prop?.name ?? b.propertyId} {occupant ? `• ${occupant.fullName}` : ''}
            </p>
          </div>
        )
      },
    },
    { key: 'month', header: 'Billing Month', render: (b) => <span className="text-xs font-medium">{b.billingMonth}</span> },
    {
      key: 'meter',
      header: 'Meter (kWh)',
      render: (b) => (
        <span className="font-mono text-xs text-[#5C6B73] dark:text-slate-300">
          {b.previousReading} → <strong className="text-[#11181C] dark:text-white">{b.currentReading}</strong>
        </span>
      ),
    },
    {
      key: 'units',
      header: 'Consumed',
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
      header: 'Bill Amount',
      sortable: true,
      sortValue: (b) => b.totalAmount,
      render: (b) => <span className="font-extrabold">{formatCurrency(b.totalAmount)}</span>,
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (b) =>
        b.status !== 'Paid' ? (
          <Button size="sm" variant="success" disabled={payingId === b.id} onClick={() => handleMarkPaid(b)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> {payingId === b.id ? 'Settling...' : 'Mark Paid'}
          </Button>
        ) : (
          <span className="text-xs font-medium text-[#16A34A]">Settled</span>
        ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Electricity by Room"
        description="Track room-wise electricity meter readings, kWh consumption, and tenant utility bills."
        breadcrumbs={[{ label: 'Manager', to: '/manager/dashboard' }, { label: 'Electricity by Room' }]}
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Record Meter Reading
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Consumption" value={`${totalKwh.toLocaleString('en-IN')} kWh`} icon={<Gauge className="h-5 w-5" />} accent="amber" />
        <StatCard title="Total Electricity Billed" value={formatCurrency(totalBilled)} icon={<Zap className="h-5 w-5" />} accent="blue" />
        <StatCard title="Pending Collection" value={formatCurrency(pendingAmount)} icon={<Receipt className="h-5 w-5" />} accent={pendingAmount > 0 ? 'red' : 'green'} />
        <StatCard title="Metered Rooms" value={meteredRooms} subtitle={`${myUnits.length} total units`} icon={<DoorOpen className="h-5 w-5" />} accent="navy" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'Pending', 'Overdue', 'Paid'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors',
                tab === t
                  ? 'bg-[#0C1214] dark:bg-[#0F766E] text-white border-[#0C1214] dark:border-teal-500/40'
                  : 'bg-white/60 dark:bg-obsidian-900/50 backdrop-blur-md text-[#5C6B73] dark:text-slate-300 border-white/40 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
              )}
            >
              {t === 'ALL' ? 'All Room Bills' : t}
            </button>
          ))}
        </div>

        <Select value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="w-56 py-1.5 text-xs">
          <option value="ALL">All Assigned Properties</option>
          {myProperties.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Search room, meter #, bill #, or month..."
        searchFilter={(b, q) => {
          const unit = units.find((u) => u.id === b.unitId)
          const unitName = unit?.unitNumber ?? ''
          const meterNo = b.meterNumber ?? unit?.meterNumber ?? ''
          return (
            unitName.toLowerCase().includes(q) ||
            meterNo.toLowerCase().includes(q) ||
            b.billNumber.toLowerCase().includes(q) ||
            b.billingMonth.toLowerCase().includes(q)
          )
        }}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record Room Electricity Meter Reading"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="accent" disabled={saving} onClick={handleSaveReading}>{saving ? 'Generating...' : 'Generate Room Bill'}</Button>
          </>
        }
      >
        <form onSubmit={handleSaveReading} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Property" required>
              <Select
                value={form.propertyId}
                onChange={(e) => {
                  const nextPropId = e.target.value
                  const firstUnit = myUnits.find((u) => u.propertyId === nextPropId)
                  const prev = firstUnit ? lastReadingFor(firstUnit.id) : 1000
                  setForm({
                    ...form,
                    propertyId: nextPropId,
                    unitId: firstUnit?.id ?? '',
                    meterNumber: firstUnit?.meterNumber ?? (firstUnit ? `MTR-${firstUnit.unitNumber.replace(/\s+/g, '')}` : ''),
                    previousReading: prev,
                    currentReading: prev + 100,
                  })
                }}
              >
                {myProperties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FormField>
            <FormField label="Room / Unit" required>
              <Select
                value={form.unitId}
                onChange={(e) => {
                  const nextUnitId = e.target.value
                  const pickedUnit = myUnits.find((u) => u.id === nextUnitId)
                  const prev = lastReadingFor(nextUnitId)
                  setForm({
                    ...form,
                    unitId: nextUnitId,
                    meterNumber: pickedUnit?.meterNumber ?? (pickedUnit ? `MTR-${pickedUnit.unitNumber.replace(/\s+/g, '')}` : ''),
                    previousReading: prev,
                    currentReading: prev + 100,
                  })
                }}
              >
                {propertyUnits.map((u) => <option key={u.id} value={u.id}>{u.unitNumber} ({u.category})</option>)}
              </Select>
            </FormField>
            <FormField label="Room Meter #" required>
              <Input
                value={form.meterNumber}
                onChange={(e) => setForm({ ...form, meterNumber: e.target.value })}
                placeholder="e.g. MTR-101"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Previous Reading (kWh)" required>
              <Input type="number" min={0} value={form.previousReading} onChange={(e) => setForm({ ...form, previousReading: Number(e.target.value) })} />
            </FormField>
            <FormField label="Current Reading (kWh)" required>
              <Input type="number" min={form.previousReading} value={form.currentReading} onChange={(e) => setForm({ ...form, currentReading: Number(e.target.value) })} />
            </FormField>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Rate (₹/kWh)">
              <Input type="number" min={1} value={form.ratePerUnit} onChange={(e) => setForm({ ...form, ratePerUnit: Number(e.target.value) })} />
            </FormField>
            <FormField label="Fixed Charge (₹)">
              <Input type="number" min={0} value={form.fixedCharge} onChange={(e) => setForm({ ...form, fixedCharge: Number(e.target.value) })} />
            </FormField>
            <FormField label="Room Load Limit (kWh)">
              <Input type="number" min={50} step={50} value={form.loadLimit} onChange={(e) => setForm({ ...form, loadLimit: Number(e.target.value) })} />
            </FormField>
            <FormField label="Billing Month">
              <Input value={form.billingMonth} onChange={(e) => setForm({ ...form, billingMonth: e.target.value })} />
            </FormField>
          </div>

          <div className="rounded-xl bg-[#F0FDFA]/80 dark:bg-teal-950/40 border border-[#CCFBF1]/70 dark:border-teal-800/40 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span>Calculated Usage: <strong className="text-amber-600 dark:text-amber-400">{previewUnits} kWh</strong></span>
              <span>Estimated Bill: <strong className="text-sm text-[#0F766E] dark:text-teal-300">{formatCurrency(previewTotal)}</strong></span>
            </div>
            <ElectricityLoadBar unitsConsumed={previewUnits} limit={form.loadLimit} compact />
          </div>
        </form>
      </Modal>

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}
