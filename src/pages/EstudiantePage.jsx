import { useState, useEffect } from 'react';
import { codigo, db } from '../lib/supabase';
import PerfilEstudiantePage from './PerfilEstudiantePage';

export default function EstudiantePage({ inicial }) {
  const [clave, setClave] = useState(inicial);
  const [ficha, setFicha] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!clave) return;
    let active = true, timer;
    async function actualizar() {
      const {data,error} = await db.rpc('steam_consulta',{p_clave:clave});
      if (!active) return;
      if (!data && !error) {
        setFicha(null);
        setError('Clave inválida o renovada. Pide tu enlace al docente.');
        setClave(null);
        return;
      }
      if (data) setFicha(data);
      setError(error ? 'Sin actualizar. Reintentando la consulta…' : '');
      timer = setTimeout(actualizar, 5000);
    }
    actualizar();
    return () => {active = false; clearTimeout(timer);};
  }, [clave]);
  return (
    <>
      {!clave && <form className="panel space-y-4" onSubmit={e => {
        e.preventDefault();
        const id = codigo(e.target.elements.clave.value.split('#saldo=').pop());
        setError(id ? '' : 'Revisa la clave o el enlace.');
        setClave(id);
      }}>
        <h1 className="text-2xl font-bold">Mis puntos</h1>
        <label className="block">Pega el enlace o la clave privada que te dio tu docente.
          <input className="campo" name="clave" required autoComplete="off" />
        </label>
        <button className="primary">Consultar saldo</button>
      </form>}
      {error && <p className="my-3 font-semibold text-red-800" role="alert">{error}</p>}
      {clave && !ficha && !error && <p>Consultando saldo…</p>}
      {ficha && <><PerfilEstudiantePage ficha={ficha} />
        <p className="mt-4 text-center">El saldo se actualiza cada 5 segundos. Conserva tu enlace en privado.</p></>}
    </>
  );
}
