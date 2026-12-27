import {useId} from 'react';
import './finish-badge.css';

export function FinishBadge() {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  return <svg className="finish-badge" role="img" aria-label="完成啦" viewBox="0 0 200 110">
    <defs>
      <linearGradient id={id+'gold'} x2="0" y2="1">
        <stop stopColor="#fffda9"/><stop offset=".52" stopColor="#ffda48"/><stop offset="1" stopColor="#ff9620"/>
      </linearGradient>
      <path id={id+'star'} d="M0-27 8-10 27-8 13 6 17 25 0 16-17 25-13 6-27-8-8-10Z"/>
    </defs>
    <g stroke="#813e13" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill={'url(#'+id+'gold)'}>
      <path d="M72 27H49Q46 60 79 58M128 27H151Q154 60 121 58" fill="none" strokeWidth="12"/>
      <path d="M72 27H49Q46 60 79 58M128 27H151Q154 60 121 58" fill="none" stroke="#ffde52" strokeWidth="6"/>
      <path d="M91 68H109V87H91ZM69 19H131Q134 75 100 75Q66 75 69 19Z"/>
      <rect x="64" y="12" width="72" height="13" rx="6"/>
      <path d="M79 85Q100 81 121 85L126 99H74Z"/>
      <use href={'#'+id+'star'} transform="translate(100 46) scale(.59)" fill="#f66e34" stroke="#b14915"/>
      <use href={'#'+id+'star'} transform="translate(26 69) rotate(-18) scale(.59)"/>
      <use href={'#'+id+'star'} transform="translate(174 69) rotate(18) scale(.59)"/>
      <path d="M15 32l12 6M185 32l-12 6M45 82l-5 9M155 82l5 9" stroke="#fff5ab" strokeWidth="6"/>
    </g>
  </svg>;
}
