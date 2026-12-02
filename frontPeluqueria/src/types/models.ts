// Modelos de datos que devuelve la API. Cada entidad se define una sola vez acá
// y se reutiliza en todos los componentes.

export type TipoPersona = "cliente" | "peluquero";

export interface Persona {
  idPersona: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  telefono: string;
  type: TipoPersona;
}

// Datos públicos de un peluquero (listado del Home y selección al reservar).
export type Peluquero = Pick<Persona, "idPersona" | "nombre"> & Partial<Persona>;

export interface Servicio {
  codServicio: number;
  nombreServicio: string;
  descripcion?: string;
  cantTurnos: number; // Duración en unidades de turno (45 min)
  precio: number;
  activo?: boolean;
  requiereTono?: boolean;
}

// Datos que se envían para dar de alta un servicio.
export type NuevoServicio = Required<Omit<Servicio, "codServicio">>;

export interface Categoria {
  idCategoria: number;
  nombreCategoria: string;
  productos?: Producto[];
}

export interface Marca {
  idMarca: number;
  nombre: string;
}

export interface Producto {
  idProducto: number;
  descripcion: string;
  activo: boolean;
  categoria: Categoria;
}

// Relación producto-marca.
export interface ProdMar {
  idPM: number;
  producto: Producto;
  marca: Marca;
}

export interface Formula {
  idFormula: number;
  cantidad: number;
  prodMar: ProdMar;
}

export interface Tono {
  idTono: number;
  nombre: string;
  activo?: boolean;
  formulas?: Formula[];
}

export type EstadoAtencion = "pendiente" | "finalizado" | "cancelado";

export interface AtencionServicio {
  idAtSer: number;
  servicio?: Servicio;
}

export interface Atencion {
  idAtencion: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: EstadoAtencion;
  porcentajeDescuento?: number | null;
  cliente?: Persona; // solo viene cuando el endpoint carga la relación
  atencionServicios?: AtencionServicio[];
}
