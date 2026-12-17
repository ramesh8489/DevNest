import { memo, useEffect, useMemo, useState } from 'react';
import { getCategoryStyle, getProjectInitials } from '../utils/categoryUtils';
import {
  resolveIconGradient,
  resolveProjectGlyph,
} from '../utils/iconCatalog';
import { parseSafeImageSource } from '../utils/validation';

/**
 * Crisp squircle app icon for DevNest projects.
 * Supports uploaded/URL raster logos, user-selected preset vector glyphs,
 * custom icon background gradients, or category-based defaults.
 */
function ProjectAppIcon({
  name,
  category,
  logoUrl,
  iconKey = '',
  iconColor = '',
  size = 84,
  radius = 22,
  className = '',
  showInitials = false,
}) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  const catStyle = useMemo(() => getCategoryStyle(category), [category]);
  const safeLogoSrc = useMemo(() => parseSafeImageSource(logoUrl), [logoUrl]);
  const initials = useMemo(() => getProjectInitials(name), [name]);
  const Glyph = useMemo(
    () => resolveProjectGlyph(iconKey, category),
    [iconKey, category]
  );
  const bgGradient = useMemo(
    () => resolveIconGradient(iconColor, catStyle.gradient),
    [iconColor, catStyle.gradient]
  );

  const hasCustomLogo = Boolean(safeLogoSrc && !logoFailed);
  const iconSize = Math.max(18, Math.round(size * 0.44));

  return (
    <div
      className={`dn-app-icon position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0 overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: hasCustomLogo ? 'var(--dn-surface)' : bgGradient,
      }}
    >
      {hasCustomLogo ? (
        <img
          src={safeLogoSrc}
          alt={`${name} app icon`}
          loading="lazy"
          decoding="async"
          onError={() => setLogoFailed(true)}
          className="w-100 h-100"
          style={{ objectFit: 'cover' }}
        />
      ) : (
        <>
          <span className="dn-app-icon-sheen" aria-hidden="true" />
          {showInitials ? (
            <span
              className="fw-bold dn-heading text-white position-relative"
              style={{
                fontSize: Math.max(14, Math.round(size * 0.34)),
                letterSpacing: '-0.03em',
                zIndex: 1,
              }}
            >
              {initials}
            </span>
          ) : (
            <Glyph
              size={iconSize}
              strokeWidth={1.9}
              color="#ffffff"
              className="position-relative"
              style={{
                zIndex: 1,
                filter: 'drop-shadow(0 2px 6px rgba(15, 23, 42, 0.28))',
              }}
              aria-hidden="true"
            />
          )}
        </>
      )}
    </div>
  );
}

export default memo(ProjectAppIcon);
