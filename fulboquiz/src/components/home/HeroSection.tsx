const HeroSection = () => {
  return (
    <div 
      className="text-center mb-16 relative min-h-[500px] flex flex-col items-center justify-center overflow-hidden w-full"
      style={{
        backgroundImage: 'url(/pele.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay oscuro para mejorar legibilidad */}
      <div className="absolute inset-0 bg-black/60"></div>
      
      {/* Contenido con z-index para estar sobre el fondo */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
       
        
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 text-white drop-shadow-lg">
          Futbol Quiz
        </h1>
        
        <p className="text-xl text-white/90 max-w-2xl mx-auto mb-8 leading-relaxed drop-shadow-md">
          sabes de la pelota???
        </p>
        
        <div className="flex flex-wrap justify-center gap-6 text-sm text-white/80">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <span>5 Ligas Principales</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            <span>Datos Actualizados</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            <span>Múltiples Formatos</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;
