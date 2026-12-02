import * as React from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, Receipt, CheckCircle2, ShieldCheck, Zap, Gauge, DoorOpen } from 'lucide-react'
import { AnimatedPage } from '@/components/common/AnimatedPage'
import { PageHeader } from '@/components/common/PageHeader'
import { SectionCard, StatCard } from '@/components/cards/StatCard'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/common/Button'
import { FormField, Input, Select } from '@/components/common/Input'
import { ReceiptModal } from '@/components/modals/ReceiptModal'
import {
  DailyBillPill,
  ElectricityLoadBar,
  generateDailyUsageRows,
  getDailyBillMetrics,
} from '@/components/common/ElectricityLoadBar'
import { useAppStore } from '@/store/useAppStore'
import { useAuthStore } from '@/store/useAuthStore'
import { customerApi } from '@/services/api/customerApi'
import type { ElectricityBill, PaymentTransaction, RentInvoice } from '@/types'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/formatters'
import { toast } from 'sonner'

function useCurrentCustomer() {
  const { currentUser } = useAuthStore()
  const { customers } = useAppStore()
  return customers.find((c) => c.id === (currentUser?.customerId ?? 'CUST-001')) ?? customers[0]
}

export function CustomerRentPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { invoices } = useAppStore()
  const myInvoices = invoices.filter((i) => i.customerId === customer.id)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getInvoices(), customerApi.getCustomers()])
      .then(([remoteInvoices, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ invoices: remoteInvoices, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const columns: Column<RentInvoice>[] = [
    { key: 'inv', header: 'Invoice #', render: (i) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{i.invoiceNumber}</span> },
    { key: 'month', header: 'Billing Month', render: (i) => <span className="font-medium">{i.billingMonth}</span> },
    { key: 'total', header: 'Amount', render: (i) => <span className="font-bold">{formatCurrency(i.totalAmount)}</span> },
    { key: 'due', header: 'Due Date', render: (i) => <span className="text-xs text-[#5C6B73]">{formatDate(i.dueDate)}</span> },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (i) =>
        i.status !== 'Paid' ? (
          <Link to="/customer/pay-rent">
            <Button size="sm" variant="accent">Pay Now</Button>
          </Link>
        ) : (
          <span className="text-xs font-medium text-[#16A34A]">Paid</span>
        ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Rent Details"
        description="Monthly rent breakdown, invoices, and outstanding balance."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Rent Details' }]}
        actions={
          <Link to="/customer/pay-rent">
            <Button variant="accent"><CreditCard className="h-4 w-4" /> Pay Rent</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard title="Monthly Rent" value={formatCurrency(customer.monthlyRent)} icon={<CreditCard className="h-5 w-5" />} accent="navy" />
        <StatCard title="Outstanding Balance" value={formatCurrency(customer.outstandingBalance)} icon={<CheckCircle2 className="h-5 w-5" />} accent={customer.outstandingBalance > 0 ? 'red' : 'green'} />
        <StatCard title="Next Due Date" value={formatDate(customer.nextDueDate)} icon={<Receipt className="h-5 w-5" />} accent="blue" />
      </div>

      <DataTable data={myInvoices} columns={columns} keyExtractor={(i) => i.id} />
    </AnimatedPage>
  )
}

export function CustomerPayRentPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { invoices, recordPayment } = useAppStore()
  const pendingInvoices = invoices.filter((i) => i.customerId === customer.id && i.status !== 'Paid')

  const [selectedInvoiceId, setSelectedInvoiceId] = React.useState(pendingInvoices[0]?.id ?? '')
  const [amount, setAmount] = React.useState(
    pendingInvoices[0]?.totalAmount ?? (customer.outstandingBalance || customer.monthlyRent)
  )
  const [method, setMethod] = React.useState<PaymentTransaction['method']>('UPI (Demo)')
  const [upiOrRef, setUpiOrRef] = React.useState('rohan@okhdfcbank')
  const [processing, setProcessing] = React.useState(false)
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getInvoices(), customerApi.getCustomers()])
      .then(([remoteInvoices, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ invoices: remoteInvoices, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  React.useEffect(() => {
    if (!selectedInvoiceId && pendingInvoices[0]) {
      setSelectedInvoiceId(pendingInvoices[0].id)
      setAmount(pendingInvoices[0].totalAmount - pendingInvoices[0].paidAmount)
    }
  }, [selectedInvoiceId, pendingInvoices])

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (amount <= 0) return toast.error('Enter a valid amount')
    setProcessing(true)
    if (accessToken) {
      try {
        const txn = await customerApi.recordPayment({
          customerId: customer.id,
          propertyId: customer.propertyId,
          invoiceId: selectedInvoiceId || undefined,
          payerName: customer.fullName,
          amount,
          method,
          type: 'Rent',
          notes: `Simulated tenant portal payment (${upiOrRef})`,
        })
        const [freshInvoices, freshCustomers] = await Promise.all([
          customerApi.getInvoices(),
          customerApi.getCustomers(),
        ])
        useAppStore.setState((s) => ({
          transactions: [txn, ...s.transactions],
          invoices: freshInvoices,
          customers: freshCustomers,
        }))
        toast.success(`Demo payment of ${formatCurrency(amount)} successful! Outstanding balance updated.`)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to process payment.')
      } finally {
        setProcessing(false)
      }
      return
    }

    setTimeout(() => {
      const txn = recordPayment({
        customerId: customer.id,
        propertyId: customer.propertyId,
        invoiceId: selectedInvoiceId || undefined,
        payerName: customer.fullName,
        amount,
        method,
        type: 'Rent',
        notes: `Simulated tenant portal payment (${upiOrRef})`,
      })
      setProcessing(false)
      toast.success(`Demo payment of ${formatCurrency(amount)} successful! Outstanding balance updated.`)
      setReceiptTxn(txn)
    }, 550)
  }

  return (
    <AnimatedPage>
      <PageHeader
        title="Pay Rent (Simulated Demo)"
        description="Complete a simulated payment to immediately update your balance, payment history, and Manager dashboard."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Pay Rent' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-5xl">
        <form onSubmit={handlePay} className="lg:col-span-7">
          <SectionCard title="Simulated Payment Checkout" description="Frontend-only demo — no real payment gateway is connected.">
            <div className="space-y-4">
              {pendingInvoices.length > 0 && (
                <FormField label="Select Pending Invoice">
                  <Select
                    value={selectedInvoiceId}
                    onChange={(e) => {
                      setSelectedInvoiceId(e.target.value)
                      const found = pendingInvoices.find((i) => i.id === e.target.value)
                      if (found) setAmount(found.totalAmount - found.paidAmount)
                    }}
                  >
                    {pendingInvoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} — {inv.billingMonth} ({formatCurrency(inv.totalAmount - inv.paidAmount)})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField label="Amount to Pay (INR)" required>
                <Input type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </FormField>

              <FormField label="Simulated Payment Method">
                <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentTransaction['method'])}>
                  <option value="UPI (Demo)">UPI (Demo Instant)</option>
                  <option value="Credit/Debit Card (Demo)">Credit / Debit Card (Demo)</option>
                  <option value="Net Banking (Demo)">Net Banking (Demo)</option>
                </Select>
              </FormField>

              <FormField label="Demo UPI ID / Reference">
                <Input value={upiOrRef} onChange={(e) => setUpiOrRef(e.target.value)} />
              </FormField>

              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={processing}>
                {processing ? 'Processing Demo Payment...' : `Pay ${formatCurrency(amount)} Now (Demo)`}
              </Button>
            </div>
          </SectionCard>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <SectionCard title="Account Balance Summary">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-[#5C6B73]">Monthly Rent</span><span className="font-semibold">{formatCurrency(customer.monthlyRent)}</span></div>
              <div className="flex justify-between"><span className="text-[#5C6B73]">Current Outstanding</span><span className="font-bold text-[#DC2626]">{formatCurrency(customer.outstandingBalance)}</span></div>
              <div className="flex justify-between"><span className="text-[#5C6B73]">Next Due Date</span><span className="font-medium">{formatDate(customer.nextDueDate)}</span></div>
            </div>
          </SectionCard>
          <div className="rounded-xl border border-[#CCFBF1]/70 dark:border-teal-800/50 bg-[#F0FDFA]/70 dark:bg-teal-950/40 backdrop-blur-md p-4 text-xs text-[#0C1214] dark:text-slate-200 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" />
            <p>
              This checkout simulates a real payment workflow. Upon completion, a downloadable demo receipt is generated and the Manager &amp; Super Admin finance ledgers update instantly.
            </p>
          </div>
        </div>
      </div>

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}

export function CustomerPaymentHistoryPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { transactions } = useAppStore()
  const myTxns = transactions.filter((t) => t.customerId === customer.id)
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([customerApi.getTransactions(), customerApi.getCustomers()])
      .then(([remoteTxns, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({ transactions: remoteTxns, customers: remoteCustomers })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const columns: Column<PaymentTransaction>[] = [
    { key: 'rcpt', header: 'Receipt #', render: (t) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{t.receiptNumber}</span> },
    { key: 'ref', header: 'Reference', render: (t) => <span className="font-mono text-xs text-[#5C6B73]">{t.transactionRef}</span> },
    { key: 'method', header: 'Method', render: (t) => <span className="text-xs">{t.method}</span> },
    { key: 'amount', header: 'Amount', render: (t) => <span className="font-bold">{formatCurrency(t.amount)}</span> },
    { key: 'date', header: 'Paid On', render: (t) => <span className="text-xs text-[#5C6B73]">{formatDateTime(t.paidAt)}</span> },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'act',
      header: 'Receipt',
      render: (t) => (
        <Button size="sm" variant="outline" onClick={() => setReceiptTxn(t)}>
          <Receipt className="h-3.5 w-3.5" /> Download
        </Button>
      ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Payment History"
        description="Complete ledger of your rent payments with downloadable demo receipts."
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Payment History' }]}
      />
      <DataTable
        data={myTxns}
        columns={columns}
        keyExtractor={(t) => t.id}
        searchPlaceholder="Search receipt or reference..."
        searchFilter={(t, q) => t.receiptNumber.toLowerCase().includes(q) || t.transactionRef.toLowerCase().includes(q)}
      />
      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}

export function CustomerElectricityPage() {
  const { accessToken } = useAuthStore()
  const customer = useCurrentCustomer()
  const { electricityBills, units, properties, settings, payElectricityBill } = useAppStore()
  const [receiptTxn, setReceiptTxn] = React.useState<PaymentTransaction | null>(null)
  const [payingBillId, setPayingBillId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!accessToken) return
    let active = true
    Promise.all([
      customerApi.getElectricityBills(),
      customerApi.getUnits(),
      customerApi.getProperties(),
      customerApi.getSettings(),
      customerApi.getCustomers(),
    ])
      .then(([remoteBills, remoteUnits, remoteProperties, remoteSettings, remoteCustomers]) => {
        if (!active) return
        useAppStore.setState({
          electricityBills: remoteBills,
          units: remoteUnits,
          properties: remoteProperties,
          settings: remoteSettings,
          customers: remoteCustomers,
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [accessToken])

  const unit = units.find((u) => u.id === customer.unitId)
  const property = properties.find((p) => p.id === customer.propertyId)
  const myRoomBills = electricityBills.filter((b) => b.unitId === customer.unitId)

  const totalPending = myRoomBills
    .filter((b) => b.status !== 'Paid')
    .reduce((sum, b) => sum + b.totalAmount, 0)
  const latestBill = myRoomBills[0]
  const roomLoadLimit = latestBill?.loadLimit ?? unit?.loadLimit ?? settings.electricityLoadLimit ?? 300
  const dailyMetrics = latestBill
    ? getDailyBillMetrics(latestBill.unitsConsumed, latestBill.totalAmount)
    : { dailyUnits: 0, dailyBill: 0 }
  const dailyRows = latestBill
    ? generateDailyUsageRows(latestBill.unitsConsumed, latestBill.ratePerUnit, latestBill.fixedCharge, 7, roomLoadLimit)
    : []

  const handlePayBill = async (bill: ElectricityBill) => {
    if (accessToken) {
      setPayingBillId(bill.id)
      try {
        const txn = await customerApi.payElectricityBill({
          billId: bill.id,
          payerName: customer.fullName,
          customerId: customer.id,
          method: 'UPI (Demo)',
        })
        useAppStore.setState((s) => ({
          electricityBills: s.electricityBills.map((b) =>
            b.id === bill.id ? { ...b, status: 'Paid', paidAt: txn.paidAt } : b
          ),
          transactions: [txn, ...s.transactions],
        }))
        toast.success(`Paid ${formatCurrency(bill.totalAmount)} for ${bill.billNumber} (${unit?.unitNumber ?? 'Room'})`)
        setReceiptTxn(txn)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to pay electricity bill.')
      } finally {
        setPayingBillId(null)
      }
      return
    }

    const txn = payElectricityBill({
      billId: bill.id,
      payerName: customer.fullName,
      customerId: customer.id,
      method: 'UPI (Demo)',
    })
    if (txn) {
      toast.success(`Paid ${formatCurrency(bill.totalAmount)} for ${bill.billNumber} (${unit?.unitNumber ?? 'Room'})`)
      setReceiptTxn(txn)
    }
  }

  const columns: Column<ElectricityBill>[] = [
    {
      key: 'bill',
      header: 'Bill #',
      render: (b) => <span className="font-mono text-xs font-semibold text-[#0C1214] dark:text-blue-300">{b.billNumber}</span>,
    },
    { key: 'month', header: 'Billing Month', render: (b) => <span className="font-medium">{b.billingMonth}</span> },
    {
      key: 'meter',
      header: 'Meter Reading (kWh)',
      render: (b) => (
        <span className="font-mono text-xs text-[#5C6B73] dark:text-slate-300">
          {b.previousReading} → <strong className="text-[#11181C] dark:text-white">{b.currentReading}</strong>
        </span>
      ),
    },
    {
      key: 'units',
      header: 'Units Used',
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
      render: (b) => (
        <ElectricityLoadBar
          unitsConsumed={b.unitsConsumed}
          limit={b.loadLimit ?? unit?.loadLimit ?? settings.electricityLoadLimit ?? 300}
          compact
          className="min-w-[140px]"
        />
      ),
    },
    {
      key: 'rate',
      header: 'Rate + Fixed',
      render: (b) => (
        <span className="text-xs text-[#5C6B73]">
          ₹{b.ratePerUnit}/u + ₹{b.fixedCharge}
        </span>
      ),
    },
    { key: 'total', header: 'Total Bill', render: (b) => <span className="font-extrabold">{formatCurrency(b.totalAmount)}</span> },
    { key: 'due', header: 'Due Date', render: (b) => <span className="text-xs text-[#5C6B73]">{formatDate(b.dueDate)}</span> },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'act',
      header: 'Action',
      render: (b) =>
        b.status !== 'Paid' ? (
          <Button size="sm" variant="accent" disabled={payingBillId === b.id} onClick={() => handlePayBill(b)}>
            <Zap className="h-3.5 w-3.5" /> {payingBillId === b.id ? 'Paying...' : 'Pay Now'}
          </Button>
        ) : (
          <span className="text-xs font-semibold text-[#16A34A]">Paid</span>
        ),
    },
  ]

  return (
    <AnimatedPage>
      <PageHeader
        title="Room Electricity Bill"
        description={`Metered electricity consumption and bills for ${unit?.unitNumber ?? 'your room'} at ${property?.name ?? 'your property'}.`}
        breadcrumbs={[{ label: 'Customer', to: '/customer/dashboard' }, { label: 'Electricity Bill' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Staying In"
          value={unit?.unitNumber ?? '—'}
          subtitle={`${unit?.meterNumber ? `Meter ${unit.meterNumber} • ` : ''}${unit?.category ?? property?.name ?? ''}`}
          icon={<DoorOpen className="h-5 w-5" />}
          accent="navy"
        />
        <StatCard
          title="Latest Consumption"
          value={latestBill ? `${latestBill.unitsConsumed} kWh` : '0 kWh'}
          subtitle={latestBill ? latestBill.billingMonth : 'No readings yet'}
          icon={<Gauge className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Daily Bill Average"
          value={formatCurrency(dailyMetrics.dailyBill)}
          subtitle={`${dailyMetrics.dailyUnits} kWh / day`}
          icon={<Zap className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Pending Electricity Due"
          value={formatCurrency(totalPending)}
          subtitle={totalPending > 0 ? 'Payment due' : 'All bills settled'}
          icon={<Receipt className="h-5 w-5" />}
          accent={totalPending > 0 ? 'red' : 'green'}
        />
      </div>

      {latestBill && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          <SectionCard
            title={`Room Load Meter (${roomLoadLimit} kWh Threshold)`}
            description={`Live load status for ${unit?.unitNumber ?? 'your room'} (${latestBill.billingMonth})`}
            className="lg:col-span-5"
          >
            <ElectricityLoadBar unitsConsumed={latestBill.unitsConsumed} limit={roomLoadLimit} />
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 p-3 text-xs">
              <div>
                <p className="text-[#5C6B73]">Tariff Rate</p>
                <p className="font-bold mt-0.5">₹{latestBill.ratePerUnit} / kWh</p>
              </div>
              <div>
                <p className="text-[#5C6B73]">Fixed Meter Charge</p>
                <p className="font-bold mt-0.5">{formatCurrency(latestBill.fixedCharge)} / mo</p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Daily Electricity Bill Breakdown"
            description={`Recent 7-day estimated daily consumption, daily cost, and cumulative load toward ${roomLoadLimit} kWh.`}
            className="lg:col-span-7"
          >
            <div className="space-y-2">
              {dailyRows.map((row) => (
                <div
                  key={row.date}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/50 dark:bg-white/5 border border-white/40 dark:border-white/10 px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-[#5C6B73] w-14">{row.label}</span>
                    <span className="font-semibold">{row.units} kWh</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={row.isOverLimit ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-[#5C6B73]'}>
                      Load: {row.cumulativeLoad} / {roomLoadLimit} kWh
                    </span>
                    <span className="font-extrabold text-[#0F766E] dark:text-teal-300 w-16 text-right">
                      {formatCurrency(row.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      <DataTable
        data={myRoomBills}
        columns={columns}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Search bill # or billing month..."
        searchFilter={(b, q) => b.billNumber.toLowerCase().includes(q) || b.billingMonth.toLowerCase().includes(q)}
      />

      <ReceiptModal transaction={receiptTxn} onClose={() => setReceiptTxn(null)} />
    </AnimatedPage>
  )
}
