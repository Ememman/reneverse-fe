'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

interface ReneverseLogoProps extends React.SVGProps<SVGSVGElement> {
  variant?: 'badge' | 'glyph';
  animated?: boolean;
}

// Front face of the sculpted 3D "R" (outer silhouette + bowl counter via evenodd)
const R_FRONT_PATH =
  'M 23 18 H 51 C 64.5 18 73 26 73 37.5 C 73 46.2 67.6 52.8 59.2 55.2 L 75 79 H 58.2 L 44.4 57.5 H 38 V 79 H 23 V 18 Z M 38 30.5 V 45 H 49.5 C 55.2 45 58.5 42.1 58.5 37.7 C 58.5 33.4 55.2 30.5 49.5 30.5 H 38 Z';

// Extruded 3D back/depth silhouette (offset +6, +6)
const R_BACK_PATH =
  'M 29 24 H 57 C 70.5 24 79 32 79 43.5 C 79 52.2 73.6 58.8 65.2 61.2 L 81 85 H 64.2 L 50.4 63.5 H 44 V 85 H 29 V 24 Z M 44 36.5 V 51 H 55.5 C 61.2 51 64.5 48.1 64.5 43.7 C 64.5 39.4 61.2 36.5 55.5 36.5 H 44 Z';

// Connecting 3D bevel faces between front and back extrusions
const R_BEVEL_BOTTOM_STEM = 'M 23 79 H 38 L 44 85 H 29 Z';
const R_BEVEL_INNER_STEM = 'M 38 57.5 H 44.4 L 50.4 63.5 H 44 V 85 L 38 79 Z';
const R_BEVEL_BOTTOM_LEG = 'M 58.2 79 H 75 L 81 85 H 64.2 Z';
const R_BEVEL_RIGHT_LEG = 'M 59.2 55.2 L 75 79 L 81 85 L 65.2 61.2 Z';
const R_BEVEL_BOWL_CURVE =
  'M 68.5 24.5 C 72 28.2 73 32.6 73 37.5 C 73 46.2 67.6 52.8 59.2 55.2 L 65.2 61.2 C 73.6 58.8 79 52.2 79 43.5 C 79 38.6 78 34.2 74.5 30.5 Z';

export const ReneverseLogo = ({
  variant = 'badge',
  animated = false,
  className = 'w-full h-full',
  ...props
}: ReneverseLogoProps) => {
  const uid = React.useId().replace(/:/g, '');
  const id = (name: string) => `rv-logo-${name}-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <defs>
        {/* Soft ambient radial glow behind the 3D R */}
        <radialGradient id={id('glow')} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#EC4899" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#09090D" stopOpacity="0" />
        </radialGradient>

        {/* Glossy 3D front face gradient */}
        <linearGradient
          id={id('front')}
          x1="20"
          y1="16"
          x2="78"
          y2="82"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FAE8FF" />
          <stop offset="18%" stopColor="#D8B4FE" />
          <stop offset="48%" stopColor="#8B5CF6" />
          <stop offset="78%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>

        {/* Upper specular glass sheen across the R */}
        <linearGradient
          id={id('sheen')}
          x1="48"
          y1="16"
          x2="48"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#F5D0FE" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Illuminated bottom/left 3D extrusion bevel */}
        <linearGradient
          id={id('bevel-lit')}
          x1="23"
          y1="56"
          x2="78"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="50%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>

        {/* Deep shaded right/back 3D extrusion */}
        <linearGradient
          id={id('bevel-deep')}
          x1="34"
          y1="24"
          x2="82"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4C1D95" />
          <stop offset="55%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>

        {/* Floating crystal spark accent */}
        <radialGradient id={id('spark')} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </radialGradient>

        {/* Outer floating drop shadow */}
        <filter
          id={id('shadow')}
          x="-25%"
          y="-25%"
          width="150%"
          height="155%"
        >
          <feDropShadow
            dx="0"
            dy="4.5"
            stdDeviation="4"
            floodColor="#020617"
            floodOpacity="0.5"
          />
        </filter>

        {/* Soft shadow for floating accent gem */}
        <filter
          id={id('detail-shadow')}
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
        >
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="1.8"
            floodColor="#0F172A"
            floodOpacity="0.45"
          />
        </filter>

        {/* Clip path for specular light sweep across the R front face */}
        <clipPath id={id('front-clip')}>
          <path d={R_FRONT_PATH} fillRule="evenodd" />
        </clipPath>

        {/* Diagonal gloss sheen strip */}
        <linearGradient
          id={id('sheen-sweep')}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="0%"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.36" />
          <stop offset="56%" stopColor="#FAE8FF" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ambient radial glow for badge variant */}
      {variant === 'badge' &&
        (animated ? (
          <motion.circle
            cx="50"
            cy="50"
            r="46"
            fill={`url(#${id('glow')})`}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: [0.68, 1, 0.68], scale: [0.96, 1.04, 0.96] }}
            transition={{
              duration: 4.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: '50px 50px' }}
          />
        ) : (
          <circle cx="50" cy="50" r="46" fill={`url(#${id('glow')})`} />
        ))}

      {/* ============================= */}
      {/* 3D SCULPTED RENEVERSE "R"     */}
      {/* ============================= */}
      <motion.g
        initial={animated ? { opacity: 0, y: 6, scale: 0.9, rotate: -4 } : false}
        animate={animated ? { opacity: 1, y: 0, scale: 1, rotate: 0 } : undefined}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: '50px 50px' }}
      >
        <motion.g
          animate={
            animated
              ? { y: [0, -2.5, 0], rotate: [0, -1, 0.7, 0] }
              : undefined
          }
          transition={
            animated
              ? { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }
              : undefined
          }
          style={{ transformOrigin: '50px 50px' }}
        >
          <g filter={`url(#${id('shadow')})`}>
            {/* 3D Extruded Back Depth */}
            <path
              d={R_BACK_PATH}
              fillRule="evenodd"
              fill={`url(#${id('bevel-deep')})`}
            />

            {/* Connecting 3D Extrusion Bevel Faces */}
            <path d={R_BEVEL_INNER_STEM} fill={`url(#${id('bevel-deep')})`} />
            <path d={R_BEVEL_BOWL_CURVE} fill={`url(#${id('bevel-deep')})`} />
            <path d={R_BEVEL_RIGHT_LEG} fill={`url(#${id('bevel-deep')})`} />
            <path d={R_BEVEL_BOTTOM_STEM} fill={`url(#${id('bevel-lit')})`} />
            <path d={R_BEVEL_BOTTOM_LEG} fill={`url(#${id('bevel-lit')})`} />

            {/* Subtle rim bounce on bottom extrusion */}
            <path
              d="M 29.5 84.5 H 43.2 M 64.8 84.5 H 80.2"
              stroke="#E879F9"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.55"
            />

            {/* Front Glossy 3D "R" Face */}
            <path
              d={R_FRONT_PATH}
              fillRule="evenodd"
              fill={`url(#${id('front')})`}
            />

            {/* Upper Glass Specular Sheen */}
            <g clipPath={`url(#${id('front-clip')})`}>
              <path
                d="M 18 14 H 80 V 44 C 62 52 38 42 18 48 Z"
                fill={`url(#${id('sheen')})`}
              />

              {/* Periodic diagonal specular light sweep */}
              {animated && (
                <motion.rect
                  x="-36"
                  y="10"
                  width="30"
                  height="80"
                  fill={`url(#${id('sheen-sweep')})`}
                  transform="skewX(-22)"
                  initial={{ x: -36, opacity: 0 }}
                  animate={{ x: [-36, 130], opacity: [0, 0.95, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    repeatDelay: 4.5,
                    ease: 'easeInOut',
                  }}
                />
              )}
            </g>

            {/* Crisp 3D Top-Left Specular Rim */}
            <path
              d="M 24.4 76.5 V 19.5 H 51 C 60.8 19.5 68 24.4 70.6 31.8"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.85"
            />

            {/* Subtle inner counter rim highlight */}
            <path
              d="M 38.8 45.2 H 49.5 C 54.6 45.2 58 42.6 58.6 38.6"
              stroke="#F5D0FE"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeOpacity="0.55"
            />
          </g>

          {/* ============================= */}
          {/* FLOATING 3D CRYSTAL SPARK     */}
          {/* ============================= */}
          <g filter={`url(#${id('detail-shadow')})`}>
            <motion.g
              animate={
                animated
                  ? { y: [0, -2.2, 0.8, 0], scale: [1, 1.08, 0.96, 1] }
                  : undefined
              }
              transition={
                animated
                  ? {
                      duration: 4.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: 0.25,
                    }
                  : undefined
              }
              style={{ transformOrigin: '80px 22px' }}
            >
              <path
                d="M 80 12.5 C 81.2 18 84 20.8 89.5 22 C 84 23.2 81.2 26 80 31.5 C 78.8 26 76 23.2 70.5 22 C 76 20.8 78.8 18 80 12.5 Z"
                fill={`url(#${id('spark')})`}
              />
              <circle cx="79.2" cy="21" r="1.6" fill="#FFFFFF" fillOpacity="0.9" />
            </motion.g>
          </g>
        </motion.g>
      </motion.g>
    </svg>
  );
};

export const RENEVERSE_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><defs><radialGradient id="rv-glow" cx="50%" cy="48%" r="48%"><stop offset="0%" stop-color="#A855F7" stop-opacity="0.34"/><stop offset="55%" stop-color="#EC4899" stop-opacity="0.12"/><stop offset="100%" stop-color="#09090D" stop-opacity="0"/></radialGradient><linearGradient id="rv-front" x1="20" y1="16" x2="78" y2="82" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FAE8FF"/><stop offset="18%" stop-color="#D8B4FE"/><stop offset="48%" stop-color="#8B5CF6"/><stop offset="78%" stop-color="#6D28D9"/><stop offset="100%" stop-color="#EC4899"/></linearGradient><linearGradient id="rv-sheen" x1="48" y1="16" x2="48" y2="56" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.62"/><stop offset="55%" stop-color="#F5D0FE" stop-opacity="0.16"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient><linearGradient id="rv-bevel-lit" x1="23" y1="56" x2="78" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#A78BFA"/><stop offset="50%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#BE185D"/></linearGradient><linearGradient id="rv-bevel-deep" x1="34" y1="24" x2="82" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#4C1D95"/><stop offset="55%" stop-color="#312E81"/><stop offset="100%" stop-color="#1E1B4B"/></linearGradient><radialGradient id="rv-spark" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="45%" stop-color="#67E8F9"/><stop offset="100%" stop-color="#8B5CF6"/></radialGradient><filter id="rv-shadow" x="-25%" y="-25%" width="150%" height="155%"><feDropShadow dx="0" dy="4.5" stdDeviation="4" flood-color="#020617" flood-opacity="0.5"/></filter><clipPath id="rv-front-clip"><path d="${R_FRONT_PATH}" fill-rule="evenodd"/></clipPath></defs><circle cx="50" cy="50" r="46" fill="url(#rv-glow)"/><g filter="url(#rv-shadow)"><path d="${R_BACK_PATH}" fill-rule="evenodd" fill="url(#rv-bevel-deep)"/><path d="${R_BEVEL_INNER_STEM}" fill="url(#rv-bevel-deep)"/><path d="${R_BEVEL_BOWL_CURVE}" fill="url(#rv-bevel-deep)"/><path d="${R_BEVEL_RIGHT_LEG}" fill="url(#rv-bevel-deep)"/><path d="${R_BEVEL_BOTTOM_STEM}" fill="url(#rv-bevel-lit)"/><path d="${R_BEVEL_BOTTOM_LEG}" fill="url(#rv-bevel-lit)"/><path d="${R_FRONT_PATH}" fill-rule="evenodd" fill="url(#rv-front)"/><g clip-path="url(#rv-front-clip)"><path d="M 18 14 H 80 V 44 C 62 52 38 42 18 48 Z" fill="url(#rv-sheen)"/></g><path d="M 24.4 76.5 V 19.5 H 51 C 60.8 19.5 68 24.4 70.6 31.8" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.85"/></g><path d="M 80 12.5 C 81.2 18 84 20.8 89.5 22 C 84 23.2 81.2 26 80 31.5 C 78.8 26 76 23.2 70.5 22 C 76 20.8 78.8 18 80 12.5 Z" fill="url(#rv-spark)"/><circle cx="79.2" cy="21" r="1.6" fill="#FFFFFF" fill-opacity="0.9"/></svg>`;

export const RENEVERSE_FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(RENEVERSE_LOGO_SVG)}`;

export default ReneverseLogo;
