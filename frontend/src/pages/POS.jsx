import { useEffect, useMemo, useState } from "react";
import { api, fmtINR } from "../lib/api";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Plus, Minus, Trash2, Search, ShoppingBag, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const PAYMENT_MODES = ["Cash", "UPI", "Card", "Credit"];

export default function POS() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCat, setActiveCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({ name: "Walk-in Customer", phone: "", address: "" });
  const [discount, setDiscount] = useState(0);
  const [cgstRate, setCgstRate] = useState(0);
  const [sgstRate, setSgstRate] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const loadCategories = async () => {
    const { data } = await api.get("/categories");
    setCategories(["All", ...data]);
  };

  const loadItems = async () => {
    const params = {};
    if (activeCat && activeCat !== "All") params.category = activeCat;
    if (query) params.q = query;
    const { data } = await api.get("/menu", { params });
    setItems(data);
  };

  useEffect(() => { loadCategories(); }, []);
  useEffect(() => {
    const t = setTimeout(loadItems, 150);
    return () => clearTimeout(t);
  }, [activeCat, query]);

  const addToCart = (it) => {
    setCart((prev) => {
      const ex = prev.find((p) => p.item_id === it.id);
      if (ex) {
        return prev.map((p) =>
          p.item_id === it.id ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          item_id: it.id,
          name: it.name,
          price: it.price,
          quantity: 1,
          unit: it.unit,
          hsn: it.hsn,
        },
      ];
    });
  };

  const updateQty = (id, q) => {
    if (q <= 0) {
      setCart((prev) => prev.filter((p) => p.item_id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((p) => (p.item_id === id ? { ...p, quantity: q } : p))
    );
  };

  const updatePrice = (id, price) => {
    setCart((prev) =>
      prev.map((p) =>
        p.item_id === id ? { ...p, price: Math.max(0, Number(price) || 0) } : p
      )
    );
  };

  const removeFromCart = (id) =>
    setCart((prev) => prev.filter((p) => p.item_id !== id));

  const totals = useMemo(() => {
    const subtotal = cart.reduce((s, p) => s + p.price * p.quantity, 0);
    const taxable = Math.max(subtotal - (Number(discount) || 0), 0);
    const cgst = (taxable * (Number(cgstRate) || 0)) / 100;
    const sgst = (taxable * (Number(sgstRate) || 0)) / 100;
    const grand = taxable + cgst + sgst;
    return { subtotal, taxable, cgst, sgst, grand };
  }, [cart, discount, cgstRate, sgstRate]);

  const generateBill = async () => {
    if (cart.length === 0) {
      toast.error("Add at least one item to the bill.");
      return;
    }
    if (!customer.name.trim()) {
      toast.error("Customer name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer_name: customer.name.trim(),
        customer_phone: customer.phone || null,
        customer_address: customer.address || null,
        items: cart.map((c) => ({
          item_id: c.item_id,
          name: c.name,
          price: Number(c.price),
          quantity: Number(c.quantity),
          unit: c.unit || "pcs",
          hsn: c.hsn || null,
          line_total: Number(c.price) * Number(c.quantity),
        })),
        discount: Number(discount) || 0,
        cgst_rate: Number(cgstRate) || 0,
        sgst_rate: Number(sgstRate) || 0,
        payment_mode: paymentMode,
        notes: notes || null,
      };
      const { data } = await api.post("/bills", payload);
      toast.success(`Invoice ${data.invoice_no} generated`);
      navigate(`/invoice/${data.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not generate bill");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-[calc(100vh-68px)] flex overflow-hidden" data-testid="pos-page">
      {/* LEFT — items grid */}
      <section className="flex-1 flex flex-col h-full border-r border-[#E5E7EB] bg-[#FAF9F6] overflow-hidden">
        <div className="p-4 lg:p-6 pb-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-gray-900 tracking-tight">
              Pooja Items
            </h2>
            <span className="text-xs text-gray-500 font-mono">
              {items.length} items
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search agarbatti, diya, kalash…"
                className="pl-9 bg-white border-[#E5E7EB] focus-visible:ring-amber-500"
                data-testid="item-search-input"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 no-scrollbar">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCat(c)}
                data-testid={`cat-chip-${c}`}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 ${
                  activeCat === c
                    ? "bg-amber-500 border-amber-500 text-white"
                    : "bg-white border-[#E5E7EB] text-gray-700 hover:border-amber-400 hover:text-amber-700"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 lg:px-6 pb-6">
          {items.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              No items found. Add some in Menu.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {items.map((it) => (
                <button
                  key={it.id}
                  onClick={() => addToCart(it)}
                  data-testid={`item-card-${it.id}`}
                  className="group text-left bg-white border border-[#E5E7EB] rounded-lg p-3 hover:border-amber-400 hover:bg-amber-50 active:scale-[0.98] transition-all duration-150"
                >
                  <div className="aspect-[4/3] w-full mb-2 rounded-md bg-amber-50 border border-amber-100 overflow-hidden flex items-center justify-center">
                    {it.image_url ? (
                      <img
                        src={it.image_url}
                        alt={it.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                      />
                    ) : (
                      <span className="text-3xl font-display text-amber-400">ॐ</span>
                    )}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-amber-700 font-semibold">
                    {it.category}
                  </div>
                  <div className="mt-1 font-semibold text-gray-900 leading-snug line-clamp-2 min-h-[40px]">
                    {it.name}
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <div className="font-mono font-bold text-gray-900">
                      {fmtINR(it.price)}
                      <span className="text-[10px] text-gray-500 ml-1">/{it.unit}</span>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-gray-100 group-hover:bg-amber-500 group-hover:text-white text-gray-700 flex items-center justify-center transition-colors">
                      <Plus className="w-4 h-4" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* RIGHT — bill */}
      <aside
        className="w-full md:w-[420px] lg:w-[460px] flex flex-col h-full bg-white"
        data-testid="bill-pane"
      >
        <div className="p-4 lg:p-6 border-b border-[#E5E7EB]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-gray-900">Active Bill</h3>
            <Badge variant="outline" className="font-mono">
              <ShoppingBag className="w-3 h-3 mr-1" />
              {cart.length}
            </Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">
                Customer
              </Label>
              <Input
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                placeholder="Customer name"
                className="h-8 text-sm"
                data-testid="customer-name-input"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">
                Phone
              </Label>
              <Input
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                placeholder="Optional"
                className="h-8 text-sm"
                data-testid="customer-phone-input"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="text-center py-20 px-6 text-gray-500">
              <ShoppingBag className="w-10 h-10 mx-auto text-gray-300" />
              <div className="mt-3 text-sm">Click items to add to bill.</div>
            </div>
          ) : (
            <ul className="divide-y divide-[#F3F4F6]">
              {cart.map((c) => (
                <li
                  key={c.item_id}
                  className="px-4 py-3"
                  data-testid={`cart-line-${c.item_id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-gray-900 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-gray-500 font-mono">
                        {fmtINR(c.price)} / {c.unit}
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromCart(c.item_id)}
                      data-testid={`remove-line-${c.item_id}`}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updateQty(c.item_id, c.quantity - 1)}
                        data-testid={`qty-dec-${c.item_id}`}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <Input
                        value={c.quantity}
                        onChange={(e) =>
                          updateQty(c.item_id, Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-7 w-12 text-center px-1 font-mono text-sm"
                        data-testid={`qty-input-${c.item_id}`}
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updateQty(c.item_id, c.quantity + 1)}
                        data-testid={`qty-inc-${c.item_id}`}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-gray-500">₹</span>
                      <Input
                        value={c.price}
                        onChange={(e) => updatePrice(c.item_id, e.target.value)}
                        className="h-7 w-20 text-right px-1 font-mono text-sm"
                        data-testid={`price-input-${c.item_id}`}
                      />
                      <span className="font-mono font-bold text-sm w-20 text-right">
                        {fmtINR(c.price * c.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-[#E5E7EB] bg-[#FAF9F6] p-4 lg:p-5 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">Disc ₹</Label>
              <Input
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="h-8 text-sm"
                data-testid="discount-input"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">CGST %</Label>
              <Input
                type="number"
                value={cgstRate}
                onChange={(e) => setCgstRate(e.target.value)}
                className="h-8 text-sm"
                data-testid="cgst-input"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">SGST %</Label>
              <Input
                type="number"
                value={sgstRate}
                onChange={(e) => setSgstRate(e.target.value)}
                className="h-8 text-sm"
                data-testid="sgst-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">Payment</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger className="h-8 text-sm" data-testid="payment-mode-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_MODES.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-500">Address</Label>
              <Input
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                placeholder="Optional"
                className="h-8 text-sm"
                data-testid="customer-address-input"
              />
            </div>
          </div>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            rows={2}
            className="text-sm resize-none"
            data-testid="notes-input"
          />

          <Separator />

          <div className="space-y-1 text-sm">
            <Row label="Subtotal" value={fmtINR(totals.subtotal)} />
            <Row label="Discount" value={`- ${fmtINR(Number(discount) || 0)}`} />
            <Row label="Taxable" value={fmtINR(totals.taxable)} />
            <Row label={`CGST (${cgstRate || 0}%)`} value={fmtINR(totals.cgst)} />
            <Row label={`SGST (${sgstRate || 0}%)`} value={fmtINR(totals.sgst)} />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2">
            <span className="font-display font-bold text-gray-900">Grand Total</span>
            <span
              className="font-mono font-extrabold text-xl text-amber-700"
              data-testid="grand-total"
            >
              {fmtINR(totals.grand)}
            </span>
          </div>

          <Button
            onClick={generateBill}
            disabled={submitting || cart.length === 0}
            className="w-full h-12 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold tracking-wide transition-all duration-150 active:scale-[0.99]"
            data-testid="generate-bill-btn"
          >
            <IndianRupee className="w-4 h-4 mr-1" />
            {submitting ? "Generating…" : "Generate Bill"}
          </Button>
        </div>
      </aside>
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
