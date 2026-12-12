import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Map, Camera, Shield, Users, TrendingUp, Award, ArrowRight, ChevronDown, Search, BookOpen, Microscope } from 'lucide-react';

export const Home: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    if (statsRef.current) {
      observer.observe(statsRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const stats = [
    { title: 'Hallazgos Registrados', value: 150, suffix: '+', icon: TrendingUp, color: 'from-nature-500 to-nature-700' },
    { title: 'Fósiles Validados', value: 120, suffix: '+', icon: Shield, color: 'from-earth-500 to-earth-700' },
    { title: 'Ciudadanos Activos', value: 80, suffix: '+', icon: Users, color: 'from-amber-500 to-amber-700' },
  ];

  return (
    <div className="space-y-0">
      {/* Hero Section - Full width modern design */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-to-br from-earth-800 via-earth-700 to-stone-900" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.4\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          }} />
        </div>
        
        {/* Decorative circles */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-nature-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-earth-500/10 rounded-full blur-3xl" />
        
        <div className="relative container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto space-y-8 pt-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-earth-100 text-sm font-medium">
              <Microscope className="w-4 h-4" />
              Ciencia Ciudadana
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight">
              Fósiles Urbanos
              <span className="block text-nature-300">Corrientes</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-earth-100/90 dark:text-stone-700/90 max-w-2xl mx-auto leading-relaxed">
              Descubre, documenta y contribuye al patrimonio geológico de nuestra ciudad. 
              Cada hallazgo cuenta una historia de millones de años.
            </p>
            
            {!isAuthenticated ? (
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4 pb-8">
                <Link to="/register" className="group inline-flex items-center gap-2 px-8 py-4 bg-nature-500 hover:bg-nature-600 text-white rounded-2xl font-semibold text-lg transition-all hover:shadow-lg hover:shadow-nature-500/25">
                  Comenzar Ahora
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl font-semibold text-lg transition-all backdrop-blur-sm">
                  Iniciar Sesión
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4 pb-8">
                <Link to="/fossil-form" className="group inline-flex items-center gap-2 px-8 py-4 bg-nature-500 hover:bg-nature-600 text-white rounded-2xl font-semibold text-lg transition-all hover:shadow-lg hover:shadow-nature-500/25">
                  Registrar Hallazgo
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/map" className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl font-semibold text-lg transition-all backdrop-blur-sm">
                  <Map className="w-5 h-5" />
                  Explorar Mapa
                </Link>
              </div>
            )}
          </div>
          
          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <ChevronDown className="w-8 h-8 text-white/50" />
          </div>
        </div>
      </section>

      {/* Stats Section - Animated counters */}
      <section className="py-16 md:py-24 bg-earth-200" ref={statsRef}>
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat) => (
              <div 
                key={stat.title} 
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-fossil-50 to-fossil-100 p-8 shadow-lg hover:shadow-xl transition-shadow group"
              >
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${stat.color} opacity-10 rounded-full -mr-16 -mt-16`} />
                <div className="relative z-10">
                  <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${stat.color} text-white mb-6`}>
                    <stat.icon className="w-8 h-8" />
                  </div>
                  <p className="text-5xl font-bold text-stone-900 mb-2">
                    {statsVisible ? <AnimatedCounter value={stat.value} suffix={stat.suffix} /> : `0${stat.suffix}`}
                  </p>
                  <p className="text-stone-600 font-medium">{stat.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - Step by step */}
      <section className="py-16 md:py-24 bg-fossil-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-nature-600 font-semibold tracking-wider uppercase text-sm mb-3">
              ¿Cómo funciona?
            </p>
            <h2 className="text-4xl md:text-5xl font-bold text-earth-800">
              Cuatro pasos para contribuir
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard
              icon={Camera}
              title="Registra Hallazgos"
              description="Sube fotos y geolocalización de fósiles que encuentres en la ciudad"
              step="1"
              gradient="from-nature-500 to-nature-700"
            />
            <FeatureCard
              icon={Search}
              title="Revisión Inicial"
              description="El equipo de operadores revisa que tu registro cumpla con los requisitos básicos"
              step="2"
              gradient="from-earth-500 to-earth-700"
            />
            <FeatureCard
              icon={Shield}
              title="Validación Científica"
              description="Expertos paleontólogos validan cada registro antes de su publicación oficial"
              step="3"
              gradient="from-amber-500 to-amber-700"
            />
            <FeatureCard
              icon={Map}
              title="Mapa Interactivo"
              description="Explora todos los fósiles aprobados en el mapa interactivo de la ciudad"
              step="4"
              gradient="from-stone-600 to-stone-800"
            />
          </div>
        </div>
      </section>

      {/* About / Why section */}
      <section className="py-16 md:py-24 bg-gradient-to-br from-earth-50 to-stone-100">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-nature-100 text-nature-700 text-sm font-medium">
              <BookOpen className="w-4 h-4" />
              Sobre el Proyecto
            </div>
            
            <h2 className="text-4xl md:text-5xl font-bold text-earth-800">
              Preservando nuestro patrimonio geológico
            </h2>
            
            <p className="text-xl text-stone-600 leading-relaxed">
              Fósiles Urbanos Corrientes es una iniciativa de ciencia ciudadana que busca 
              documentar y preservar los hallazgos paleontológicos en la ciudad. A través de 
              la colaboración entre ciudadanos, operadores y expertos paleontólogos, creamos 
              un registro digital accesible para toda la comunidad.
            </p>
            
            <div className="grid md:grid-cols-3 gap-6 pt-8">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 mx-auto bg-nature-100 rounded-2xl flex items-center justify-center">
                  <Users className="w-8 h-8 text-nature-600" />
                </div>
                <h3 className="font-bold text-earth-700">Comunitario</h3>
                <p className="text-stone-600 text-sm">Cualquier ciudadano puede registrar hallazgos</p>
              </div>
              <div className="text-center space-y-3">
                <div className="w-16 h-16 mx-auto bg-earth-100 rounded-2xl flex items-center justify-center">
                  <Shield className="w-8 h-8 text-earth-600" />
                </div>
                <h3 className="font-bold text-earth-700">Validado</h3>
                <p className="text-stone-600 text-sm">Cada registro es revisado por expertos</p>
              </div>
              <div className="text-center space-y-3">
                <div className="w-16 h-16 mx-auto bg-amber-100 rounded-2xl flex items-center justify-center">
                  <Award className="w-8 h-8 text-amber-600" />
                </div>
                <h3 className="font-bold text-earth-700">Accesible</h3>
                <p className="text-stone-600 text-sm">Mapa interactivo abierto a toda la comunidad</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-earth-200">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-nature-600 via-nature-700 to-earth-700 p-8 md:p-16 text-white text-center">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
            
            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20">
                <Search className="w-4 h-4" />
                <span className="text-sm font-medium">¿Encontraste un fósil?</span>
              </div>
              
              <h2 className="text-3xl md:text-5xl font-bold">
                Tu hallazgo puede ser importante
              </h2>
              
              <p className="text-nature-100 text-lg leading-relaxed">
                Cada registro contribuye al conocimiento geológico de nuestra región. 
                No importa si es pequeño o grande, todos los hallazgos son valiosos para la ciencia.
              </p>
              
              <Link 
                to={isAuthenticated ? "/fossil-form" : "/register"} 
                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-nature-700 rounded-2xl font-bold text-lg transition-all hover:shadow-xl hover:shadow-black/10 hover:-translate-y-1"
              >
                {isAuthenticated ? 'Registrar Hallazgo' : 'Unirse al Proyecto'}
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// Animated counter component
function AnimatedCounter({ value, suffix }: { value: number; suffix: string }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const duration = 2000;
    const steps = 60;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    
    return () => clearInterval(timer);
  }, [value]);
  
  return <span>{count}{suffix}</span>;
}

interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  step: string;
  gradient: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, step, gradient }) => {
  return (
    <div className="relative group">
      <div className="card-plain text-center h-full hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
        <div className="relative mb-6 inline-block">
          <div className={`w-20 h-20 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center mx-auto shadow-lg group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="w-10 h-10 text-white" />
          </div>
          <div className="absolute -top-3 -right-3 w-10 h-10 bg-fossil-50 rounded-full flex items-center justify-center font-bold text-lg shadow-md border-2 border-fossil-200 text-earth-700">
            {step}
          </div>
        </div>
        <h3 className="text-xl font-bold text-earth-700 mb-3">{title}</h3>
        <p className="text-stone-600 leading-relaxed">{description}</p>
      </div>
    </div>
  );
};
