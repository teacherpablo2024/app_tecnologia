import { useCallback, useRef, useState } from 'react';
import { Gift, ScanLine } from 'lucide-react';
import { Catalogo } from '../components/Premios';
import { Gestion, Papelera } from '../components/Gestion';
import ImprimirCurso from '../components/ImprimirCurso';
import { docente } from '../lib/supabase';
import EscanerQrPage from './EscanerQrPage';
import PerfilEstudiantePage from './PerfilEstudiantePage';

function Acceso({ficha, renovar}) {
  const [copiado, setCopiado] = useState(false);
  const url = location.origin + location.pathname + '#saldo=' + ficha.clave;
  return (
    <details className="panel">
      <summary className="cursor-pointer font-bold">Entregar acceso al estudiante</summary>
      <p className="mt-3">Entrega este enlace solo a {ficha.alias}. Quien lo tenga podrá consultar su saldo e historial.</p>
      <input className="campo" aria-label="Enlace privado" readOnly value={url} onFocus={e=>e.target.select()} />
      <div className="mt-4 flex flex-wrap gap-5">
        <button className="primary" onClick={async () => {
          try {await navigator.clipboard.writeText(url); setCopiado(true);}
          catch {window.prompt('Copia el enlace privado',url);}
        }}>{copiado ? 'Enlace copiado' : 'Copiar enlace'}</button>
        <button className="enlace" onClick={() => {
          if (window.confirm('El enlace anterior dejará de funcionar. ¿Renovar?')) renovar();
        }}>Renovar enlace</button>
      </div>
      <p className="mt-4 break-all text-sm">ID del QR para sumar manualmente · {ficha.qr}</p>
    </details>
  );
}

export default function DocentePage({ inicial }) {
  const [lista, setLista] = useState(inicial.lista);
  const [cursos, setCursos] = useState(inicial.cursos);
  const [papelera, setPapelera] = useState(inicial.papelera || []);
  const [curso, setCurso] = useState(inicial.lista.some(s => !s.curso) ? 'sin' :
    inicial.cursos.length === 1 ? inicial.cursos[0].id : '');
  const [leyendo, setLeyendo] = useState(false);
  const actual = cursos.find(c => c.id === curso);
  const pendientes = lista.filter(s => !s.curso);
  const alumnos = curso === 'sin' ? pendientes : lista.filter(s => s.curso === curso);
  const [ficha, setFicha] = useState(null);
  const [scan, setScan] = useState(false);
  const [catalogo, setCatalogo] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const ejecutar = useCallback(async (accion, params = {}) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setScan(false);
    setMensaje('');
    try {
      const data = await docente(accion, params);
      if (['catalogo','guardar_premio','ocultar','publicar'].includes(accion)) {
        setCatalogo(data);
        setFicha(null);
        if (accion !== 'catalogo') setMensaje('Catálogo actualizado.');
        return true;
      }
      setCatalogo(null);
      if (Array.isArray(data.lista)) {
        setLista(data.lista);
        setCursos(data.cursos);
        setPapelera(data.papelera || []);
        setCurso(prev => prev === 'sin' ? (data.lista.some(s => !s.curso) ? 'sin' : '')
          : data.cursos.some(c => c.id === prev) ? prev : '');
        if (data.nuevo) {
          setCurso(data.nuevo);
          setMensaje('Curso creado. Ya puedes agregar estudiantes.');
        } else if (accion === 'editar_curso') {
          setMensaje('Nombre del curso actualizado.');
        } else if (accion === 'eliminar_curso') {
          setCurso(data.lista.some(s => !s.curso) ? 'sin' : '');
          setMensaje('Curso eliminado. Las fichas se conservaron.');
        } else if (accion === 'eliminar_alumno') {
          setMensaje('Ficha enviada a la papelera. Puedes restaurarla desde aquí.');
        } else if (accion === 'restaurar') {
          const grupo = data.lista.find(s => s.qr === params.p_qr)?.curso;
          setCurso(grupo || 'sin');
          setMensaje(grupo ? 'Ficha restaurada en su curso.' : 'Ficha restaurada en «Sin curso». Puedes asignarla a otro curso.');
        } else if (accion === 'borrar_definitivo') {
          setMensaje('La ficha y su historial se borraron definitivamente.');
        }
        setFicha(null);
      } else {
        setFicha(data);
        setCurso(data.curso || 'sin');
        setLista(prev => [...prev.filter(s => s.qr !== data.qr),
          {qr:data.qr,curso:data.curso,alias:data.alias,saldo:data.saldo}
        ].sort((a,b) => a.alias.localeCompare(b.alias,'es')));
        const avisos = {
          editar_alumno:'Alias actualizado. Se conservaron los puntos, el QR y el enlace.',
          mover:'Ficha asignada a ' + data.curso_nombre + '. Se conservan los puntos y el enlace.',
          crear:'Ficha creada. Abre «Entregar acceso al estudiante» para copiar el enlace.',
          escanear:'Se sumó 1 punto a ' + data.alias + '.',
          canjear:'Premio registrado. Saldo actualizado.',
          canjear_catalogo:'Premio registrado. Saldo actualizado.',
          renovar:'Enlace renovado. Entrega la nueva dirección.'
        };
        setMensaje(avisos[accion] || '');
      }
      return true;
    } catch (err) {setMensaje(err.message);}
    finally {lock.current = false; setBusy(false);}
  }, []);
  const sumar = useCallback(async id => {
    setLeyendo(true);
    try {
      const data = await docente('escanear',{p_qr:id,p_texto:curso,p_solicitud:crypto.randomUUID()});
      setLista(prev => prev.map(s => s.qr === id ? {...s,saldo:data.saldo} : s));
      return data;
    } finally { setLeyendo(false); }
  },[curso]);
  function confirmar(p_texto,p_costo,accion = 'canjear_catalogo') {
    if (p_texto && window.confirm('¿Canjear ' + p_costo + ' puntos de ' + ficha.alias + ' por ' + p_texto + '?')) {
      ejecutar(accion,{p_qr:ficha.qr,p_texto,p_costo,p_solicitud:crypto.randomUUID()});
    }
  }
  function canjear(e) {
    e.preventDefault();
    const p_texto = e.target.elements.premio.value.trim();
    const p_costo = Number(e.target.elements.costo.value);
    confirmar(p_texto,p_costo,'canjear');
  }
  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap justify-between gap-4">
        <button className="enlace" disabled={busy || leyendo} onClick={() => ejecutar('panel')}>Mis cursos y estudiantes</button>
        <button className="enlace flex items-center gap-2" disabled={busy || leyendo} onClick={() => ejecutar('catalogo')}>
          <Gift size={20} /> Catálogo de premios
        </button>
        {!scan && <button className="primary" disabled={busy} onClick={() => {
          if (!actual) setCurso('');
          setMensaje(''); setScan(true); setFicha(null); setCatalogo(null);
        }}><ScanLine /> Escanear QR · +1</button>}
      </nav>
      {!catalogo && !ficha && <section className="panel space-y-4">
        <label className="block font-bold">{scan ? 'Curso a escanear' : 'Mis cursos'}
          <select className="campo" disabled={busy || leyendo} value={curso} onChange={e => {
            setCurso(e.target.value); setMensaje('');
          }}>
            <option value="">Selecciona un curso</option>
            {cursos.map(c => <option key={c.id} value={c.id}>{c.nombre} · {lista.filter(s => s.curso === c.id).length} estudiantes</option>)}
            {!scan && pendientes.length > 0 && <option value="sin">Sin curso · {pendientes.length}</option>}
          </select>
        </label>
        {!scan && actual && <ImprimirCurso curso={actual} alumnos={alumnos} busy={busy} />}
        {!scan && actual && <Gestion key={actual.id} curso={actual} ejecutar={ejecutar} busy={busy} />}
        {!scan && pendientes.length > 0 && <button className="enlace" disabled={busy} onClick={() => {setCurso('sin');setMensaje('');}}>
          Ver fichas sin curso ({pendientes.length})
        </button>}
        {(!scan || !cursos.length) && <form className="flex flex-wrap items-end gap-3" onSubmit={e => {
          e.preventDefault();
          ejecutar('crear_curso',{p_texto:e.target.elements.nombreCurso.value.trim()});
          e.target.reset();
        }}>
          <label className="flex-1">Nuevo curso
            <input className="campo min-w-40" name="nombreCurso" required maxLength={50} placeholder="Ej. 7° Básico A" />
          </label>
          <button className="primary" disabled={busy}>Crear curso</button>
        </form>}
      </section>}
      {mensaje && <p role="status" className="rounded-xl bg-steam-100 p-4 font-semibold">{mensaje}</p>}
      {!catalogo && !scan && !ficha && <Papelera fichas={papelera} cursos={cursos} ejecutar={ejecutar} busy={busy} />}
      {catalogo ? <Catalogo lista={catalogo} guardar={ejecutar} busy={busy} /> :
       busy ? <p>Procesando…</p> : scan ? (actual && alumnos.length ?
        <EscanerQrPage key={curso} curso={actual.nombre} alumnos={alumnos} onFound={sumar} /> :
        <p className="panel">{actual ? 'Este curso está vacío. Agrega fichas desde Mis cursos y estudiantes.' : 'Selecciona un curso con estudiantes para habilitar la cámara.'}</p>) : ficha ? (
        <>
          <section className="panel space-y-4">
          <Gestion key={ficha.qr} alumno={ficha} ejecutar={ejecutar} busy={busy} />
          <form className="flex flex-wrap items-end gap-3" key={ficha.curso || 'sin'} onSubmit={e => {
            e.preventDefault();
            const destino = cursos.find(c => c.id === e.target.elements.destino.value);
            if (destino && window.confirm('¿Asignar a ' + ficha.alias + ' al curso ' + destino.nombre + '?'))
              ejecutar('mover',{p_qr:ficha.qr,p_texto:destino.id});
          }}>
            <label className="flex-1 font-semibold">{ficha.alias} · {ficha.curso_nombre || 'Sin curso'}
              <select className="campo min-w-40" name="destino" required defaultValue="">
                <option value="">Elegir curso de destino</option>
                {cursos.filter(c => c.id !== ficha.curso).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </label>
            <button className="primary">{ficha.curso ? 'Cambiar curso' : 'Asignar curso'}</button>
          </form>
          </section>
          <PerfilEstudiantePage ficha={ficha} onCanjear={confirmar} />
          <Acceso key={ficha.clave} ficha={ficha} renovar={() => ejecutar('renovar',{p_qr:ficha.qr})} />
          <form className="panel space-y-4" onSubmit={canjear}>
            <h2 className="text-2xl font-bold">Registrar un premio fuera del catálogo</h2>
            {ficha.saldo === 0 ? <p>Se necesita al menos un punto para canjear.</p> : <>
              <label className="block">Premio entregado
                <input className="campo" name="premio" required maxLength={80} pattern=".*\S.*" placeholder="Una décima, un libro…" />
              </label>
              <label className="block">Puntos a descontar
                <input className="campo" name="costo" type="number" required min="1" max={ficha.saldo} />
              </label>
              <button className="primary">Registrar canje</button>
            </>}
          </form>
        </>
      ) : (
        <section className="panel">
          <h1 className="text-2xl font-bold">{actual ? actual.nombre + ' · ' + alumnos.length : curso === 'sin' ? 'Sin curso' : 'Elige o crea un curso'}</h1>
          {curso === 'sin' && <p className="my-4">Crea un curso y abre cada ficha para asignarla. Sus puntos y su QR se mantienen.</p>}
          {actual && <form key={curso} className="my-6 flex flex-wrap items-end gap-3" onSubmit={e => {
            e.preventDefault(); ejecutar('crear',{p_qr:curso,p_texto:e.target.elements.alias.value.trim()});
          }}>
            <label className="flex-1">Alias del estudiante
              <input name="alias" className="campo min-w-40" required maxLength={40} placeholder="Ej. Robot 7A" />
            </label>
            <button className="primary">Crear ficha</button>
          </form>}
          <p className="mb-3 text-sm text-slate-600">Usa alias sin datos personales. Abrir una ficha desde aquí no suma puntos.</p>
          {alumnos.map(s => <button key={s.qr} className="flex w-full justify-between gap-3 border-t py-4 text-left hover:text-steam-700"
            onClick={() => ejecutar('ver',{p_qr:s.qr})}>
            <strong className="min-w-0 break-words">{s.alias}</strong><span>{s.saldo} pts</span>
          </button>)}
        </section>
      )}
    </div>
  );
}
