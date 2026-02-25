import { Construction } from 'lucide-react';

interface PlaceholderProps {
  title: string;
  module: string;
  description: string;
}

export function Placeholder({ title, module, description }: PlaceholderProps) {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="text-gray-500 mt-1">{description}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-12">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="p-4 bg-amber-100 rounded-full mb-4">
            <Construction className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Em Desenvolvimento</h2>
          <p className="text-gray-500 max-w-md">
            Esta funcionalidade será implementada no <strong>{module}</strong>.
            O desenvolvimento segue a ordem modular definida na arquitetura.
          </p>
          <div className="mt-6 px-4 py-2 bg-gray-100 rounded-lg">
            <code className="text-sm text-gray-600">{module}</code>
          </div>
        </div>
      </div>
    </div>
  );
}
