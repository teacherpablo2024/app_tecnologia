import { useEffect, useState } from 'react';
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
        if (id) {closed = true; onFound(id);}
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

export default function EscanerQrPage({ onFound }) {
  const [camara, setCamara] = useState(false);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  function buscar(event) {
    event.preventDefault();
    const id = validar(codigo);
    if (id) onFound(id);
    else setError('Revisa el identificador del QR.');
  }
  return (
    <section className="panel mx-auto max-w-xl">
      <p className="eyebrow">Panel docente</p>
      <h1 className="mt-3 text-3xl font-bold">Sumar un punto</h1>
      <p className="mb-6 mt-2 text-slate-600">Cada lectura válida suma 1 punto. Las lecturas del mismo QR en menos de 10 segundos se ignoran.</p>
      {camara && <Camara onFound={onFound} onError={setError} />}
      <button className="primary w-full" onClick={() => { setError(''); setCamara(!camara); }}>
        <ScanLine /> {camara ? 'Cerrar cámara' : 'Escanear QR'}
      </button>
      <form onSubmit={buscar} className="mt-7 border-t pt-6">
        <label htmlFor="codigo" className="font-semibold">O escribe el código</label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input id="codigo" className="min-w-0 flex-1 rounded-xl border border-slate-300 p-3 uppercase"
            placeholder="ID del QR" required value={codigo} onChange={e => setCodigo(e.target.value)} />
          <button className="rounded-xl bg-steam-100 px-4 py-3 font-semibold text-steam-800">Sumar 1 punto</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
    </section>
  );
}
