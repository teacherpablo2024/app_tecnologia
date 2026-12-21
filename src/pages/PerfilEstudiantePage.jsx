import { QRCodeSVG } from 'qrcode.react';
import { CalendarCheck, MessagesSquare, Rocket } from 'lucide-react';
import { Premios } from '../components/Premios';

export default function PerfilEstudiantePage({ ficha, onCanjear }) {
  return (
    <section className="panel">
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="eyebrow">{ficha.alias}{ficha.curso_nombre && ' · ' + ficha.curso_nombre}</p>
          <h1 className="mt-3 text-4xl font-bold text-steam-900" aria-live="polite">{ficha.saldo} {ficha.saldo === 1 ? 'punto' : 'puntos'}</h1>
          <p className="mt-3 text-slate-600">Muestra este QR al docente para sumar un punto.</p>
        </div>
        <QRCodeSVG className="mx-auto" value={ficha.qr} size={203} includeMargin title="QR para sumar puntos" />
      </div>
      {!onCanjear && (
        <section className="mt-5 rounded-2xl bg-steam-50 p-5">
          <h2 className="text-xl font-bold text-steam-900">¿Cómo ganas puntos?</h2>
          <ul className="mt-3 space-y-3">
            {[
              [CalendarCheck, 'Asistencia a clases'],
              [MessagesSquare, 'Participación en clases'],
              [Rocket, 'Avances en proyectos STEM'],
            ].map(([Icon, motivo]) => (
              <li key={motivo} className="flex items-center gap-3">
                <Icon aria-hidden="true" size={20} className="shrink-0 text-steam-700" />
                {motivo}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Premios ficha={ficha} onCanjear={onCanjear} />
      <h2 className="mt-5 border-t pt-5 text-xl font-bold">Últimos movimientos</h2>
      {!ficha.historial.length && <p className="mt-3">Aún no hay movimientos.</p>}
      {ficha.historial.map((m,i) => (
        <div key={m.fecha+i} className="flex items-center justify-between gap-3 border-b py-3">
          <div className="min-w-0 break-words">{m.concepto}
            <div className="text-xs text-slate-600">{new Date(m.fecha).toLocaleString('es-CL')}</div>
          </div>
          <strong className={m.puntos > 0 ? 'text-teal-700' : 'text-steam-700'}>{m.puntos > 0 && '+'}{m.puntos}</strong>
        </div>
      ))}
    </section>
  );
}
