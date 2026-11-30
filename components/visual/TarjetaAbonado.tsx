import type { FormEvent } from "react";

interface Props {
  valor: string;
  onChange: (valor: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Color CSS del cable asignado (muestra) y su nombre ("granate"). */
  colorCable: string;
  nombreColor?: string;
  maxLength?: number;
}

/** Tarjeta de papel sobre marco de cuero. Aspecto del formulario; la lógica está en components/TarjetaAbonado. */
export default function TarjetaAbonado({ valor, onChange, onSubmit, colorCable, nombreColor = "granate", maxLength = 30 }: Props) {
  return (
    <div className="tarjeta-marco">
      <form className="tarjeta-papel" onSubmit={onSubmit}>
        <h1 className="tarjeta-titulo">Tarjeta de abonado</h1>
        <label className="tarjeta-etiqueta" htmlFor="nombre-abonado">
          Nombre del abonado
        </label>
        <input
          id="nombre-abonado"
          className="tarjeta-campo"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          autoFocus
          autoComplete="off"
        />
        <p className="tarjeta-cable">
          <span className="tarjeta-muestra" style={{ background: colorCable }} aria-hidden="true" />
          Tu cable será {nombreColor}
        </p>
        <button type="submit" className="tarjeta-boton">
          Recibir mi cable
        </button>
        <p className="tarjeta-pie">Sin registro: tu nombre solo dura esta sesión.</p>
      </form>
    </div>
  );
}
