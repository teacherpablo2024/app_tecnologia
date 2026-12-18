import { ArrowUpRight, GraduationCap, Presentation } from 'lucide-react';

export default function LoginPage({ onSelect }) {
  return (
    <>
      <p className="eyebrow">Aula de tecnología</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Elige tu perfil</h1>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {[
          ['docente', 'Docente', Presentation, 'bg-steam-100 text-steam-700'],
          ['estudiante', 'Estudiante', GraduationCap, 'bg-teal-100 text-teal-800'],
        ].map(([id, name, Icon, color]) => (
          <button key={id} onClick={() => onSelect(id)}
            className="panel group flex items-center gap-4 text-left transition hover:border-steam-400 hover:shadow-lg">
            <Icon className={'h-14 w-14 rounded-2xl p-3 ' + color} />
            <span className="text-xl font-bold">{name}</span>
            <ArrowUpRight className="ml-auto text-steam-600" />
          </button>
        ))}
      </div>
    </>
  );
}
