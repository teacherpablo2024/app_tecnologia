import { useState } from 'react';
import { Atom, ArrowLeft } from 'lucide-react';
import LoginPage from './pages/LoginPage';
import DocentePage from './pages/DocentePage';
import EstudiantePage from './pages/EstudiantePage';

export default function App() {
  const [role, setRole] = useState(null);
  return (
    <div className="mx-auto max-w-4xl px-5 pb-12">
      <header className="flex items-center justify-between gap-3 py-7">
        <div className="flex items-center gap-2 font-bold sm:text-xl">
          <Atom className="h-10 w-10 rounded-xl bg-steam-700 p-2 text-white" />
          <span>Profe Pablo <span className="text-steam-700">STEAM</span></span>
        </div>
        <span className="rounded-full bg-steam-100 px-3 py-1 text-sm font-semibold text-steam-800">Demo</span>
      </header>
      <main className="mt-6 sm:mt-16">
        {role && (
          <button className="mb-5 flex items-center gap-2 font-semibold text-steam-700" onClick={() => setRole(null)}>
            <ArrowLeft size={18} /> Cambiar perfil
          </button>
        )}
        {!role && <LoginPage onSelect={setRole} />}
        {role === 'docente' && <DocentePage />}
        {role === 'estudiante' && <EstudiantePage />}
      </main>
      <footer className="mt-8 text-center text-sm text-slate-600">
        Versión de prueba con datos ficticios. No ingreses datos personales.
      </footer>
    </div>
  );
}
