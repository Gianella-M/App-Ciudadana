import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Map, Camera, Shield, Users, TrendingUp, Award, Clock } from 'lucide-react';
import { StatsCard } from '../components/ui/StatsCard';

export const Home: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-earth-700 to-earth-900 text-white rounded-2xl overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.4\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          }} />
        </div>
        <div className="relative container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Fósiles Urbanos Corrientes
            </h1>
            <p className="text-xl md:text-2xl text-earth-100 mb-8">
              Plataforma de ciencia ciudadana para el registro y validación de fósiles urbanos. 
              Descubre, documenta y contribuye al patrimonio geológico de nuestra ciudad.
            </p>
            {!isAuthenticated ? (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register" className="btn-primary bg-nature-600 hover:bg-nature-700 text-center">
                  Registrarse
                </Link>
                <Link to="/login" className="btn-secondary bg-white/20 hover:bg-white/30 text-white text-center">
                  Iniciar Sesión
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/fossil-form" className="btn-primary bg-nature-600 hover:bg-nature-700 text-center">
                  Registrar Hallazgo
                </Link>
                <Link to="/map" className="btn-secondary bg-white/20 hover:bg-white/30 text-white text-center">
                  Explorar Mapa
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard
            title="Hallazgos Registrados"
            value="150+"
            icon={TrendingUp}
            color="nature"
          />
          <StatsCard
            title="Fósiles Validados"
            value="120+"
            icon={Shield}
            color="earth"
          />
          <StatsCard
            title="Ciudadanos Activos"
            value="80+"
            icon={Users}
            color="amber"
          />
        </div>
      </section>

      {/* Features Section */}
      <section>
        <h2 className="section-title text-center">¿Cómo funciona?</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard
            icon={Camera}
            title="Registra Hallazgos"
            description="Sube fotos y geolocalización de fósiles que encuentres en la ciudad"
            step="1"
          />
          <FeatureCard
            icon={Shield}
            title="Validación Científica"
            description="Expertos validan cada registro antes de su publicación"
            step="2"
          />
          <FeatureCard
            icon={Map}
            title="Mapa Interactivo"
            description="Explora los fósiles aprobados en un mapa interactivo"
            step="3"
          />
          <FeatureCard
            icon={Award}
            title="Contribuye"
            description="Tu participación ayuda al conocimiento científico de la región"
            step="4"
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-nature-600 to-nature-700 rounded-2xl p-8 md:p-12 text-white text-center">
        <Clock className="w-12 h-12 mx-auto mb-4" />
        <h2 className="text-2xl md:text-3xl font-bold mb-4">
          ¿Encontraste un fósil?
        </h2>
        <p className="text-nature-100 mb-6 max-w-2xl mx-auto">
          Cada hallazgo cuenta. Regístralo ahora y contribuye al proyecto de ciencia ciudadana 
          para preservar nuestro patrimonio geológico.
        </p>
        <Link to={isAuthenticated ? "/fossil-form" : "/register"} className="btn-primary bg-white text-nature-700 hover:bg-nature-50">
          {isAuthenticated ? 'Registrar Fósil' : 'Unirse al Proyecto'}
        </Link>
      </section>
    </div>
  );
};

interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  step: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, step }) => {
  return (
    <div className="card-plain text-center group hover:shadow-large transition-all">
      <div className="relative mb-4">
        <div className="w-16 h-16 bg-earth-100 rounded-xl flex items-center justify-center mx-auto group-hover:bg-earth-200 transition-colors">
          <Icon className="w-8 h-8 text-earth-600" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 bg-nature-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
          {step}
        </div>
      </div>
      <h3 className="text-lg font-semibold text-earth-700 mb-2">{title}</h3>
      <p className="text-stone-600 text-sm">{description}</p>
    </div>
  );
};
