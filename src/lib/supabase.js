import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const db = url && key ? createClient(url, key, {
  auth: { persistSession: false, detectSessionInUrl: false }
}) : null;

export function codigo(text) {
  const id = text.trim().toLowerCase();
  return /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ? id : null;
}

export async function docente(p_accion, params = {}) {
  const {data, error} = await db.rpc('steam_docente', {p_accion, ...params});
  if (error) {
    if (error.code === '23505') {
      if (['crear_curso','editar_curso'].includes(p_accion)) throw Error('Ya existe un curso con ese nombre.');
      throw Error(p_accion === 'guardar_premio' ? 'Ya existe un premio con ese nombre.' : 'Ese alias ya está registrado en ese curso.');
    }
    if (error.code === 'P0001') throw Error(error.message);
    throw Error('No se pudo confirmar la operación. Revisa el historial antes de repetirla.');
  }
  return data;
}
