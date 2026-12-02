import { Building2, CheckCircle2, Download, Printer } from 'lucide-react'
import { Modal } from '@/components/modals/Modal'
import { Button } from '@/components/common/Button'
import type { PaymentTransaction } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils/formatters'
import { useAppStore } from '@/store/useAppStore'
import { toast } from 'sonner'

export function ReceiptModal({
  transaction,
  onClose,
}: {
  transaction: PaymentTransaction | null
  onClose: () => void
}) {
  const properties = useAppStore((s) => s.properties)
  if (!transaction) return null
  const property = properties.find((p) => p.id === transaction.propertyId)

  const handleDownload = () => {
    const content = [
      'PROPMASTER ENTERPRISE SAAS — DEMO PAYMENT RECEIPT',
      '=================================================',
      `Receipt Number   : ${transaction.receiptNumber}`,
      `Transaction Ref  : ${transaction.transactionRef}`,
      `Date & Time      : ${formatDateTime(transaction.paidAt)}`,
      `Status           : ${transaction.status}`,
      '-------------------------------------------------',
      `Payer Name       : ${transaction.payerName}`,
      `Property         : ${property?.name ?? transaction.propertyId}`,
      `Payment Type     : ${transaction.type}`,
      `Payment Method   : ${transaction.method}`,
      `Amount Paid      : ${formatCurrency(transaction.amount)}`,
      `Notes            : ${transaction.notes ?? '—'}`,
      '=================================================',
      'NOTE: This is a simulated demo receipt generated in frontend mode.',
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${transaction.receiptNumber}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded demo receipt ${transaction.receiptNumber}`)
  }

  return (
    <Modal
      open={Boolean(transaction)}
      onClose={onClose}
      title="Payment Receipt Preview"
      description="Simulated demo receipt — no real payment gateway charged"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button variant="accent" onClick={handleDownload}>
            <Download className="h-4 w-4" /> Download Receipt
          </Button>
        </>
      }
    >
      <div className="glass-surface rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0C1214] to-[#0F766E] text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#0C1214] dark:text-white">PropMaster SaaS</p>
              <p className="text-[11px] text-[#5C6B73] dark:text-slate-400">Official Demo Payment Receipt</p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 backdrop-blur-sm">
              <CheckCircle2 className="h-3.5 w-3.5" /> {transaction.status}
            </span>
            <p className="mt-1 text-xs font-mono text-[#5C6B73] dark:text-slate-400">{transaction.receiptNumber}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Received From</p>
            <p className="font-bold text-[#0C1214] dark:text-white">{transaction.payerName}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Property</p>
            <p className="font-bold text-[#0C1214] dark:text-white">{property?.name ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Transaction Reference</p>
            <p className="font-mono text-xs text-[#11181C] dark:text-slate-200">{transaction.transactionRef}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Payment Date</p>
            <p className="text-[#11181C] dark:text-slate-200">{formatDateTime(transaction.paidAt)}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Payment Category</p>
            <p className="text-[#11181C] dark:text-slate-200">{transaction.type}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C6B73] dark:text-slate-400">Payment Method</p>
            <p className="text-[#11181C] dark:text-slate-200">{transaction.method}</p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/15 bg-gradient-to-r from-[#0C1214]/95 to-[#0F766E]/95 px-4 py-3.5 text-white backdrop-blur-md shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Total Amount Paid</span>
          <span className="text-xl font-extrabold">{formatCurrency(transaction.amount)}</span>
        </div>

        {transaction.notes && (
          <p className="text-xs text-[#5C6B73] dark:text-slate-400">
            <strong className="text-[#0C1214] dark:text-slate-200">Notes:</strong> {transaction.notes}
          </p>
        )}
      </div>
    </Modal>
  )
}
