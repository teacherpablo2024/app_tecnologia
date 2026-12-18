import qr1 from '../STEAM-001.svg';
import qr2 from '../STEAM-002.svg';
import qr3 from '../STEAM-003.svg';

export const estudiantes = [
  { id: 'STEAM-001', nombre: 'Sofía Torres', curso: '7° A', proyecto: 'Huerto automatizado', qr: qr1 },
  { id: 'STEAM-002', nombre: 'Mateo Díaz', curso: '7° B', proyecto: 'Robot seguidor de línea', qr: qr2 },
  { id: 'STEAM-003', nombre: 'Elena Ruiz', curso: '8° A', proyecto: 'Estación meteorológica', qr: qr3 },
];

export function buscarEstudiante(codigo) {
  const clave = codigo.trim().toUpperCase();
  return estudiantes.find(({ id }) => id === clave);
}
