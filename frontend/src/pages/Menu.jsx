import { useEffect, useState } from "react";
import { api, fmtINR } from "../lib/api";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

const UNITS = ["pcs", "pkt", "dz", "set", "btl", "kg", "g", "ml", "ltr"];
const DEFAULT_FORM = {
  id: null,
  name: "",
  category: "",
  price: "",
  unit: "pcs",
  hsn: "",
  image_url: "",
  active: true,
};

export default function MenuAdmin() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState("");
  const [activeCat, setActiveCat] = useState("All");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);

  const load = async () => {
    const params = { active_only: false };
    if (activeCat !== "All") params.category = activeCat;
    if (q) params.q = q;
    const { data } = await api.get("/menu", { params });
    setItems(data);
  };

  const loadCats = async () => {
    const { data } = await api.get("/categories");
    setCategories(["All", ...data]);
  };

  useEffect(() => { loadCats(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [q, activeCat]);

  const openCreate = () => {
    setForm(DEFAULT_FORM);
    setOpen(true);
  };

  const openEdit = (it) => {
    setForm({
      id: it.id,
      name: it.name,
      category: it.category,
      price: it.price,
      unit: it.unit,
      hsn: it.hsn || "",
      active: it.active,
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.category.trim() || form.price === "") {
      toast.error("Name, category and price are required");
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      unit: form.unit,
      hsn: form.hsn || null,
      image_url: form.image_url || null,
      active: form.active,
    };
    try {
      if (form.id) {
        await api.put(`/menu/${form.id}`, payload);
        toast.success("Item updated");
      } else {
        await api.post("/menu", payload);
        toast.success("Item added");
      }
      setOpen(false);
      load();
      loadCats();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Save failed");
    }
  };

  const remove = async (it) => {
    if (!window.confirm(`Delete "${it.name}"?`)) return;
    await api.delete(`/menu/${it.id}`);
    toast.success("Item deleted");
    load();
    loadCats();
  };

  return (
    <div className="px-4 lg:px-8 py-6 max-w-7xl mx-auto" data-testid="menu-admin-page">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-tight">
            Manage Menu
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Add or edit pooja items, prices and HSN codes.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={openCreate}
              className="bg-amber-500 hover:bg-amber-600 text-white"
              data-testid="add-item-btn"
            >
              <Plus className="w-4 h-4 mr-1" /> Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
                {form.id ? "Edit Item" : "Add Item"}
              </DialogTitle>
              <DialogDescription>
                Manage pooja item details — name, category, price, unit and HSN code.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  data-testid="form-name"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Category</Label>
                  <Input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Agarbatti & Dhoop"
                    list="cat-list"
                    data-testid="form-category"
                  />
                  <datalist id="cat-list">
                    {categories
                      .filter((c) => c !== "All")
                      .map((c) => (
                        <option key={c} value={c} />
                      ))}
                  </datalist>
                </div>
                <div>
                  <Label>Price (₹)</Label>
                  <Input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    data-testid="form-price"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Unit</Label>
                  <Select
                    value={form.unit}
                    onValueChange={(v) => setForm({ ...form, unit: v })}
                  >
                    <SelectTrigger data-testid="form-unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNITS.map((u) => (
                        <SelectItem key={u} value={u}>{u}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>HSN</Label>
                  <Input
                    value={form.hsn}
                    onChange={(e) => setForm({ ...form, hsn: e.target.value })}
                    placeholder="Optional"
                    data-testid="form-hsn"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  data-testid="form-active"
                />
                Active (visible in POS)
              </label>
              <div>
                <Label>Image URL <span className="text-[10px] text-gray-500 font-normal">(optional — paste any image link; file upload coming later)</span></Label>
                <Input
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://…/photo.jpg"
                  data-testid="form-image-url"
                />
                {form.image_url ? (
                  <div className="mt-2 w-24 h-24 rounded-md border border-[#E5E7EB] overflow-hidden bg-amber-50">
                    <img
                      src={form.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={save}
                className="bg-amber-500 hover:bg-amber-600 text-white"
                data-testid="form-save-btn"
              >
                {form.id ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search items…"
            className="pl-9 bg-white"
            data-testid="menu-search-input"
          />
        </div>
        <div className="w-full md:w-56">
          <Select value={activeCat} onValueChange={setActiveCat}>
            <SelectTrigger data-testid="menu-cat-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#FAF9F6] text-left text-xs uppercase tracking-wider text-gray-600">
            <tr>
              <th className="py-3 px-4 w-14">Img</th>
              <th className="py-3 px-4">Item</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">HSN</th>
              <th className="py-3 px-4">Unit</th>
              <th className="py-3 px-4 text-right">Price</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-500">
                  No items.
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr
                  key={it.id}
                  className="border-t border-[#F3F4F6] hover:bg-amber-50/40"
                  data-testid={`menu-row-${it.id}`}
                >
                  <td className="py-2 px-4">
                    <div className="w-10 h-10 rounded-md bg-amber-50 border border-amber-100 overflow-hidden flex items-center justify-center">
                      {it.image_url ? (
                        <img
                          src={it.image_url}
                          alt={it.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      ) : (
                        <span className="text-amber-400 font-display">ॐ</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-gray-900">{it.name}</td>
                  <td className="py-3 px-4 text-gray-700">{it.category}</td>
                  <td className="py-3 px-4 font-mono text-xs text-gray-600">
                    {it.hsn || "-"}
                  </td>
                  <td className="py-3 px-4 font-mono text-gray-700">{it.unit}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">
                    {fmtINR(it.price)}
                  </td>
                  <td className="py-3 px-4">
                    {it.active ? (
                      <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-full">
                        Hidden
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(it)}
                        data-testid={`edit-item-${it.id}`}
                      >
                        <Pencil className="w-3 h-3 mr-1" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => remove(it)}
                        data-testid={`delete-item-${it.id}`}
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
