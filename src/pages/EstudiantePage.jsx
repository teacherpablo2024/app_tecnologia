import { useState } from 'react';
import { estudiantes } from '../lib/estudiantes';
import PerfilEstudiantePage from './PerfilEstudiantePage';

export default function EstudiantePage() {
  const [id, setId] = useState(estudiantes[0].id);
  return (
    <>
      <label className="mb-6 block font-semibold">
        Estudiante de prueba
        <select className="mt-2 block w-full rounded-xl border border-steam-200 bg-white p-3"
          value={id} onChange={e => setId(e.target.value)}>
          {estudiantes.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </label>
      <PerfilEstudiantePage estudiante={estudiantes.find(s => s.id === id)} />
    </>
  );
}
