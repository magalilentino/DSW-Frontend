import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../shared/apiFetch.ts";
import { useAuth } from "../general/AuthContext.tsx";
import type { Servicio, Peluquero } from "../../types/models";

interface PrecioProps {
  peluquero: Peluquero | null;
  bloquesSeleccionados: { inicio: string; fin: string }[];
  onNextStep: () => void;
  step: number;
  serviciosSeleccionados: Servicio[];
  setServiciosSeleccionados: React.Dispatch<
    React.SetStateAction<Servicio[]>
  >;
  diaSeleccionado: string;
  setStep: React.Dispatch<React.SetStateAction<number>>;
}

export default function Precio({
  peluquero,
  bloquesSeleccionados,
  onNextStep,
  step,
  serviciosSeleccionados,
  setServiciosSeleccionados,
  diaSeleccionado,
  setStep,
}: PrecioProps) {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [infoDescuento, setInfoDescuento] = useState<{ aplica: boolean; porcentaje:number | null }>({ // detalle: any
    aplica: false,
    porcentaje: null,
  });
  const [precioFinal, setPrecioFinal] = useState<number | null>(null);
  const [subtotal, setSubtotal] = useState<number>(0);
  const [aplicarDescuento, setAplicarDescuento] = useState(true);
  const navigate = useNavigate();

  // 1. EFECTO: Verificar descuento al llegar al paso 3 (Resumen)
  useEffect(() => {
    setSubtotal(serviciosSeleccionados.reduce((sum, s) => sum + (s.precio ?? 0), 0));
      if (step === 3 && user && serviciosSeleccionados.length > 0) { // <--- VALIDAMOS QUE EXISTA EL TOKEN
        const payload = {
          servicios: serviciosSeleccionados.map((s) => s.codServicio),
        };
        apiFetch(`/atencion/verificar-descuento/${user.idPersona}`, {
                method: "POST",
                body: JSON.stringify(payload),
              })
                .then((data) => {
                  setSubtotal(data.subtotal);
                  setPrecioFinal(data.precioTotal);
                  setInfoDescuento({
                    aplica: data.aplicaDescuento,
                    porcentaje: data.porcentaje,
                  });
                })
                .catch((err) => console.error("Error al verificar descuento:", err));
            }
          }, [step, serviciosSeleccionados, user]);

  const totalDuracionMin = serviciosSeleccionados.reduce(
    (sum, s) => sum + s.cantTurnos * 45,
    0,
  );
  const horas = Math.floor(totalDuracionMin / 60);
  const minutos = totalDuracionMin % 60;

  const onSelectServicio = (servicio: Servicio) => {
    setServiciosSeleccionados((prev) =>
      prev.some((s) => s.codServicio === servicio.codServicio)
        ? prev.filter((s) => s.codServicio !== servicio.codServicio)
        : [...prev, servicio],
    );
  };

  const confirmarReserva = async () => {
    if (!peluquero || bloquesSeleccionados.length === 0 || serviciosSeleccionados.length === 0 || !diaSeleccionado || !user) {
      alert("Faltan datos para confirmar la reserva.");
      return;
    }

    const payload = {
      clienteId: user?.idPersona,
      peluqueroId: peluquero.idPersona,
      fecha: diaSeleccionado,
      horaInicio: bloquesSeleccionados[0].inicio,
      duracion: totalDuracionMin,
      servicios: serviciosSeleccionados.map((s) => s.codServicio),
      aplicarDescuento: infoDescuento.aplica && aplicarDescuento,
    };

    try {
          // 🚨 5. Reemplazamos por apiFetch limpio sin token manual
          await apiFetch("/atencion/crear", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          
          setStep(4);
          setShowModal(true);
        } catch (err) {
          // Muestra el motivo que informa el backend, por ejemplo si el horario
          // se ocupó mientras el cliente completaba la reserva (409).
          const motivo = err instanceof Error ? err.message : "";
          alert(`No se pudo confirmar la reserva. ${motivo}`.trim());
        }
      };

  const handleContinue = () => {
    if (step === 3) confirmarReserva();
    else onNextStep();
  };

  const isButtonDisabled =
    (step === 1 && serviciosSeleccionados.length === 0) ||
    (step === 2 && !peluquero) ||
    (step === 3 && bloquesSeleccionados.length === 0);

  const closeModalAndGoHome = () => {
    setShowModal(false);
    navigate("/");
  };

  return (
    <div className="col-lg-4">
      <div className="border p-3 rounded">
        <h2 className="mb-2">Resumen</h2>

        {serviciosSeleccionados.map((s) => (
          <div key={s.codServicio} className="d-flex justify-content-between align-items-center mb-2">
            <div>
              <h6>{s.nombreServicio}</h6>
              <small>{s.precio} ARS</small>
            </div>
            {step === 1 && (
              <button type="button" className="servicio-btn selected" onClick={() => onSelectServicio(s)}>-</button>
            )}
          </div>
        ))}

        <hr />
        
        {/* 4. UI DEL DESCUENTO */}
        {infoDescuento.aplica && (
          <div className="alert alert-success p-2 small mb-2">
            <strong>¡Tenés un descuento del {infoDescuento.porcentaje}% desbloqueado!</strong>
            <div className="form-check mt-1">
              <input
                className="form-check-input"
                type="checkbox"
                id="aplicarDescuento"
                checked={aplicarDescuento}
                onChange={(e) => setAplicarDescuento(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="aplicarDescuento">
                Aplicar mi descuento en este turno
              </label>
            </div>
            {!aplicarDescuento && (
              <small className="d-block mt-1">
                Si no lo aplicás ahora, el descuento no se guarda para el próximo turno.
              </small>
            )}
          </div>
        )}

        <div className="d-flex justify-content-between">
            <span>Subtotal:</span>
            <span>{subtotal} ARS</span>
        </div>

        {precioFinal !== null ? (
          <h5 className="mt-2">
            Total (definitivo): {infoDescuento.aplica && !aplicarDescuento ? subtotal : precioFinal} ARS
          </h5>
        ) : (
          <h5 className="mt-2">Total (estimado): {subtotal} ARS</h5>
        )}
        {/* {infoDescuento.aplica && (
            <div className="d-flex justify-content-between text-success">
                <span>Descuento:</span>
                <span>- {montoDescuento} ARS</span>
            </div>
        )}
        <h5 className="mt-2">Total: {totalPrecio} ARS</h5> */}
        
        <small className="d-block">Duración: {horas}h {minutos}min</small>
        {peluquero && <small className="d-block">Peluquero: {peluquero.nombre}</small>}
        {bloquesSeleccionados.length > 0 && (
          <small className="d-block">Horario: {bloquesSeleccionados[0].inicio} - {bloquesSeleccionados[bloquesSeleccionados.length - 1].fin}</small>
        )}
      </div>

      <button className="servicio-continuar-btn mt-3 w-100" disabled={isButtonDisabled} onClick={handleContinue}>
        {step === 3 ? "Confirmar Reserva" : "Continuar"}
      </button>

      {/* MODAL DE ÉXITO (Sin cambios) */}
      {showModal && (
        <>
          <div className="modal-backdrop show" style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1040 }} />
          <div className="modal show d-block" style={{ zIndex: 1050 }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header"><h5 className="modal-title">Reserva Confirmada</h5></div>
                <div className="modal-body"><p>¡Tu reserva se ha confirmado con éxito!</p></div>
                <div className="modal-footer">
                  <button type="button" className="servicio-continuar-btn w-100" onClick={closeModalAndGoHome}>Volver al inicio</button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}