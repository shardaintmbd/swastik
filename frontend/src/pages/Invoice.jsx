import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api, fmtINR, fmtDate } from "../lib/api";
import { amountInWords } from "../lib/numberToWords";
import { Button } from "../components/ui/button";
import { Printer, ArrowLeft, FileDown, Flame, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export default function Invoice() {
  const { id } = useParams();
  const [bill, setBill] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/bills/${id}`);
        setBill(data);
      } catch {
        toast.error("Could not load bill");
      }
    })();
  }, [id]);

  if (!bill) {
    return (
      <div className="p-10 text-center text-gray-500" data-testid="invoice-loading">
        Loading invoice…
      </div>
    );
  }

  const totalQty = bill.items.reduce((s, i) => s + Number(i.quantity), 0);

  const shareWhatsApp = () => {
    const lines = bill.items
      .map((it) => `• ${it.name} × ${it.quantity} = ${fmtINR(it.line_total)}`)
      .join("\n");
    const msg =
      `*Swastik Emporium · Moradabad*\n` +
      `Invoice: ${bill.invoice_no}\n` +
      `Customer: ${bill.customer_name}\n\n` +
      `${lines}\n\n` +
      `Subtotal: ${fmtINR(bill.subtotal)}\n` +
      (bill.discount > 0 ? `Discount: -${fmtINR(bill.discount)}\n` : "") +
      (bill.cgst_rate > 0 ? `CGST (${bill.cgst_rate}%): ${fmtINR(bill.cgst_amount)}\n` : "") +
      (bill.sgst_rate > 0 ? `SGST (${bill.sgst_rate}%): ${fmtINR(bill.sgst_amount)}\n` : "") +
      `*Total: ${fmtINR(bill.grand_total)}*\n` +
      `Payment: ${bill.payment_mode}\n\n` +
      `🙏 Thank you · Shubh Labh`;
    const phone = (bill.customer_phone || "").replace(/\D/g, "");
    const url = phone
      ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-[#FAF9F6] min-h-[calc(100vh-68px)]" data-testid="invoice-page">
      <div className="no-print max-w-4xl mx-auto px-4 lg:px-6 pt-6 flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          data-testid="invoice-back-btn"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={shareWhatsApp}
            data-testid="invoice-whatsapp-btn"
            className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <MessageCircle className="w-4 h-4 mr-1" /> WhatsApp
          </Button>
          <Button
            variant="outline"
            onClick={() => window.print()}
            data-testid="invoice-pdf-btn"
          >
            <FileDown className="w-4 h-4 mr-1" /> Save as PDF
          </Button>
          <Button
            onClick={() => window.print()}
            className="bg-amber-500 hover:bg-amber-600 text-white"
            data-testid="invoice-print-btn"
          >
            <Printer className="w-4 h-4 mr-1" /> Print
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 lg:px-6 py-6">
        <div className="print-area bg-white border border-[#E5E7EB] rounded-lg p-8 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-5">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-gray-900 tracking-tight">
                  Swastik Emporium
                </div>
                <div className="text-xs text-gray-600 max-w-xs leading-snug">
                  Pooja Bhandar · Moradabad, Uttar Pradesh<br />
                  Phone: +91-XXXXXXXXXX · Email: contact@swastikemporium.in
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-[0.2em] text-amber-700 font-bold">
                Tax Invoice
              </div>
              <div className="font-mono font-bold text-lg text-gray-900 mt-1">
                {bill.invoice_no}
              </div>
              <div className="text-xs text-gray-600 font-mono">
                {fmtDate(bill.created_at)}
              </div>
            </div>
          </div>

          {/* Bill to */}
          <div className="grid grid-cols-2 gap-6 py-5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Billed To
              </div>
              <div className="mt-1 font-bold text-gray-900">{bill.customer_name}</div>
              {bill.customer_phone && (
                <div className="text-sm text-gray-700 font-mono">{bill.customer_phone}</div>
              )}
              {bill.customer_address && (
                <div className="text-sm text-gray-700">{bill.customer_address}</div>
              )}
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Payment
              </div>
              <div className="mt-1 font-semibold text-gray-900">{bill.payment_mode}</div>
              <div className="text-xs text-gray-600 mt-2">
                Items: <span className="font-mono">{bill.items.length}</span> · Qty:{" "}
                <span className="font-mono">{totalQty}</span>
              </div>
            </div>
          </div>

          {/* Items */}
          <table className="w-full text-sm print-table">
            <thead>
              <tr className="bg-amber-50 text-gray-700 text-left">
                <th className="py-2 px-3 w-8">#</th>
                <th className="py-2 px-3">Item</th>
                <th className="py-2 px-3 w-20">HSN</th>
                <th className="py-2 px-3 w-16 text-right">Qty</th>
                <th className="py-2 px-3 w-12">Unit</th>
                <th className="py-2 px-3 w-24 text-right">Rate</th>
                <th className="py-2 px-3 w-28 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((it, idx) => (
                <tr
                  key={idx}
                  className="border-b border-[#F3F4F6]"
                  data-testid={`invoice-line-${idx}`}
                >
                  <td className="py-2 px-3 font-mono text-gray-500">{idx + 1}</td>
                  <td className="py-2 px-3 font-medium text-gray-900">{it.name}</td>
                  <td className="py-2 px-3 font-mono text-xs text-gray-600">{it.hsn || "-"}</td>
                  <td className="py-2 px-3 text-right font-mono">{it.quantity}</td>
                  <td className="py-2 px-3 text-gray-600">{it.unit}</td>
                  <td className="py-2 px-3 text-right font-mono">{fmtINR(it.price)}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold">
                    {fmtINR(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mt-5 flex justify-end">
            <div className="w-72 text-sm space-y-1">
              <Row label="Subtotal" value={fmtINR(bill.subtotal)} />
              {bill.discount > 0 && <Row label="Discount" value={`- ${fmtINR(bill.discount)}`} />}
              <Row label="Taxable Value" value={fmtINR(bill.taxable_amount)} />
              {bill.cgst_rate > 0 && (
                <Row label={`CGST @ ${bill.cgst_rate}%`} value={fmtINR(bill.cgst_amount)} />
              )}
              {bill.sgst_rate > 0 && (
                <Row label={`SGST @ ${bill.sgst_rate}%`} value={fmtINR(bill.sgst_amount)} />
              )}
              {(bill.cgst_amount + bill.sgst_amount) > 0 && (
                <Row
                  label="Total Tax"
                  value={fmtINR(bill.cgst_amount + bill.sgst_amount)}
                />
              )}
              <div className="flex items-center justify-between border-t border-gray-300 pt-2 mt-2">
                <span className="font-display font-extrabold text-gray-900">Grand Total</span>
                <span
                  className="font-mono font-extrabold text-lg"
                  data-testid="invoice-grand-total"
                >
                  {fmtINR(bill.grand_total)}
                </span>
              </div>
            </div>
          </div>

          {/* Amount in words */}
          <div
            className="mt-4 border border-amber-200 bg-amber-50/60 rounded-md px-4 py-2 text-sm"
            data-testid="amount-in-words"
          >
            <span className="text-[10px] uppercase tracking-wider text-amber-700 font-semibold mr-2">
              Amount in Words
            </span>
            <span className="font-medium text-gray-800">
              {amountInWords(bill.grand_total)}
            </span>
          </div>

          {/* HSN-wise GST Summary */}
          {(bill.cgst_amount + bill.sgst_amount) > 0 && (
            <div className="mt-5" data-testid="gst-summary">
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold mb-1">
                GST Calculation Summary (HSN-wise)
              </div>
              <table className="w-full text-xs print-table border border-[#E5E7EB] rounded-md overflow-hidden">
                <thead>
                  <tr className="bg-amber-50 text-gray-700 text-left">
                    <th className="py-2 px-3">HSN / SAC</th>
                    <th className="py-2 px-3 text-right">Taxable Value</th>
                    <th className="py-2 px-3 text-right">CGST {bill.cgst_rate}%</th>
                    <th className="py-2 px-3 text-right">SGST {bill.sgst_rate}%</th>
                    <th className="py-2 px-3 text-right">Total Tax</th>
                    <th className="py-2 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    // Group items by HSN, prorate discount across line totals
                    const totalLines = bill.items.reduce((s, i) => s + i.line_total, 0) || 1;
                    const groups = {};
                    bill.items.forEach((it) => {
                      const key = it.hsn || "—";
                      if (!groups[key]) groups[key] = 0;
                      groups[key] += it.line_total;
                    });
                    const cgstR = Number(bill.cgst_rate) || 0;
                    const sgstR = Number(bill.sgst_rate) || 0;
                    const discountTotal = Number(bill.discount) || 0;
                    return Object.entries(groups).map(([hsn, lineSum]) => {
                      const share = lineSum / totalLines;
                      const taxable = Math.max(lineSum - discountTotal * share, 0);
                      const cgst = (taxable * cgstR) / 100;
                      const sgst = (taxable * sgstR) / 100;
                      const tax = cgst + sgst;
                      const total = taxable + tax;
                      return (
                        <tr
                          key={hsn}
                          className="border-t border-[#F3F4F6]"
                          data-testid={`gst-row-${hsn}`}
                        >
                          <td className="py-2 px-3 font-mono">{hsn}</td>
                          <td className="py-2 px-3 text-right font-mono">{fmtINR(taxable)}</td>
                          <td className="py-2 px-3 text-right font-mono">{fmtINR(cgst)}</td>
                          <td className="py-2 px-3 text-right font-mono">{fmtINR(sgst)}</td>
                          <td className="py-2 px-3 text-right font-mono">{fmtINR(tax)}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold">
                            {fmtINR(total)}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                  <tr className="border-t-2 border-gray-400 bg-amber-50/60 font-bold">
                    <td className="py-2 px-3">Total</td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtINR(bill.taxable_amount)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtINR(bill.cgst_amount)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtINR(bill.sgst_amount)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtINR(bill.cgst_amount + bill.sgst_amount)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtINR(bill.grand_total)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {bill.notes && (
            <div className="mt-6 border-t border-[#E5E7EB] pt-4">
              <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Notes
              </div>
              <div className="text-sm text-gray-700 mt-1">{bill.notes}</div>
            </div>
          )}

          <div className="mt-8 grid grid-cols-2 gap-6 text-xs text-gray-600">
            <div>
              <div className="font-semibold text-gray-700 mb-1">Terms & Conditions</div>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Goods once sold will not be taken back.</li>
                <li>All disputes subject to Moradabad jurisdiction.</li>
                <li>E. & O. E.</li>
              </ul>
            </div>
            <div className="text-right">
              <div className="h-12" />
              <div className="border-t border-gray-400 inline-block px-8 pt-1 text-gray-700">
                For Swastik Emporium
              </div>
            </div>
          </div>

          <div className="mt-6 text-center text-[11px] text-amber-700 font-display tracking-[0.2em] uppercase">
            ॥ Thank you · Shubh Labh ॥
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between text-gray-700">
      <span>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
