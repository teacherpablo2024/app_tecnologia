export default function PerfilEstudiantePage({ estudiante }) {
  const { nombre, curso, proyecto, id, qr } = estudiante;
  return (
    <section className="panel grid items-center gap-6 sm:grid-cols-[1fr_auto]">
      <div>
        <p className="eyebrow">Ficha del estudiante</p>
        <h1 className="mt-3 text-3xl font-bold">{nombre}</h1>
        <p className="mt-2 text-slate-600">Curso {curso}</p>
        <h2 className="mt-6 text-sm font-semibold text-steam-700">Proyecto de tecnología</h2>
        <p className="mt-1 text-lg font-semibold">{proyecto}</p>
      </div>
      <figure className="text-center">
        <img className="mx-auto w-52" src={qr} alt={'QR de prueba ' + id} />
        <figcaption className="font-mono font-bold tracking-wider">{id}</figcaption>
        <a href={qr} download={id + '.svg'} className="mt-2 inline-block text-sm text-steam-700 underline">Descargar QR</a>
      </figure>
    </section>
  );
}
