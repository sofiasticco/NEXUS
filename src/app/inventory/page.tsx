
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  getAll,
  putOne,
  putMany,
  removeOne,
} from "@/lib/nexusDB";

type Product = {
  id: number;
  name: string;
  category: string;
  venue: string;
  supplierId: number | null;
  quantity: number;
  minStock: number;
  unit: string;
  cost: number;
};

type Supplier = {
  id: number;
  name: string;
  contact: string;
  email: string;
  phone: string;
  category: string;
};

type Movement = {
  id: number;
  productId: number;
  productName: string;
  venue: string;
  type: "Stock in" | "Stock out" | "Adjustment";
  quantity: number;
  date: string;
  note: string;
};

const PRODUCT_KEY = "nexus-inventory-v1";
const SUPPLIER_KEY = "nexus-suppliers-v1";
const MOVEMENT_KEY = "nexus-stock-movements-v1";

const venues = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const categories = [
  "Spirits",
  "Beer",
  "Wine",
  "Soft Drinks",
  "Food",
  "Other",
];

const units = ["Units", "Bottles", "Cases", "Boxes", "Kg", "Litres"];

const initialSuppliers: Supplier[] = [
  {
    id: 1,
    name: "Distribuciones Central",
    contact: "Carlos Martín",
    email: "central@example.com",
    phone: "600 111 222",
    category: "Beverages",
  },
  {
    id: 2,
    name: "Premium Drinks Co.",
    contact: "Laura Gómez",
    email: "premium@example.com",
    phone: "600 333 444",
    category: "Spirits",
  },
  {
    id: 3,
    name: "Fresh Food Supply",
    contact: "Miguel Torres",
    email: "fresh@example.com",
    phone: "600 555 666",
    category: "Food",
  },
  {
    id: 4,
    name: "Bebidas del Sur",
    contact: "Ana López",
    email: "sur@example.com",
    phone: "600 777 888",
    category: "Beverages",
  },
];

const initialProducts: Product[] = [
  { id: 1, name: "Vodka Premium", category: "Spirits", venue: "AURA", supplierId: 2, quantity: 42, minStock: 15, unit: "Bottles", cost: 18 },
  { id: 2, name: "Gin London Dry", category: "Spirits", venue: "AURA", supplierId: 2, quantity: 28, minStock: 12, unit: "Bottles", cost: 16 },
  { id: 3, name: "Rum Blanco", category: "Spirits", venue: "TROPIC", supplierId: 4, quantity: 9, minStock: 12, unit: "Bottles", cost: 14 },
  { id: 4, name: "Tequila Silver", category: "Spirits", venue: "TROPIC", supplierId: 2, quantity: 18, minStock: 10, unit: "Bottles", cost: 22 },
  { id: 5, name: "Beer Lager", category: "Beer", venue: "LA FLACA", supplierId: 1, quantity: 120, minStock: 40, unit: "Units", cost: 1.2 },
  { id: 6, name: "Energy Drink", category: "Soft Drinks", venue: "NEXT LEVEL", supplierId: 1, quantity: 14, minStock: 30, unit: "Units", cost: 1.1 },
  { id: 7, name: "Whisky Premium", category: "Spirits", venue: "GOOD", supplierId: 2, quantity: 21, minStock: 10, unit: "Bottles", cost: 25 },
  { id: 8, name: "Water", category: "Soft Drinks", venue: "FOREST", supplierId: 1, quantity: 80, minStock: 25, unit: "Units", cost: 0.35 },
  { id: 9, name: "Champagne", category: "Wine", venue: "AURA", supplierId: 2, quantity: 7, minStock: 8, unit: "Bottles", cost: 32 },
  { id: 10, name: "Soft Drinks Mix", category: "Soft Drinks", venue: "TROPIC", supplierId: 4, quantity: 55, minStock: 20, unit: "Units", cost: 0.8 },
  { id: 11, name: "Snacks Selection", category: "Food", venue: "LA FLACA", supplierId: 3, quantity: 6, minStock: 10, unit: "Boxes", cost: 12 },
  { id: 12, name: "Beer Craft", category: "Beer", venue: "FOREST", supplierId: 1, quantity: 36, minStock: 15, unit: "Units", cost: 1.8 },
];

const emptyProduct = {
  name: "",
  category: "Spirits",
  venue: "AURA",
  supplierId: "",
  quantity: "0",
  minStock: "10",
  unit: "Bottles",
  cost: "",
};

const emptySupplier = {
  name: "",
  contact: "",
  email: "",
  phone: "",
  category: "Beverages",
};

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "var(--background)",
    color: "var(--foreground)",
    padding: "32px",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: 1450,
    margin: "0 auto",
  },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
    marginBottom: 30,
  },
  backLink: {
    color: "var(--gold)",
    textDecoration: "none",
    fontSize: 13,
    fontWeight: 600,
  },
  eyebrow: {
    color: "var(--gold)",
    fontSize: 11,
    letterSpacing: 3,
    fontWeight: 700,
    marginBottom: 9,
  },
  title: {
    fontSize: 32,
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.04em",
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: 14,
    marginTop: 9,
    lineHeight: 1.5,
  },
  button: {
    background: "var(--gold)",
    color: "#17130B",
    border: "1px solid var(--gold)",
    borderRadius: 8,
    padding: "11px 16px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    background: "var(--surface)",
    color: "var(--gold)",
    border: "1px solid var(--border-gold)",
    borderRadius: 8,
    padding: "9px 13px",
    fontSize: 12,
    cursor: "pointer",
  },
  dangerButton: {
    background: "var(--surface)",
    color: "#D97878",
    border: "1px solid rgba(217,120,120,0.4)",
    borderRadius: 8,
    padding: "7px 10px",
    fontSize: 11,
    cursor: "pointer",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 15,
    margin: "28px 0",
  },
  card: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: 20,
  },
  cardLabel: {
    color: "var(--text-secondary)",
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 13,
  },
  cardValue: {
    color: "var(--gold-light)",
    fontSize: 27,
    fontWeight: 700,
  },
  cardNote: {
    color: "var(--text-muted)",
    fontSize: 11,
    marginTop: 8,
  },
  section: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: 22,
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 700,
    margin: "0 0 18px",
  },
  filters: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },
  input: {
    background: "var(--background-secondary)",
    color: "var(--foreground)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "10px 12px",
    fontSize: 12,
    minWidth: 130,
    outline: "none",
  },
  tableWrap: {
    width: "100%",
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: 900,
    fontSize: 12,
  },
  th: {
    color: "var(--text-secondary)",
    textAlign: "left",
    padding: "13px 11px",
    borderBottom: "1px solid var(--border)",
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "14px 11px",
    borderBottom: "1px solid var(--border)",
    color: "var(--foreground)",
    whiteSpace: "nowrap",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.72)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    zIndex: 10000,
    overflowY: "auto",
  },
  modal: {
    background: "var(--background-secondary)",
    border: "1px solid var(--border-gold)",
    borderRadius: 14,
    padding: 25,
    width: "100%",
    maxWidth: 600,
    maxHeight: "90vh",
    overflowY: "auto",
    color: "var(--foreground)",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 14,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
  },
  fieldLabel: {
    color: "var(--text-secondary)",
    fontSize: 11,
    fontWeight: 600,
  },
  fullWidth: {
    gridColumn: "1 / -1",
  },
  badge: {
    display: "inline-block",
    padding: "5px 8px",
    borderRadius: 20,
    fontSize: 10,
    fontWeight: 700,
  },
};

function readLegacyData<T>(key: string): T[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch (error) {
    console.error(`Could not migrate legacy data from ${key}:`, error);
    return null;
  }
}

let inventoryInitPromise: Promise<{
  products: Product[];
  suppliers: Supplier[];
  movements: Movement[];
}> | null = null;

async function initializeInventory() {
  if (inventoryInitPromise) return inventoryInitPromise;

  inventoryInitPromise = (async () => {
    const [storedProducts, storedSuppliers, storedMovements] =
      await Promise.all([
        getAll<Product>("products"),
        getAll<Supplier>("suppliers"),
        getAll<Movement>("movements"),
      ]);

    let products = storedProducts;
    let suppliers = storedSuppliers;
    let movements = storedMovements;

    if (products.length === 0) {
      const legacyProducts = readLegacyData<Product>(PRODUCT_KEY);
      products = legacyProducts ?? initialProducts;

      await putMany<Product>("products", products);

      if (legacyProducts) {
        localStorage.removeItem(PRODUCT_KEY);
      }
    }

    if (suppliers.length === 0) {
      const legacySuppliers = readLegacyData<Supplier>(SUPPLIER_KEY);
      suppliers = legacySuppliers ?? initialSuppliers;

      await putMany<Supplier>("suppliers", suppliers);

      if (legacySuppliers) {
        localStorage.removeItem(SUPPLIER_KEY);
      }
    }

    if (movements.length === 0) {
      const legacyMovements = readLegacyData<Movement>(MOVEMENT_KEY);
      movements = legacyMovements ?? [];

      if (movements.length > 0) {
        await putMany<Movement>("movements", movements);
      }

      if (legacyMovements) {
        localStorage.removeItem(MOVEMENT_KEY);
      }
    }

    return { products, suppliers, movements };
  })().catch((error) => {
    inventoryInitPromise = null;
    throw error;
  });

  return inventoryInitPromise;
}

function getNextId(items: { id: number }[]) {
  return Math.max(0, ...items.map((item) => item.id)) + 1;
}

function todayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showProductForm, setShowProductForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showStockForm, setShowStockForm] = useState(false);

  const [productForm, setProductForm] = useState({ ...emptyProduct });
  const [supplierForm, setSupplierForm] = useState({ ...emptySupplier });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockType, setStockType] = useState<"Stock in" | "Stock out">("Stock in");
  const [stockAmount, setStockAmount] = useState("1");
  const [stockNote, setStockNote] = useState("");

  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All venues");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [stockFilter, setStockFilter] = useState("All stock");

  useEffect(() => {
    let active = true;

    initializeInventory()
      .then((data) => {
        if (!active) return;

        setProducts(data.products);
        setSuppliers(data.suppliers);
        setMovements(
          [...data.movements].sort((a, b) => b.id - a.id)
        );
        setLoaded(true);
      })
      .catch((error) => {
        console.error("Error loading NEXUS inventory:", error);

        if (active) {
          window.alert(
            "No se ha podido cargar el inventario. Comprueba la base de datos y recarga la página."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const totalUnits = useMemo(
    () => products.reduce((sum, product) => sum + product.quantity, 0),
    [products]
  );

  const stockValue = useMemo(
    () =>
      products.reduce(
        (sum, product) => sum + product.quantity * product.cost,
        0
      ),
    [products]
  );

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.quantity <= product.minStock),
    [products]
  );

  const outOfStock = useMemo(
    () => products.filter((product) => product.quantity === 0),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const term = search.toLowerCase().trim();

      const matchesSearch =
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term);

      const matchesVenue =
        venueFilter === "All venues" || product.venue === venueFilter;

      const matchesCategory =
        categoryFilter === "All categories" ||
        product.category === categoryFilter;

      const matchesStock =
        stockFilter === "All stock" ||
        (stockFilter === "Low stock" &&
          product.quantity > 0 &&
          product.quantity <= product.minStock) ||
        (stockFilter === "In stock" &&
          product.quantity > product.minStock) ||
        (stockFilter === "Out of stock" && product.quantity === 0);

      return (
        matchesSearch &&
        matchesVenue &&
        matchesCategory &&
        matchesStock
      );
    });
  }, [products, search, venueFilter, categoryFilter, stockFilter]);

  async function addProduct() {
    if (saving) return;

    const quantity = Number(productForm.quantity);
    const minStock = Number(productForm.minStock);
    const cost = Number(productForm.cost);

    if (!productForm.name.trim()) {
      alert("Introduce el nombre del producto.");
      return;
    }

    if (
      !Number.isFinite(quantity) ||
      !Number.isInteger(quantity) ||
      !Number.isFinite(minStock) ||
      !Number.isInteger(minStock) ||
      !Number.isFinite(cost) ||
      quantity < 0 ||
      minStock < 0 ||
      cost < 0 ||
      productForm.cost.trim() === ""
    ) {
      alert("Introduce cantidades enteras y costes válidos.");
      return;
    }

    const newProduct: Product = {
      id: getNextId(products),
      name: productForm.name.trim(),
      category: productForm.category,
      venue: productForm.venue,
      supplierId: productForm.supplierId
        ? Number(productForm.supplierId)
        : null,
      quantity,
      minStock,
      unit: productForm.unit,
      cost,
    };

    const initialMovement: Movement | null =
      quantity > 0
        ? {
            id: getNextId(movements),
            productId: newProduct.id,
            productName: newProduct.name,
            venue: newProduct.venue,
            type: "Adjustment",
            quantity,
            date: todayString(),
            note: "Initial stock",
          }
        : null;

    setSaving(true);

    try {
      await putOne<Product>("products", newProduct);

      if (initialMovement) {
        await putOne<Movement>("movements", initialMovement);
        setMovements((previous) => [initialMovement, ...previous]);
      }

      setProducts((previous) => [newProduct, ...previous]);
      setProductForm({ ...emptyProduct });
      setShowProductForm(false);
    } catch (error) {
      console.error("Could not save product:", error);

      try {
        const freshProducts = await getAll<Product>("products");
        const freshMovements = await getAll<Movement>("movements");
        setProducts(freshProducts);
        setMovements(freshMovements);
      } catch (reloadError) {
        console.error("Could not reload inventory:", reloadError);
      }

      alert("No se ha podido guardar el producto. Comprueba el inventario.");
    } finally {
      setSaving(false);
    }
  }

  async function addSupplier() {
    if (saving) return;

    if (!supplierForm.name.trim()) {
      alert("Introduce el nombre del proveedor.");
      return;
    }

    const newSupplier: Supplier = {
      id: getNextId(suppliers),
      name: supplierForm.name.trim(),
      contact: supplierForm.contact.trim(),
      email: supplierForm.email.trim(),
      phone: supplierForm.phone.trim(),
      category: supplierForm.category,
    };

    setSaving(true);

    try {
      await putOne<Supplier>("suppliers", newSupplier);
      setSuppliers((previous) => [newSupplier, ...previous]);
      setSupplierForm({ ...emptySupplier });
      setShowSupplierForm(false);
    } catch (error) {
      console.error("Could not save supplier:", error);
      alert("No se ha podido guardar el proveedor.");
    } finally {
      setSaving(false);
    }
  }

  function openStockForm(
    product: Product,
    type: "Stock in" | "Stock out"
  ) {
    setSelectedProduct(product);
    setStockType(type);
    setStockAmount("1");
    setStockNote("");
    setShowStockForm(true);
  }

  async function registerStockMovement() {
    if (!selectedProduct || saving) return;

    const amount = Number(stockAmount);

    if (!Number.isInteger(amount) || amount <= 0) {
      alert("Introduce una cantidad entera mayor que cero.");
      return;
    }

    const currentProduct = products.find(
      (product) => product.id === selectedProduct.id
    );

    if (!currentProduct) {
      alert("No se ha encontrado el producto.");
      return;
    }

    const updatedQuantity =
      stockType === "Stock in"
        ? currentProduct.quantity + amount
        : currentProduct.quantity - amount;

    if (updatedQuantity < 0) {
      alert("No hay suficiente stock para realizar esta salida.");
      return;
    }

    const updatedProduct: Product = {
      ...currentProduct,
      quantity: updatedQuantity,
    };

    const movement: Movement = {
      id: getNextId(movements),
      productId: currentProduct.id,
      productName: currentProduct.name,
      venue: currentProduct.venue,
      type: stockType,
      quantity: amount,
      date: todayString(),
      note: stockNote.trim() || "Manual stock movement",
    };

    setSaving(true);

    try {
      await putOne<Product>("products", updatedProduct);
      await putOne<Movement>("movements", movement);

      setProducts((previous) =>
        previous.map((product) =>
          product.id === updatedProduct.id ? updatedProduct : product
        )
      );

      setMovements((previous) => [movement, ...previous]);
      setShowStockForm(false);
      setSelectedProduct(null);
    } catch (error) {
      console.error("Could not register stock movement:", error);

      alert(
        "No se ha podido completar el movimiento. Se actualizará la información desde la base de datos."
      );

      try {
        const [freshProducts, freshMovements] = await Promise.all([
          getAll<Product>("products"),
          getAll<Movement>("movements"),
        ]);

        setProducts(freshProducts);
        setMovements(
          [...freshMovements].sort((a, b) => b.id - a.id)
        );
      } catch (reloadError) {
        console.error("Could not reload inventory:", reloadError);
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (saving) return;

    const confirmed = window.confirm(
      `¿Eliminar ${product.name} del inventario? El historial de movimientos se conservará.`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      await removeOne("products", product.id);

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );
    } catch (error) {
      console.error("Could not delete product:", error);
      alert("No se ha podido eliminar el producto.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSupplier(supplier: Supplier) {
    if (saving) return;

    const linkedProducts = products.filter(
      (product) => product.supplierId === supplier.id
    );

    if (linkedProducts.length > 0) {
      alert(
        "Este proveedor está asociado a productos. Cambia primero sus proveedores."
      );
      return;
    }

    if (!window.confirm(`¿Eliminar al proveedor ${supplier.name}?`)) return;

    setSaving(true);

    try {
      await removeOne("suppliers", supplier.id);

      setSuppliers((previous) =>
        previous.filter((item) => item.id !== supplier.id)
      );
    } catch (error) {
      console.error("Could not delete supplier:", error);
      alert("No se ha podido eliminar el proveedor.");
    } finally {
      setSaving(false);
    }
  }

  function getSupplierName(id: number | null) {
    if (!id) return "Not assigned";

    return (
      suppliers.find((supplier) => supplier.id === id)?.name ?? "Unknown"
    );
  }

  function badgeForStock(product: Product) {
    if (product.quantity === 0) {
      return {
        label: "Out of stock",
        background: "rgba(217,120,120,0.14)",
        color: "#D97878",
      };
    }

    if (product.quantity <= product.minStock) {
      return {
        label: "Low stock",
        background: "rgba(198,164,91,0.14)",
        color: "var(--gold-light)",
      };
    }

    return {
      label: "In stock",
      background: "rgba(125,180,137,0.14)",
      color: "#65B887",
    };
  }

  if (!loaded) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>
          <p style={{ color: "var(--gold)" }}>
            Loading NEXUS Inventory...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <div style={styles.topBar}>
          <a href="/" style={styles.backLink}>
            ← Back to Dashboard
          </a>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button
              style={styles.secondaryButton}
              onClick={() => setShowSupplierForm(true)}
            >
              + Add Supplier
            </button>

            <button
              style={styles.button}
              onClick={() => setShowProductForm(true)}
            >
              + Add Product
            </button>
          </div>
        </div>

        <header>
          <div style={styles.eyebrow}>
            NEXUS NIGHTLIFE MANAGEMENT SYSTEM
          </div>

          <h1 style={styles.title}>Inventory & Suppliers</h1>

          <p style={styles.subtitle}>
            Monitor stock levels, manage suppliers and control inventory
            across all six venues.
          </p>
        </header>

        {/* KPI CARDS */}
        <section style={styles.kpiGrid}>
          <div style={styles.card}>
            <div style={styles.cardLabel}>Products</div>
            <div style={styles.cardValue}>{products.length}</div>
            <div style={styles.cardNote}>Registered inventory items</div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Total Units</div>
            <div style={styles.cardValue}>
              {totalUnits.toLocaleString("es-ES")}
            </div>
            <div style={styles.cardNote}>Units currently available</div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Inventory Value</div>
            <div style={styles.cardValue}>
              {stockValue.toLocaleString("es-ES", {
                style: "currency",
                currency: "EUR",
                maximumFractionDigits: 2,
              })}
            </div>
            <div style={styles.cardNote}>Estimated purchase value</div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Low Stock Alerts</div>
            <div style={styles.cardValue}>{lowStockProducts.length}</div>
            <div style={styles.cardNote}>
              Products at or below minimum stock
            </div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Suppliers</div>
            <div style={styles.cardValue}>{suppliers.length}</div>
            <div style={styles.cardNote}>Registered suppliers</div>
          </div>
        </section>

        {/* STOCK ALERTS */}
        <section style={styles.section}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <h2 style={styles.sectionTitle}>Stock Alerts</h2>

            <span style={{ color: "var(--gold-light)", fontSize: 12 }}>
              {outOfStock.length} products out of stock
            </span>
          </div>

          {lowStockProducts.length === 0 ? (
            <p style={{ color: "#65B887", fontSize: 13 }}>
              All products are above their minimum stock level.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 10,
              }}
            >
              {lowStockProducts.map((product) => (
                <div
                  key={product.id}
                  style={{
                    background: "var(--background-secondary)",
                    border: "1px solid var(--border-gold)",
                    borderRadius: 9,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      color: "var(--gold-light)",
                      fontWeight: 700,
                      fontSize: 12,
                    }}
                  >
                    {product.name}
                  </div>

                  <div
                    style={{
                      color: "var(--text-secondary)",
                      fontSize: 11,
                      marginTop: 6,
                    }}
                  >
                    {product.venue}
                  </div>

                  <div style={{ marginTop: 10, fontSize: 13 }}>
                    {product.quantity} / {product.minStock} {product.unit}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* INVENTORY TABLE */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Inventory Management</h2>

          <div style={styles.filters}>
            <input
              style={{ ...styles.input, flex: "1 1 180px" }}
              placeholder="Search products..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              style={styles.input}
              value={venueFilter}
              onChange={(event) => setVenueFilter(event.target.value)}
            >
              <option value="All venues">All venues</option>
              {venues.map((venue) => (
                <option key={venue} value={venue}>
                  {venue}
                </option>
              ))}
            </select>

            <select
              style={styles.input}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All categories">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              style={styles.input}
              value={stockFilter}
              onChange={(event) => setStockFilter(event.target.value)}
            >
              <option value="All stock">All stock</option>
              <option value="In stock">In stock</option>
              <option value="Low stock">Low stock</option>
              <option value="Out of stock">Out of stock</option>
            </select>
          </div>

          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Venue</th>
                  <th style={styles.th}>Category</th>
                  <th style={styles.th}>Supplier</th>
                  <th style={styles.th}>Quantity</th>
                  <th style={styles.th}>Min. Stock</th>
                  <th style={styles.th}>Unit Cost</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const badge = badgeForStock(product);

                  return (
                    <tr key={product.id}>
                      <td style={{ ...styles.td, fontWeight: 700 }}>
                        {product.name}
                      </td>

                      <td style={{ ...styles.td, color: "var(--gold)" }}>
                        {product.venue}
                      </td>

                      <td style={styles.td}>{product.category}</td>

                      <td style={styles.td}>
                        {getSupplierName(product.supplierId)}
                      </td>

                      <td style={styles.td}>
                        {product.quantity} {product.unit}
                      </td>

                      <td style={styles.td}>{product.minStock}</td>

                      <td style={styles.td}>
                        {product.cost.toFixed(2)} €
                      </td>

                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.badge,
                            background: badge.background,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td style={styles.td}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            style={styles.secondaryButton}
                            onClick={() => openStockForm(product, "Stock in")}
                            disabled={saving}
                          >
                            + In
                          </button>

                          <button
                            style={styles.secondaryButton}
                            onClick={() => openStockForm(product, "Stock out")}
                            disabled={saving}
                          >
                            − Out
                          </button>

                          <button
                            style={styles.dangerButton}
                            onClick={() => deleteProduct(product)}
                            disabled={saving}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredProducts.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      style={{
                        textAlign: "center",
                        padding: 30,
                        color: "var(--text-secondary)",
                      }}
                    >
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SUPPLIERS */}
        <section style={styles.section}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <h2 style={styles.sectionTitle}>Suppliers Directory</h2>

            <button
              style={styles.secondaryButton}
              onClick={() => setShowSupplierForm(true)}
            >
              + Add Supplier
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            {suppliers.map((supplier) => (
              <div
                key={supplier.id}
                style={{ ...styles.card, padding: 17 }}
              >
                <div
                  style={{
                    color: "var(--gold-light)",
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                >
                  {supplier.name}
                </div>

                <div
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: 11,
                    marginTop: 8,
                  }}
                >
                  {supplier.category}
                </div>

                <div
                  style={{
                    color: "var(--foreground)",
                    fontSize: 12,
                    marginTop: 13,
                  }}
                >
                  {supplier.contact || "No contact specified"}
                </div>

                <div
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: 11,
                    marginTop: 6,
                  }}
                >
                  {supplier.email || "No email"}
                </div>

                <div
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: 11,
                    marginTop: 4,
                  }}
                >
                  {supplier.phone || "No phone"}
                </div>

                <div style={{ marginTop: 14 }}>
                  <button
                    style={styles.dangerButton}
                    onClick={() => deleteSupplier(supplier)}
                    disabled={saving}
                  >
                    Remove supplier
                  </button>
                </div>
              </div>
            ))}
          </div>

          {suppliers.length === 0 && (
            <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>
              No suppliers registered yet.
            </p>
          )}
        </section>

        {/* MOVEMENT HISTORY */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Stock Movement History</h2>

          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Venue</th>
                  <th style={styles.th}>Movement</th>
                  <th style={styles.th}>Quantity</th>
                  <th style={styles.th}>Notes</th>
                </tr>
              </thead>

              <tbody>
                {movements.slice(0, 20).map((movement) => (
                  <tr key={movement.id}>
                    <td style={styles.td}>
                      {movement.date.split("-").reverse().join("/")}
                    </td>

                    <td style={styles.td}>{movement.productName}</td>

                    <td style={{ ...styles.td, color: "var(--gold)" }}>
                      {movement.venue}
                    </td>

                    <td style={styles.td}>{movement.type}</td>

                    <td style={styles.td}>{movement.quantity}</td>

                    <td style={styles.td}>{movement.note}</td>
                  </tr>
                ))}

                {movements.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: "center",
                        padding: 25,
                        color: "var(--text-secondary)",
                      }}
                    >
                      No stock movements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer
          style={{
            color: "var(--text-muted)",
            fontSize: 11,
            textAlign: "center",
            padding: "12px 0 25px",
          }}
        >
          NEXUS NIGHTLIFE MANAGEMENT SYSTEM · INVENTORY & SUPPLIERS
        </footer>
      </div>

      {/* ADD PRODUCT MODAL */}
      {showProductForm && (
        <div
          style={styles.modalOverlay}
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowProductForm(false);
            }
          }}
        >
          <div style={styles.modal}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 22,
              }}
            >
              <div>
                <div style={styles.eyebrow}>INVENTORY MANAGEMENT</div>
                <h2 style={{ margin: 0, fontSize: 21 }}>Add Product</h2>
              </div>

              <button
                style={styles.secondaryButton}
                onClick={() => setShowProductForm(false)}
                disabled={saving}
              >
                ✕ Close
              </button>
            </div>

            <div style={styles.formGrid}>
              <label style={{ ...styles.field, ...styles.fullWidth }}>
                <span style={styles.fieldLabel}>Product Name *</span>
                <input
                  style={styles.input}
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="e.g. Premium Vodka"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Category</span>
                <select
                  style={styles.input}
                  value={productForm.category}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      category: event.target.value,
                    })
                  }
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Venue</span>
                <select
                  style={styles.input}
                  value={productForm.venue}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      venue: event.target.value,
                    })
                  }
                >
                  {venues.map((venue) => (
                    <option key={venue}>{venue}</option>
                  ))}
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Supplier</span>
                <select
                  style={styles.input}
                  value={productForm.supplierId}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      supplierId: event.target.value,
                    })
                  }
                >
                  <option value="">Not assigned</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Unit</span>
                <select
                  style={styles.input}
                  value={productForm.unit}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      unit: event.target.value,
                    })
                  }
                >
                  {units.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Initial Quantity</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  style={styles.input}
                  value={productForm.quantity}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      quantity: event.target.value,
                    })
                  }
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Minimum Stock</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  style={styles.input}
                  value={productForm.minStock}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      minStock: event.target.value,
                    })
                  }
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Unit Cost (€)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={styles.input}
                  value={productForm.cost}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      cost: event.target.value,
                    })
                  }
                  placeholder="0.00"
                />
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 24,
              }}
            >
              <button
                style={styles.secondaryButton}
                onClick={() => setShowProductForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                style={styles.button}
                onClick={addProduct}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD SUPPLIER MODAL */}
      {showSupplierForm && (
        <div
          style={styles.modalOverlay}
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowSupplierForm(false);
            }
          }}
        >
          <div style={styles.modal}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 22,
              }}
            >
              <div>
                <div style={styles.eyebrow}>SUPPLIER MANAGEMENT</div>
                <h2 style={{ margin: 0, fontSize: 21 }}>Add Supplier</h2>
              </div>

              <button
                style={styles.secondaryButton}
                onClick={() => setShowSupplierForm(false)}
                disabled={saving}
              >
                ✕ Close
              </button>
            </div>

            <div style={styles.formGrid}>
              <label style={{ ...styles.field, ...styles.fullWidth }}>
                <span style={styles.fieldLabel}>Company Name *</span>
                <input
                  style={styles.input}
                  value={supplierForm.name}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="Supplier company name"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Contact Person</span>
                <input
                  style={styles.input}
                  value={supplierForm.contact}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      contact: event.target.value,
                    })
                  }
                  placeholder="Full name"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Category</span>
                <select
                  style={styles.input}
                  value={supplierForm.category}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      category: event.target.value,
                    })
                  }
                >
                  <option>Beverages</option>
                  <option>Spirits</option>
                  <option>Food</option>
                  <option>Other</option>
                </select>
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Email</span>
                <input
                  type="email"
                  style={styles.input}
                  value={supplierForm.email}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      email: event.target.value,
                    })
                  }
                  placeholder="email@example.com"
                />
              </label>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Phone</span>
                <input
                  style={styles.input}
                  value={supplierForm.phone}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      phone: event.target.value,
                    })
                  }
                  placeholder="Contact number"
                />
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 24,
              }}
            >
              <button
                style={styles.secondaryButton}
                onClick={() => setShowSupplierForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                style={styles.button}
                onClick={addSupplier}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Supplier"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STOCK MOVEMENT MODAL */}
      {showStockForm && selectedProduct && (
        <div
          style={styles.modalOverlay}
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowStockForm(false);
            }
          }}
        >
          <div style={{ ...styles.modal, maxWidth: 460 }}>
            <div style={styles.eyebrow}>STOCK MOVEMENT</div>

            <h2 style={{ margin: "0 0 8px", fontSize: 21 }}>
              {stockType === "Stock in"
                ? "Register Stock In"
                : "Register Stock Out"}
            </h2>

            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: 12,
                marginBottom: 22,
              }}
            >
              {selectedProduct.name} · {selectedProduct.venue}
            </p>

            <div style={{ ...styles.card, marginBottom: 18 }}>
              <div style={styles.cardLabel}>Current Stock</div>
              <div style={styles.cardValue}>
                {selectedProduct.quantity} {selectedProduct.unit}
              </div>
            </div>

            <label style={styles.field}>
              <span style={styles.fieldLabel}>Movement Type</span>
              <select
                style={styles.input}
                value={stockType}
                onChange={(event) =>
                  setStockType(
                    event.target.value as "Stock in" | "Stock out"
                  )
                }
              >
                <option value="Stock in">Stock in</option>
                <option value="Stock out">Stock out</option>
              </select>
            </label>

            <label style={{ ...styles.field, marginTop: 15 }}>
              <span style={styles.fieldLabel}>Quantity *</span>
              <input
                type="number"
                min="1"
                step="1"
                style={styles.input}
                value={stockAmount}
                onChange={(event) => setStockAmount(event.target.value)}
              />
            </label>

            <label style={{ ...styles.field, marginTop: 15 }}>
              <span style={styles.fieldLabel}>Notes</span>
              <input
                style={styles.input}
                value={stockNote}
                onChange={(event) => setStockNote(event.target.value)}
                placeholder="e.g. New supplier delivery"
              />
            </label>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 24,
              }}
            >
              <button
                style={styles.secondaryButton}
                onClick={() => setShowStockForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                style={styles.button}
                onClick={registerStockMovement}
                disabled={saving}
              >
                {saving ? "Saving..." : "Confirm Movement"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
