import React, { useRef } from 'react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string; // e.g. "rgba(59, 130, 246, 0.15)"
}

export const TiltCard: React.FC<TiltCardProps> = ({ children, className = '', glowColor }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  // Dampen the movements with a spring for ultra-smooth transitions
  const springConfig = { stiffness: 150, damping: 15 };
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [15, -15]), springConfig);
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-15, 15]), springConfig);
  
  // Glare / Glow coordinates that follow mouse
  const background = useTransform(
    [x, y],
    ([latestX, latestY]: number[]) => {
      if (!glowColor) return 'transparent';
      const pctX = (latestX + 0.5) * 100;
      const pctY = (latestY + 0.5) * 100;
      return `radial-gradient(circle 220px at ${pctX}% ${pctY}%, ${glowColor}, transparent)`;
    }
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Explicit center-relative coordinates
    const mouseX = e.clientX - rect.left - (width / 2);
    const mouseY = e.clientY - rect.top - (height / 2);
    
    // Normalize values between -0.5 and 0.5
    x.set(mouseX / width);
    y.set(mouseY / height);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div style={{ perspective: '1000px', transformStyle: 'preserve-3d' }} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative rounded-2xl overflow-hidden transition-shadow duration-300 h-full ${className}`}
      >
        {/* Dynamic Glow Overlay following cursor */}
        {glowColor && (
          <motion.div
            className="absolute inset-0 pointer-events-none opacity-40 group-hover:opacity-100 transition-opacity duration-300"
            style={{ background }}
          />
        )}
        
        {/* Content wrapper with transformStyle preserve-3d */}
        <div style={{ transform: 'translateZ(30px)', transformStyle: 'preserve-3d' }} className="relative z-10 h-full">
          {children}
        </div>
      </motion.div>
    </div>
  );
};
