import { useState } from 'react';
import { Atom, ArrowLeft } from 'lucide-react';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './components/ProtectedRoute';
import { codigo, db } from './lib/supabase';
import EstudiantePage from './pages/EstudiantePage';

export default function App() {
  const [inicial, setInicial] = useState(() => location.hash.startsWith('#saldo=') ? codigo(location.hash.slice(7)) : null);
  const [role, setRole] = useState(inicial ? 'estudiante' : null);
  function salir() {
    history.replaceState(null, '', location.pathname);
    if (role === 'docente') {
      db.auth.signOut({scope:'local'}).finally(() => location.reload());
    }
    setInicial(null);
    setRole(null);
  }
  return (
    <div className="mx-auto max-w-4xl px-5 pb-12">
      <header className="flex items-center justify-between gap-3 py-7">
        <div className="flex items-center gap-2 font-bold sm:text-xl">
          <Atom className="h-10 w-10 rounded-xl bg-steam-700 p-2 text-white" />
          <span>Profe Pablo <span className="text-steam-700">STEAM</span></span>
        </div>
        <span className="rounded-full bg-steam-100 px-3 py-1 text-sm font-semibold text-steam-800">Puntos</span>
      </header>
      <main className="mt-6 sm:mt-16">
        {role && (
          <button className="mb-5 flex items-center gap-2 font-semibold text-steam-700" onClick={salir}>
            <ArrowLeft size={18} /> {role === 'docente' ? 'Salir del acceso docente' : 'Cambiar perfil'}
          </button>
        )}
        {!db ? <p className="panel">Falta configurar la conexión con Supabase.</p> : <>
          {!role && <LoginPage onSelect={setRole} />}
          {role === 'docente' && <ProtectedRoute />}
          {role === 'estudiante' && <EstudiantePage inicial={inicial} />}
        </>}
      </main>
      <footer className="mt-8 text-center text-sm text-slate-600">
        El enlace de consulta es privado. Comparte únicamente tu QR con el docente.
      </footer>
    </div>
  );
}
