import { useCallback, useEffect, useRef, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { codigo as validar } from '../lib/supabase';

function Camara({ onFound, onError }) {
  useEffect(() => {
    let closed = false;
    let scanner;
    async function iniciar() {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      if (closed) return;
      scanner = new Html5Qrcode('lector', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      await scanner.start({ facingMode: 'environment' }, { fps: 8 }, codigo => {
        if (closed) return;
        const id = validar(codigo);
        if (id) onFound(id);
        else onError('QR desconocido. Usa el QR de la ficha.');
      });
    }
    const inicio = iniciar().catch(() => {
      if (!closed) onError('No se pudo abrir la cámara. Revisa los permisos o escribe el código.');
    });
    return () => {
      closed = true;
      inicio.then(() => {
        if (scanner?.isScanning) return scanner.stop();
      }).catch(console.error);
    };
  }, [onFound, onError]);

  return <div id="lector" className="mb-4 overflow-hidden rounded-xl" />;
}

export default function EscanerQrPage({ onFound, curso, alumnos }) {
  const [camara, setCamara] = useState(false);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [vistos, setVistos] = useState(new Set());
  const ultimo = useRef(null);
  const procesando = useRef(false);
  const leer = useCallback(async (id, manual = false) => {
    if (procesando.current || (!manual && ultimo.current === id)) return;
    procesando.current = true;
    ultimo.current = id;
    setOcupado(true);
    setError('');
    setResultado('');
    try {
      const ficha = await onFound(id);
      setVistos(prev => new Set([...prev,id]));
      setResultado(ficha.alias + ' · +1 punto · Saldo ' + ficha.saldo);
      setCodigo('');
    } catch (err) {
      setError(err.message);
    } finally {
      procesando.current = false;
      setOcupado(false);
    }
  },[onFound]);
  function buscar(event) {
    event.preventDefault();
    const id = validar(codigo);
    if (id) leer(id,true);
    else setError('Revisa el identificador del QR.');
  }
  return (
    <section className="panel mx-auto max-w-xl">
      <p className="eyebrow">Escaneo por curso</p>
      <h1 className="mt-3 text-3xl font-bold">{curso}</h1>
      <p className="mt-2 font-semibold text-steam-700">{vistos.size} de {alumnos.length} estudiantes con puntos en esta sesión</p>
      <p className="mb-6 mt-2 text-slate-600">Cada lectura válida suma 1 punto. Las lecturas del mismo QR en menos de 10 segundos se ignoran.</p>
      {camara && <Camara onFound={leer} onError={setError} />}
      <div role="status">
        {ocupado && <p>Comprobando el curso…</p>}
        {resultado && <p className="mb-3 rounded-xl bg-teal-50 p-4 font-bold text-teal-900">{resultado}</p>}
        {error && <p className="mb-3 rounded-xl bg-red-50 p-4 font-semibold text-red-800">{error}</p>}
      </div>
      <button className="primary w-full" disabled={ocupado} onClick={() => { ultimo.current=null; setError(''); setCamara(!camara); }}>
        <ScanLine /> {camara ? 'Cerrar cámara' : 'Escanear QR'}
      </button>
      <form onSubmit={buscar} className="mt-7 border-t pt-6">
        <label htmlFor="codigo" className="font-semibold">O escribe el código</label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input id="codigo" className="min-w-0 flex-1 rounded-xl border border-slate-300 p-3 uppercase"
            placeholder="ID del QR" required value={codigo} onChange={e => setCodigo(e.target.value)} />
          <button disabled={ocupado} className="rounded-xl bg-steam-100 px-4 py-3 font-semibold text-steam-800">Sumar 1 punto</button>
        </div>
      </form>
      <h2 className="my-4 text-lg font-bold">Estudiantes del curso</h2>
      {alumnos.map(s => <div key={s.qr} className="flex justify-between gap-3 border-t py-3">
        <span className="min-w-0 break-words">{s.alias}</span>
        <span className="shrink-0 font-semibold text-teal-800">{vistos.has(s.qr) && '✓ '}{s.saldo} pts</span>
      </div>)}
    </section>
  );
}
