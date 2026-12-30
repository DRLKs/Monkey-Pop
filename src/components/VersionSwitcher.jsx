import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../styles/versionSwitcher.css';

function SwitchVersionIcon() {
  return (
    <svg
      className="vs-icon"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 3l4 4-4 4" />
      <path d="M20 7H4" />
      <path d="M8 21l-4-4 4-4" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function VersionSwitcher() {
  const location = useLocation();
  const navigate = useNavigate();

  const path = location.pathname;

  // No mostrar en el selector principal ('/') ni en '/v2/*' (V2 lo integra en su barra superior)
  if (!path || path === '/' || path.startsWith('/v2')) {
    return null;
  }

  // Solo mostrar en rutas de la versión clásica (/v1 y /v1/*)
  if (!path.startsWith('/v1')) {
    return null;
  }

  const isV1Menu = path === '/v1' || path === '/v1/';
  const positionClass = isV1Menu ? 'pos-top-left' : 'pos-bottom-right';

  const handleBackToSelector = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    navigate('/');
  };

  return (
    <div
      className={`version-switcher-wrap ${positionClass}`}
      role="navigation"
      aria-label="Selector de versión"
    >
      <button
        type="button"
        className="version-switcher-btn"
        onClick={handleBackToSelector}
        title="Volver al menú de selección de versión"
      >
        <SwitchVersionIcon />
        <span className="vs-label">Cambiar versión</span>
        <span className="vs-badge">2024</span>
      </button>
    </div>
  );
}

export default VersionSwitcher;
