import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import './ImprimirCurso.css';

const porHoja = 12;

export default function ImprimirCurso({ curso, alumnos, busy }) {
  const cantidad = alumnos.length;
  const hojas = Math.ceil(cantidad / porHoja);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="primary" disabled={busy || !cantidad}
        onClick={() => window.print()}>
        <Printer size={19} /> Imprimir QR del curso
      </button>
      <span className="text-sm text-slate-600">
        {cantidad ? `${cantidad} ${cantidad === 1 ? 'tarjeta' : 'tarjetas'} · ${hojas} ${hojas === 1 ? 'hoja' : 'hojas'} A4`
          : 'Agrega estudiantes para imprimir sus QR.'}
      </span>
      {cantidad > 0 && createPortal(
        <div className="impresion-curso" aria-hidden="true">
          <style>{'@page { size: A4 portrait; margin: 10mm; }'}</style>
          {Array.from({length: hojas}, (_, i) => (
            <section className="hoja-curso" key={i}>
              {alumnos.slice(i * porHoja, (i + 1) * porHoja).map(({qr,alias}) => (
                <article key={qr}>
                  <span>Profe Pablo STEAM</span>
                  <QRCodeSVG value={qr} level="M" size={192} includeMargin />
                  <strong>{alias}</strong>
                  <small>{curso.nombre}</small>
                </article>
              ))}
            </section>
          ))}
        </div>, document.body
      )}
    </div>
  );
}
