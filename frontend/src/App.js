import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppShell from "@/components/AppShell";
import POS from "@/pages/POS";
import History from "@/pages/History";
import MenuAdmin from "@/pages/Menu";
import Invoice from "@/pages/Invoice";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<POS />} />
            <Route path="/history" element={<History />} />
            <Route path="/menu" element={<MenuAdmin />} />
            <Route path="/invoice/:id" element={<Invoice />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </div>
  );
}

export default App;
