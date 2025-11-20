import { Link } from 'react-router-dom';
import { Clock, ArrowRight } from 'lucide-react';

export interface QuizType {
  id: string;
  title: string;
  description: string;
  image: string;
  estimatedTime: string;
  isNew?: boolean;
  color: string;
  hoverColor: string;
}

interface QuizCardProps {
  quiz: QuizType;
}


const QuizCard = ({ quiz }: QuizCardProps) => {
  return (
    <Link to={`/${quiz.id}`} className="group block">
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl overflow-hidden h-full hover:bg-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-300 hover:-translate-y-2 cursor-pointer">
        {/* Imagen principal */}
        <div className="relative w-full h-64 overflow-hidden">
          <img 
            src={quiz.image} 
            alt={quiz.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          {/* Overlay sutil */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
          
          {/* Badge "Nuevo" */}
          {quiz.isNew && (
            <div className="absolute top-3 left-3 bg-green-500 rounded-full px-3 py-1">
              <span className="text-white text-xs font-semibold">Nuevo</span>
            </div>
          )}
        </div>
        
        {/* Contenido */}
        <div className="p-5 space-y-3">
          <div>
            <h3 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors duration-200">
              {quiz.title}
            </h3>
            <p className="text-white/80 text-sm leading-relaxed">
              {quiz.description}
            </p>
          </div>
          
          {/* Footer con tiempo y flecha */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div className="flex items-center text-white/70 text-sm">
              <Clock size={16} className="mr-1.5" />
              <span>{quiz.estimatedTime}</span>
            </div>
            <div className="text-green-400 group-hover:text-green-300 transition-colors duration-200 group-hover:translate-x-1">
              <ArrowRight size={22} strokeWidth={2.5} />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default QuizCard;
