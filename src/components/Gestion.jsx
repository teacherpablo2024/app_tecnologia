import { useState } from 'react';
import { Pencil, Trash2, Undo2 } from 'lucide-react';

export function Gestion({ curso, alumno, ejecutar, busy }) {
  const [editando, setEditando] = useState(false);
  const nombre = curso ? curso.nombre : alumno.alias;
  const id = curso ? curso.id : alumno.qr;
  const tipo = curso ? 'curso' : 'alumno';
  function eliminar() {
    const aviso = curso
      ? 'Se eliminará el curso. Sus alumnos pasarán a «Sin curso» con sus puntos, QR e historial. Esta acción no se puede deshacer.'
      : 'La ficha irá a la papelera. Su enlace y QR quedarán desactivados hasta que la restaures.';
    if (window.confirm('¿Eliminar ' + tipo + ' «' + nombre + '»?\n\n' + aviso)) {
      ejecutar('eliminar_' + tipo, {p_qr:id, p_texto:nombre});
    }
  }
  async function guardar(e) {
    e.preventDefault();
    const texto = e.currentTarget.elements.nuevoNombre.value.trim();
    if (texto === nombre || await ejecutar('editar_' + tipo, {p_qr:id, p_texto:texto})) setEditando(false);
  }
  return editando ? (
    <form onSubmit={guardar} className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-auto font-semibold">
        {curso ? 'Nombre del curso' : 'Alias del estudiante'}
        <input className="campo" autoFocus name="nuevoNombre" defaultValue={nombre}
          required maxLength={curso ? 50 : 40} />
      </label>
      <button className="primary" disabled={busy}>Guardar cambios</button>
      <button className="enlace py-3" type="button" disabled={busy} onClick={() => setEditando(false)}>Cancelar</button>
    </form>
  ) : (
    <div className="flex flex-wrap gap-x-6 gap-y-2">
      <button className="flex items-center gap-2 py-2 font-semibold text-steam-700" disabled={busy}
        onClick={() => setEditando(true)}><Pencil size={17}/> Editar {tipo}</button>
      <button className="flex items-center gap-2 py-2 font-semibold text-red-700" disabled={busy}
        onClick={eliminar}><Trash2 size={17}/> Eliminar {tipo}</button>
    </div>
  );
}

export function Papelera({ fichas, cursos, ejecutar, busy }) {
  function borrar(s) {
    const texto = 'Se borrarán para siempre la ficha de «' + s.alias + '», sus puntos y todo su historial. Escribe ELIMINAR para confirmar.';
    if (window.prompt(texto) === 'ELIMINAR') ejecutar('borrar_definitivo',{p_qr:s.qr,p_texto:s.eliminado});
  }
  return (
    <details className="panel">
      <summary className="cursor-pointer font-semibold">Papelera de alumnos ({fichas.length})</summary>
      {!fichas.length && <p className="mt-3">No hay fichas eliminadas.</p>}
      {fichas.map(s => (
        <div key={s.qr} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="min-w-0">
            <strong className="break-words">{s.alias} · {s.saldo} pts</strong>
            <p className="text-sm text-slate-600">{cursos.find(c=>c.id===s.curso)?.nombre || 'Sin curso'} · {new Date(s.eliminado).toLocaleString('es-CL')}</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <button className="flex items-center gap-2 font-semibold text-steam-700" disabled={busy}
              onClick={() => ejecutar('restaurar',{p_qr:s.qr,p_texto:s.eliminado})}><Undo2 size={17}/> Restaurar</button>
            <button className="font-semibold text-red-700" disabled={busy} onClick={() => borrar(s)}>Borrar definitivamente</button>
          </div>
        </div>
      ))}
    </details>
  );
}
