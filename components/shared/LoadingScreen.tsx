import React from 'react';

/** Ecran de chargement EDC Panorama (scanner de code-barres). Styles : #edc-loader dans index.css. */
const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Préparation de votre espace…' }) => (
  <div id="edc-loader" role="status" aria-live="polite">
    <div className="edc-loader-content">
      <div className="edc-scanner" aria-hidden="true">
      <svg viewBox="0 0 132 132" xmlns="http://www.w3.org/2000/svg">
        <g strokeWidth="3.6" fill="none" strokeLinecap="round" stroke="#78aaff">
          <path d="M13 47 V35 Q13 28 20 28 H33 M99 28 H112 Q119 28 119 35 V47 M119 85 V97 Q119 104 112 104 H99 M33 104 H20 Q13 104 13 97 V85" />
        </g>
        <g fill="#f2f7ff">
          <rect x="26" y="43" width="3" height="46" rx=".6"/><rect x="32" y="43" width="2" height="46" rx=".6"/>
          <rect x="37" y="43" width="5" height="46" rx=".6"/><rect x="45" y="43" width="1" height="46" rx=".6"/>
          <rect x="49" y="43" width="3" height="46" rx=".6"/><rect x="55" y="43" width="5" height="46" rx=".6"/>
          <rect x="63" y="43" width="2" height="46" rx=".6"/><rect x="68" y="43" width="1" height="46" rx=".6"/>
          <rect x="72" y="43" width="4" height="46" rx=".6"/><rect x="78" y="43" width="2" height="46" rx=".6"/>
          <rect x="83" y="43" width="6" height="46" rx=".6"/><rect x="92" y="43" width="1" height="46" rx=".6"/>
          <rect x="96" y="43" width="3" height="46" rx=".6"/><rect x="103" y="43" width="3" height="46" rx=".6"/>
        </g>
        <g className="edc-laser" strokeLinecap="round">
          <path d="M8 66 H124" stroke="#35f6ec" strokeWidth="4" />
          <path d="M8 66 H124" stroke="#d2fffc" strokeWidth="1.5" />
        </g>
      </svg>
      </div>
      <h1 className="edc-loader-title">EDC Panorama</h1>
      <p className="edc-loader-text">{message}</p>
    </div>
  </div>
);

export default LoadingScreen;
