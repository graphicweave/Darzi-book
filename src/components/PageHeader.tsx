import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Props {
  title: string;
  back?: boolean;
  action?: React.ReactNode;
}

export default function PageHeader({ title, back, action }: Props) {
  const navigate = useNavigate();

  return (
    <div>
      <div className="flex items-center justify-between px-4 h-14 md:h-16 md:px-0">
        <div className="flex items-center gap-2">
          {back && (
            <button
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-colors"
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <h1 className="text-lg md:text-xl font-bold text-slate-900 truncate">{title}</h1>
        </div>
        {action}
      </div>
    </div>
  );
}
