import Configurator from './components/Configurator';

export default function App() {
  return (
    <div>
      <h1>Pricing Calculator</h1>
      <p style={{ color: '#64748b', marginBottom: '1rem' }}>
        Configure material, options, and quantity. Total updates as inputs update.
      </p>
      <Configurator />
    </div>
  );
}
