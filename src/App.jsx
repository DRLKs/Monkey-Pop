/**
 * Contenedor principal, contiene el selector de versiones, la versión clásica (2024)
 * y la versión remasterizada (V2).
 */

import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';

import VersionSelector from './pages/VersionSelector';
import VersionSwitcher from './components/VersionSwitcher';

// Versión Clásica 2024 (conservada intacta)
import { Menu } from './pages/Menu';
import Juego from './pages/Juego';
import Ajustes from './pages/Ajustes';
import Tutorial from './pages/Tutorial';
import Creditos from './pages/Creditos';
import MonoInfo from './pages/MonoInfo';
import InfoJuego from './pages/InfoJuego';
import AccesibilidadPanel from './pages/AccesibilidadPanel';
import { UIProvider } from './context/UIContext';
import ColorBlindFilter from './components/accesibilidad/ColorBlindFilter';

// Versión Remasterizada (V2)
import V2App from './v2/V2App';

function App() {
  return (
    <HashRouter>
      <UIProvider>
        <ColorBlindFilter />
        <VersionSwitcher />
        <Routes>
          {/* Selector inicial de versiones */}
          <Route path="/" element={<VersionSelector />} />

          {/* Versión Clásica 2024 */}
          <Route path="/v1" element={<Menu />} />
          <Route path="/v1/juego" element={<Juego />} />
          <Route path="/v1/ajustes" element={<Ajustes />} />
          <Route path="/v1/tutorial" element={<Tutorial />} />
          <Route path="/v1/creditos" element={<Creditos />} />
          <Route path="/v1/monoInfo" element={<MonoInfo />} />
          <Route path="/v1/infoJuego" element={<InfoJuego />} />
          <Route path="/v1/accesibilidad" element={<AccesibilidadPanel />} />

          {/* Versión Remasterizada */}
          <Route path="/v2/*" element={<V2App />} />

          {/* Cualquier otra ruta redirige al selector */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </UIProvider>
    </HashRouter>
  );
}

export default App;
