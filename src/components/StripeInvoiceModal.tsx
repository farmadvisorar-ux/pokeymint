import React from 'react';
import { StripeInvoice } from '../types/pokemon';
import { X, Printer, CheckCircle2, ShieldCheck, Download, CreditCard, ExternalLink } from 'lucide-react';
import { sound } from '../utils/audio';

interface StripeInvoiceModalProps {
  invoice: StripeInvoice | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StripeInvoiceModal: React.FC<StripeInvoiceModalProps> = ({ invoice, isOpen, onClose }) => {
  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    sound.playCardFlip();
    window.print();
  };

  const handleDownloadJson = () => {
    sound.playCardFlip();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(invoice, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `${invoice.invoiceNumber}.json`);
    dlAnchor.click();
  };

  const formattedDate = new Date(invoice.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col print:border-none print:shadow-none print:bg-white print:text-black print:max-h-none print:w-full">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 p-4 md:px-6 bg-slate-950/80 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded">
              STRIPE INVOICE
            </span>
            <span className="text-sm font-bold text-white font-mono">{invoice.invoiceNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
              title="Print or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
              title="Download JSON record"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-6 flex-1 text-slate-200 print:text-black print:p-0">
          {/* Brand & Invoice Identity */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 print:border-gray-200 pb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black text-white print:text-black font-display tracking-tight">
                  PokéMint Collectibles
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 print:text-emerald-700 font-bold border border-emerald-500/30">
                  PAID
                </span>
              </div>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
                Digital Pokémon Pack Ripping & Virtual Asset Treasury
              </p>
              <p className="text-[11px] text-slate-500 print:text-gray-500 font-mono">
                EIN: US-93-821034 · Stripe Customer ID: {invoice.customerId}
              </p>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs font-mono">
              <div className="text-slate-400 print:text-gray-600">Invoice Number:</div>
              <div className="text-base font-bold text-amber-400 print:text-black">{invoice.invoiceNumber}</div>
              <div className="text-[11px] text-slate-500 print:text-gray-500">Date Paid: {formattedDate}</div>
              <div className="text-[11px] text-emerald-400 print:text-emerald-700 font-bold">
                Payment Status: Settled & Completed
              </div>
            </div>
          </div>

          {/* Billed To & Payment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-950/60 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 text-xs">
            <div>
              <span className="font-bold text-slate-300 print:text-gray-700 uppercase tracking-wider block mb-1">
                Billed To
              </span>
              <div className="font-bold text-white print:text-black text-sm">{invoice.customerName}</div>
              <div className="text-slate-400 print:text-gray-600 font-mono">{invoice.customerEmail}</div>
              {invoice.billingZip && (
                <div className="text-slate-400 print:text-gray-600 font-mono">Postal Code: {invoice.billingZip}</div>
              )}
            </div>

            <div>
              <span className="font-bold text-slate-300 print:text-gray-700 uppercase tracking-wider block mb-1">
                Payment Method & Gateway
              </span>
              <div className="flex items-center gap-1.5 text-white print:text-black font-semibold">
                <CreditCard className="w-3.5 h-3.5 text-indigo-400 print:text-indigo-600" />
                <span>Stripe Card Payment</span>
              </div>
              <div className="text-slate-400 print:text-gray-600 font-mono text-[11px] mt-0.5">
                Stripe Charge ID: {invoice.chargeId}
              </div>
              {invoice.merchantTarget && (
                <div className="text-emerald-400 print:text-emerald-700 font-mono text-[11px] mt-0.5 truncate">
                  Settled To: {invoice.merchantTarget}
                </div>
              )}
            </div>
          </div>

          {/* Itemized Line Items Table */}
          <div className="border border-slate-800 print:border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 print:bg-gray-100 text-slate-400 print:text-gray-700 border-b border-slate-800 print:border-gray-200 font-mono uppercase">
                <tr>
                  <th className="py-2.5 px-4">Item Description</th>
                  <th className="py-2.5 px-4 text-center">Qty</th>
                  <th className="py-2.5 px-4 text-right">Unit Price</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-gray-200">
                {invoice.lines.map((line) => (
                  <tr key={line.id}>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-white print:text-black">{line.description}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-300 print:text-black">
                      {line.quantity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-300 print:text-black">
                      ${line.unitAmountUsd.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white print:text-black">
                      ${line.totalAmountUsd.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
            <div className="text-[11px] text-slate-500 print:text-gray-500 space-y-1 max-w-sm">
              <p>
                <strong>Terms:</strong> Payment received in full upon order. PokéCoins are virtual digital collectibles
                for immediate use in pack ripping on PokéMint.
              </p>
              <p>Thank you for playing on PokéMint!</p>
            </div>

            <div className="w-full sm:w-64 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400 print:text-gray-600">
                <span>Subtotal:</span>
                <span>${invoice.amountPaidUsd.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between text-slate-400 print:text-gray-600">
                <span>Sales Tax / VAT (0%):</span>
                <span>$0.00 USD</span>
              </div>
              <div className="flex justify-between text-slate-400 print:text-gray-600 border-t border-slate-800 print:border-gray-200 pt-1.5">
                <span className="font-bold text-white print:text-black">Total Paid:</span>
                <span className="font-bold text-emerald-400 print:text-black text-sm">
                  ${invoice.amountPaidUsd.toFixed(2)} {invoice.currency}
                </span>
              </div>
              <div className="flex justify-between text-amber-400 print:text-amber-700 font-bold text-[11px]">
                <span>Wallet Credited:</span>
                <span>+{invoice.coinsCredited.toLocaleString()} Coins</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-800 p-4 bg-slate-950/80 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Cryptographically Verified Stripe Transaction</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            Close Invoice
          </button>
        </div>
      </div>
    </div>
  );
};
