import { memo, useId } from 'react';
import ProjectAppIcon from './ProjectAppIcon';

function ProjectCoverArt({ name, category, logoUrl, iconKey, iconColor }) {
  const patternId = useId();

  return (
    <div
      className="dn-cover-art position-relative w-100 h-100 overflow-hidden d-flex align-items-center justify-content-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 150"
        preserveAspectRatio="xMidYMid slice"
        className="position-absolute top-0 start-0 w-100 h-100"
      >
        <defs>
          <pattern
            id={patternId}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width="400" height="150" fill={`url(#${patternId})`} />
        <circle cx="340" cy="24" r="78" fill="rgba(255,255,255,0.1)" />
        <circle cx="62" cy="132" r="68" fill="rgba(15,23,42,0.18)" />
      </svg>

      {/* Subtle glass halo behind centered app icon */}
      <div
        className="position-relative d-flex align-items-center justify-content-center"
        style={{
          zIndex: 1,
          padding: 6,
          borderRadius: 24,
          background: 'rgba(255, 255, 255, 0.14)',
          border: '1px solid rgba(255, 255, 255, 0.24)',
          boxShadow: '0 14px 32px rgba(15, 23, 42, 0.28)',
          backdropFilter: 'blur(6px)',
        }}
      >
        <ProjectAppIcon
          name={name}
          category={category}
          logoUrl={logoUrl}
          iconKey={iconKey}
          iconColor={iconColor}
          size={58}
          radius={18}
        />
      </div>
    </div>
  );
}

export default memo(ProjectCoverArt);
