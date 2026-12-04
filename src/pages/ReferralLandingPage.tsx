import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { fetchAffiliateBySlug, trackAffiliateReferralClick } from '../services/courseService';

const ReferralLandingPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const aff = await fetchAffiliateBySlug(slug);
        if (!aff) {
          setError('This referral link is invalid or inactive.');
          return;
        }
        setCode(aff.referral_code);
        localStorage.setItem('tfe_promo', aff.referral_code);
        trackAffiliateReferralClick(slug).catch(() => undefined);
        // Soft redirect to course with promo
        navigate(`/online-learning?promo=${encodeURIComponent(aff.referral_code)}`, {
          replace: true,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not resolve referral');
      }
    })();
  }, [slug, navigate]);

  return (
    <div className="min-h-[calc(100vh-80px)] pt-28 pb-16 px-4 flex justify-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-md text-center"
      >
        <h1 className="text-2xl font-bold text-white">Opening partner offer…</h1>
        {code && (
          <p className="mt-2 text-sm text-[#94A3B8]">
            Promo <span className="text-[#D4AF37] font-semibold">{code}</span> applied.
          </p>
        )}
        {error && (
          <>
            <p className="mt-3 text-sm text-red-400">{error}</p>
            <Link
              to="/online-learning"
              className="mt-4 inline-block text-sm text-[#60A5FA] hover:underline"
            >
              Continue to course
            </Link>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default ReferralLandingPage;
