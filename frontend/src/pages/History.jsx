import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtINR, fmtDate } from "../lib/api";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Search, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function History() {
  const [bills, setBills] = useState([]);
  const [q, setQ] = useState("");
  const [stats, setStats] = useState(null);

  const load = async () => {
    const params = q ? { q } : {};
    const { data } = await api.get("/bills", { params });
    setBills(data);
  };

  const loadStats = async () => {
    const { data } = await api.get("/stats");
    setStats(data);
  };

  useEffect(() => { loadStats(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [q]);

  const remove = async (id) => {
    if (!window.confirm("Delete this bill?")) return;
    await api.delete(`/bills/${id}`);
    toast.success("Bill deleted");
    load();
    loadStats();
  };

  return (
    <div className="px-4 lg:px-8 py-6 max-w-7xl mx-auto" data-testid="history-page">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-tight">
            Bill History
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Search past invoices by customer, phone or invoice number.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Stat label="Bills" value={stats?.total_bills ?? 0} />
          <Stat label="Items" value={stats?.active_items ?? 0} />
          <Stat label="Revenue" value={fmtINR(stats?.total_revenue ?? 0)} accent />
        </div>
      </div>

      <div className="relative max-w-md mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search bills…"
          className="pl-9 bg-white"
          data-testid="bill-search-input"
        />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#FAF9F6] text-left text-xs uppercase tracking-wider text-gray-600">
            <tr>
              <th className="py-3 px-4">Invoice</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {bills.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">
                  No bills yet. Create your first invoice from the Billing screen.
                </td>
              </tr>
            ) : (
              bills.map((b) => (
                <tr
                  key={b.id}
                  className="border-t border-[#F3F4F6] hover:bg-amber-50/40"
                  data-testid={`bill-row-${b.id}`}
                >
                  <td className="py-3 px-4 font-mono font-semibold text-gray-900">
                    {b.invoice_no}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-gray-600">
                    {fmtDate(b.created_at)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900">{b.customer_name}</div>
                    {b.customer_phone && (
                      <div className="text-xs text-gray-500 font-mono">{b.customer_phone}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono">{b.items.length}</td>
                  <td className="py-3 px-4 text-gray-700">{b.payment_mode}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-amber-700">
                    {fmtINR(b.grand_total)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Link to={`/invoice/${b.id}`}>
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`view-bill-${b.id}`}
                        >
                          <Receipt className="w-3 h-3 mr-1" /> View
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => remove(b.id)}
                        data-testid={`delete-bill-${b.id}`}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div
      className={`px-4 py-2 rounded-lg border ${
        accent
          ? "bg-amber-500/10 border-amber-500/30"
          : "bg-white border-[#E5E7EB]"
      }`}
    >
      <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
        {label}
      </div>
      <div
        className={`font-mono font-bold ${
          accent ? "text-amber-700" : "text-gray-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
