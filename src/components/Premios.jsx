import { useState } from 'react';
import { Gift, CheckCircle2, Pencil, Eye, EyeOff } from 'lucide-react';

const puntos = n => n === 1 ? '1 punto' : n + ' puntos';

export function Premios({ ficha, onCanjear }) {
  const premios = ficha.premios || [];
  const disponibles = premios.filter(p => p.costo <= ficha.saldo).length;
  return (
    <section className="mt-5 border-t pt-5">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Gift className="text-steam-700" /> Premios
      </h2>
      {!premios.length ? <p className="mt-2 text-slate-600">Todavía no hay premios publicados.</p> : <>
        <p className="mt-2 text-sm text-slate-600">
          {disponibles} de {premios.length} al alcance con el saldo actual.
          {!onCanjear && ' Para canjear, pide el premio a tu docente.'}
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {premios.map(({nombre,costo}) => {
            const falta = costo - ficha.saldo;
            return (
              <li key={nombre} className={'flex flex-col rounded-2xl border p-4 ' + (falta > 0
                ? 'border-steam-100 bg-steam-50' : 'border-teal-200 bg-teal-50')}>
                <span className="text-sm font-semibold">{puntos(costo)}</span>
                <h3 className="mb-3 break-words text-lg font-bold">{nombre}</h3>
                <div className="mt-auto">
                  {falta > 0 ? <>
                    <div className="mb-2 h-2 overflow-hidden rounded-full bg-steam-200">
                      <div className="h-full rounded-full bg-steam-700" style={{width: (100*ficha.saldo/costo)+'%'}} />
                    </div>
                    <p className="text-sm font-semibold text-steam-800">
                      {onCanjear ? (falta === 1 ? 'Falta ' : 'Faltan ') : (falta === 1 ? 'Te falta ' : 'Te faltan ')}{puntos(falta)}
                    </p>
                  </> : onCanjear ? (
                    <button className="primary w-full" onClick={() => onCanjear(nombre,costo)}>Canjear</button>
                  ) : (
                    <p className="flex items-center gap-2 font-semibold text-teal-800">
                      <CheckCircle2 size={19}/> Ya puedes canjearlo
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </>}
    </section>
  );
}

export function Catalogo({ lista, guardar, busy }) {
  const [editar, setEditar] = useState(null);
  async function enviar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const nombre = form.elements.nombre.value.trim();
    const costo = Number(form.elements.costo.value);
    if (await guardar('guardar_premio',{p_qr:editar?.id ?? null,p_texto:nombre,p_costo:costo})) {
      setEditar(null);
      form.reset();
    }
  }
  return (
    <section className="panel">
      <h1 className="text-3xl font-bold">Catálogo de premios</h1>
      <p className="mt-2 text-slate-600">Todos tus estudiantes verán los premios publicados en su enlace de puntos.</p>
      <form key={editar?.id || 'nuevo'} onSubmit={enviar} className="my-6 rounded-2xl bg-steam-50 p-4">
        <h2 className="text-lg font-bold">{editar ? 'Editar premio' : 'Nuevo premio'}</h2>
        <div className="my-4 grid gap-3 sm:grid-cols-[1fr_10rem]">
          <label>Nombre del premio
            <input className="campo" name="nombre" required maxLength={80} placeholder="Ej. Una décima" defaultValue={editar?.nombre} />
          </label>
          <label>Costo en puntos
            <input className="campo" type="number" name="costo" required min="1" max="1000000" placeholder="10" defaultValue={editar?.costo} />
          </label>
        </div>
        <div className="flex flex-wrap gap-4">
          <button className="primary" disabled={busy}>{editar ? 'Guardar cambios' : 'Publicar premio'}</button>
          {editar && <button className="enlace" type="button" onClick={() => setEditar(null)}>Cancelar</button>}
        </div>
      </form>
      {!lista.length && <p>Publica el primer premio para que aparezca aquí.</p>}
      {lista.map(p => (
        <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-4">
          <div className="min-w-0">
            <h3 className="break-words text-lg font-bold">{p.nombre}</h3>
            <p className={p.activo ? 'text-teal-800' : 'text-slate-600'}>{puntos(p.costo)} · {p.activo ? 'Publicado' : 'Oculto'}</p>
          </div>
          <div className="flex gap-4">
            <button className="enlace flex items-center gap-1" disabled={busy} onClick={() => {
              setEditar(p); window.scrollTo({top:0});
            }}><Pencil size={16}/> Editar</button>
            <button className="enlace flex items-center gap-1" disabled={busy} onClick={() =>
              guardar(p.activo ? 'ocultar' : 'publicar',{p_qr:p.id})}>
              {p.activo ? <EyeOff size={16}/> : <Eye size={16}/>} {p.activo ? 'Ocultar' : 'Publicar'}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
