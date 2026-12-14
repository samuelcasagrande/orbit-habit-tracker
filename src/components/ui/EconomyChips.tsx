import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CLAY_ASSETS } from '../../assets/clay';
import { useOrbit } from '../../context/OrbitContext';
import { useTranslation } from 'react-i18next';

interface CoinChipProps {
  onClick?: () => void;
  className?: string;
}

export const CoinChip: React.FC<CoinChipProps> = ({ onClick, className = '' }) => {
  const navigate = useNavigate();
  const { profile, formatNumber } = useOrbit();
  const { t } = useTranslation();

  const handleClick = onClick ?? (() => navigate('/perfil?section=extrato'));

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`${t('currencyCap')}: ${formatNumber(profile.coins)}`}
      title={t('profile.ledger')}
      className={`inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant px-3 py-1.5 transition-colors duration-state-change hover:bg-moeda-container ${className}`}
    >
      <img src={CLAY_ASSETS.clayCoin} alt="" aria-hidden="true" className="h-6 w-6 shrink-0" />
      <span className="font-label text-label-lg text-moeda tabular-nums">
        {formatNumber(profile.coins)}
      </span>
    </button>
  );
};

export const ShieldChip: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  const { profile } = useOrbit();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${t('shieldModal.title')}: ${profile.streakShields}`}
      title={t('shieldModal.title')}
      className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-1.5 transition-colors duration-state-change hover:bg-ordem-container"
    >
      <img
        src={CLAY_ASSETS.clayShield}
        alt=""
        aria-hidden="true"
        className="h-5 w-5 rounded-full object-cover"
      />
      <span className="font-label text-label-lg text-ordem tabular-nums">
        {profile.streakShields}
      </span>
    </button>
  );
};
