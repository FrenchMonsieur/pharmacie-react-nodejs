// panneau menthe a gauche des pages connexion et changement de mot de passe
function PanneauConnexion() {
    return (
        <div className="connexion__panneau">
            {/* embleme mediflore (memes mesures que le logo) */}
            <svg width="56" height="56" viewBox="0 0 44 44" aria-hidden="true">
                <rect width="44" height="44" rx="13.2" fill="#0F7A63" />
                <rect x="16.72" y="6.16" width="10.56" height="13.2" rx="5.28" fill="#FFFFFF" />
                <rect x="16.72" y="24.64" width="10.56" height="13.2" rx="5.28" fill="#FFFFFF" />
                <rect x="6.16" y="16.72" width="13.2" height="10.56" rx="5.28" fill="#FFFFFF" />
                <rect x="24.64" y="16.72" width="13.2" height="10.56" rx="5.28" fill="#FFFFFF" />
                <circle cx="22" cy="22" r="3.3" fill="#E3F2EC" />
                <path d="M0 4.4 Q0 0 7.48 0 Q7.48 4.4 0 4.4 Z" transform="translate(27.72 5.8) rotate(-20)" fill="#E3F2EC" />
            </svg>

            <h1>Votre pharmacie,<br />le conseil en plus.</h1>
            <p>Commandez vos médicaments et retrouvez l'historique de vos commandes dans votre espace.</p>

            <ul>
                <li>Prix HT et TTC affichés</li>
                <li>Catalogue réservé aux professionnels</li>
                <li>Connexion sécurisée</li>
            </ul>
        </div>
    );
}

export default PanneauConnexion;
