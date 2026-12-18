import { useState } from 'react';
import { ScanLine } from 'lucide-react';
import EscanerQrPage from './EscanerQrPage';
import PerfilEstudiantePage from './PerfilEstudiantePage';

export default function DocentePage() {
  const [estudiante, setEstudiante] = useState(null);
  if (!estudiante) return <EscanerQrPage onFound={setEstudiante} />;
  return (
    <>
      <PerfilEstudiantePage estudiante={estudiante} />
      <button className="primary mt-5" onClick={() => setEstudiante(null)}>
        <ScanLine /> Leer otro código
      </button>
    </>
  );
}
