import { useState } from 'react';
import { db, docente } from '../lib/supabase';
import DocentePage from '../pages/DocentePage';

export default function ProtectedRoute() {
  const [lista, setLista] = useState(null);
  const [alta, setAlta] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [busy, setBusy] = useState(false);
  async function entrar(e) {
    e.preventDefault();
    setBusy(true);
    setMensaje('');
    const email = e.target.elements.correo.value.trim();
    const password = e.target.elements.password.value;
    try {
      const {data,error} = alta ? await db.auth.signUp({email,password,options:{
        emailRedirectTo: location.origin + location.pathname
      }})
        : await db.auth.signInWithPassword({email,password});
      if (error) throw Error(alta ? 'No se pudo solicitar la activación. Revisa los datos. Si el envío está restringido, contacta al administrador de Supabase.' : 'Revisa tus datos y confirma tu correo antes de ingresar.');
      if (!data.session) {
        setAlta(false);
        setMensaje('Revisa tu correo y confirma la cuenta. Después vuelve aquí para iniciar sesión.');
        return;
      }
      setLista(await docente('listar'));
    } catch(err) {
      await db.auth.signOut({scope:'local'});
      setMensaje(err.message);
    } finally {setBusy(false);}
  }
  if (lista) return <DocentePage inicial={lista} />;
  return (
    <form onSubmit={entrar} className="panel mx-auto max-w-md space-y-5">
      <p className="eyebrow">Solo para docentes autorizados</p>
      <h1 className="text-3xl font-bold">{alta ? 'Activar mi cuenta' : 'Acceso docente'}</h1>
      <label className="block">Correo electrónico
        <input className="campo" name="correo" type="email" autoComplete="username" required />
      </label>
      <label className="block">Contraseña
        <input className="campo" type="password" name="password" minLength={alta ? 10 : 1}
          autoComplete={alta ? 'new-password' : 'current-password'} required />
      </label>
      {alta && <p>Usa tu correo autorizado y elige una contraseña de al menos 10 caracteres.</p>}
      {mensaje && <p role="status" className="font-semibold text-steam-800">{mensaje}</p>}
      <button className="primary w-full" disabled={busy}>{busy ? 'Espera…' : alta ? 'Solicitar activación' : 'Ingresar'}</button>
      <button type="button" className="enlace" disabled={busy} onClick={() => {setAlta(!alta); setMensaje('');}}>
        {alta ? 'Volver al inicio de sesión' : 'Primera vez · Activar mi cuenta'}
      </button>
    </form>
  );
}
