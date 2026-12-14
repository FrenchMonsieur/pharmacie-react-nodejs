import { Link } from 'react-router';
import './Logo.css';

// logo mediflore : embleme + nom + descripteur (mesures du figma)
// blanc = version pour fond fonce (footer)
function Logo({ blanc = false }) {
    // couleurs qui changent selon la version
    const fond = blanc ? '#FFFFFF' : '#0F7A63';
    const petales = blanc ? '#0F7A63' : '#FFFFFF';

    return (
        <Link to="/" className={blanc ? 'logo logo--blanc' : 'logo'}>
            {/* embleme 44x44 : croix de 4 petales, coeur menthe, petite feuille */}
            <svg className="logo__embleme" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
                <rect width="44" height="44" rx="13.2" fill={fond} />
                {/* petales haut, bas, gauche, droit */}
                <rect x="16.72" y="6.16" width="10.56" height="13.2" rx="5.28" fill={petales} />
                <rect x="16.72" y="24.64" width="10.56" height="13.2" rx="5.28" fill={petales} />
                <rect x="6.16" y="16.72" width="13.2" height="10.56" rx="5.28" fill={petales} />
                <rect x="24.64" y="16.72" width="13.2" height="10.56" rx="5.28" fill={petales} />
                {/* coeur menthe */}
                <circle cx="22" cy="22" r="3.3" fill="#E3F2EC" />
                {/* feuille */}
                <path d="M0 4.4 Q0 0 7.48 0 Q7.48 4.4 0 4.4 Z" transform="translate(27.72 5.8) rotate(-20)" fill={blanc ? '#0F7A63' : '#E3F2EC'} />
            </svg>

            {/* nom et descripteur */}
            <span>
                <span className="logo__nom">Médi<span>flore</span></span>
                <span className="logo__sous-titre">Pharmacie & bien-être</span>
            </span>
        </Link>
    );
}

export default Logo;
