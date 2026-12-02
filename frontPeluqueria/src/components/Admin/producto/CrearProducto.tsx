import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "../../../styles/Admin.css";
import { apiFetch } from "../../../shared/apiFetch.ts";
import type { Categoria, Marca } from "../../../types/models";

export default function CrearProducto() {
  const [descripcion, setDescripcion] = useState("");
  const [marcasIds, setMarcasIds] = useState<number[]>([]);
  const [categoriaId, setCategoriaId] = useState<number>();
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const categoriasData = await apiFetch("/categoria");
        setCategorias(categoriasData.data || []);

        const marcasData = await apiFetch("/marca");
        setMarcas(marcasData.data || []);
      } catch (err: any) {
        setError("Error al cargar categorías o marcas:" + err.message);
      }
    };

    fetchData();
  }, []);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    let idProducto: number;
    try {
      const payload = { descripcion, categoria: categoriaId };
      const data = await apiFetch("/producto", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      idProducto = data.data.idProducto;
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
      return;
    }

    // El producto ya quedó creado: si falla la asociación de marcas, no hay que
    // reintentar el alta (duplicaría el producto) sino completar las marcas editándolo.
    try {
      const data2 = await apiFetch(`/prodMar/${idProducto}`,
        {
          method: "POST",
          body: JSON.stringify({ marcasIds }),
        },
      );

      setSuccess(data2.message);
      setTimeout(() => navigate("/producto"), 1500);
    } catch (err: any) {
      setError(
        `El producto se creó, pero no se pudieron asociar las marcas (${err.message}). ` +
          "No lo vuelvas a crear: te llevamos a editarlo para completar las marcas.",
      );
      setTimeout(() => navigate(`/producto/actualizar/${idProducto}`), 4000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-servicio my-4 container-fluid">
      <motion.div
        className="card p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2>Crear Producto</h2>
          <button
            className="btn btn-secondary"
            onClick={() => navigate("/producto")}
          >
            Volver
          </button>
        </div>

        {error && <p className="text-danger">Error: {error}</p>}
        {success && <p className="text-success">{success}</p>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="descripcion" className="form-label">
              Descripción del producto
            </label>
            <input
              type="text"
              id="descripcion"
              className="form-control"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Categoría</label>
            <select
              className="form-select"
              value={categoriaId}
              onChange={(e) => setCategoriaId(Number(e.target.value))}
              required
            >
              <option value="">Seleccionar categoría</option>
              {categorias.map((c) => (
                <option key={c.idCategoria} value={c.idCategoria}>
                  {c.nombreCategoria}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label">Marcas</label>
            <div className="d-flex flex-wrap gap-2">
              {marcas.map((m) => (
                <div key={m.idMarca} className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    value={m.idMarca}
                    checked={marcasIds.includes(m.idMarca)}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setMarcasIds((prev) =>
                        prev.includes(id)
                          ? prev.filter((pid) => pid !== id)
                          : [...prev, id],
                      );
                    }}
                  />
                  <label className="form-check-label">{m.nombre}</label>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Creando..." : "Crear Producto"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
