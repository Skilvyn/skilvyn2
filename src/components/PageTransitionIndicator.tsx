import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export const PageTransitionIndicator: React.FC = () => {
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Reset and start animation on route change
    setLoading(true);
    setProgress(0);

    // Progression increments to give immediate responsive feedback
    const t1 = setTimeout(() => setProgress(35), 40);
    const t2 = setTimeout(() => setProgress(75), 180);
    const t3 = setTimeout(() => setProgress(100), 320);
    const t4 = setTimeout(() => {
      setLoading(false);
      setProgress(0);
    }, 550);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [location.pathname, location.search]);

  return (
    <AnimatePresence>
      {loading && (
        <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
          {/* Top Progress Bar */}
          <div className="relative w-full h-[2.5px] bg-transparent overflow-hidden">
            <motion.div
              initial={{ width: '0%', opacity: 1 }}
              animate={{
                width: `${progress}%`,
                opacity: progress === 100 ? 0 : 1,
              }}
              transition={{
                width: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.25, delay: progress === 100 ? 0.15 : 0 },
              }}
              className="h-full bg-gradient-to-r from-[#2563EB] via-[#60A5FA] to-[#D4AF37] relative"
            >
              {/* Glowing leading edge */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-24 h-4 bg-[#60A5FA] rounded-full blur-sm opacity-80" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-2 bg-[#D4AF37] rounded-full blur-[1px] opacity-100" />
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
