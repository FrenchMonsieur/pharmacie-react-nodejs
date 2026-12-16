import { Link } from 'react-router';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import './Profil.css';

// nom affiché pour chaque rôle de la base
const ROLES = {
    admin: 'Administrateur',
    fournisseur: 'Fournisseur',
    professionnel: 'Professionnel de santé'
};

// initiales du nom : "Administrateur GSB" -> "AG"
function initiales(nom) {
    return nom
        .split(' ')
        .filter((mot) => mot)
        .slice(0, 2)
        .map((mot) => mot[0].toUpperCase())
        .join('');
}

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
// le state local s'appelle "profil" pour ne pas le confondre avec l'utilisateur connecté de App.jsxx   
function Profil({ setUtilisateur }) {
    const [profil, setProfil] = useState(null);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');

    useEffect(() => {
        async function chargerProfil() {
            try {
                // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
                // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
                const reponse = await fetch('http://localhost:3000/api/remember-me', {
                    credentials: 'include'
                });

                // 401 : la session a expiré (15 min sans activité)
                // on vide l'utilisateur, ce qui renvoie automatiquement vers la page de connexion
                if (reponse.status === 401) {
                    toast.info('Votre session a expiré, veuillez vous reconnecter.', { toastId: 'session-expiree' });
                    setUtilisateur(null);
                    return;
                }

                if (!reponse.ok) {
                    throw new Error(`Erreur HTTP ${reponse.status}`);
                }

                const donnees = await reponse.json();

                setProfil(donnees);
            } catch (err) {
                console.error(err);

                setErreur('Impossible de charger le profil.');
            } finally {
                setChargement(false);
            }
        }

        chargerProfil();
    }, []);

    if (chargement) {
        return (
            <section className="profil-page">
                <div className="profil-message">Chargement du profil...</div>
            </section>
        );
    }

    if (erreur) {
        return (
            <section className="profil-page">
                <div className="profil-message">{erreur}</div>
            </section>
        );
    }

    const role = ROLES[profil.role] || profil.role;

    return (
        <section className="profil-page">
            {/* fil d'ariane */}
            <nav className="profil-page__ariane">
                <Link to="/">Accueil</Link>
                <span>›</span>
                <span className="profil-page__ariane-actif">Mon compte</span>
            </nav>

            <h1 className="profil-page__titre">Mon compte</h1>

            <div className="profil">
                {/* carte identité à gauche */}
                <div className="profil__carte">
                    <div className="profil__bandeau"></div>
                    <div className="profil__avatar">{initiales(profil.nom)}</div>
                    <h2>{profil.nom}</h2>
                    <p className="profil__email">{profil.email}</p>
                    <span className="profil__role">{role}</span>
                </div>

                {/* infos à droite */}
                <div className="profil__infos">
                    <p className="profil__surtitre">Mes informations</p>

                    <div className="profil__ligne">
                        <span className="profil__icone">
                            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
                        </span>
                        <div>
                            <p className="profil__label">Nom</p>
                            <p className="profil__valeur">{profil.nom}</p>
                        </div>
                    </div>

                    <div className="profil__ligne">
                        <span className="profil__icone">
                            <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
                        </span>
                        <div>
                            <p className="profil__label">E-mail</p>
                            <p className="profil__valeur">{profil.email}</p>
                        </div>
                    </div>

                    <div className="profil__ligne">
                        <span className="profil__icone">
                            <svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
                        </span>
                        <div>
                            <p className="profil__label">Rôle</p>
                            <p className="profil__valeur">{role}</p>
                        </div>
                    </div>

                    <div className="profil__ligne">
                        <span className="profil__icone">
                            <svg viewBox="0 0 24 24"><path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
                        </span>
                        <div>
                            <p className="profil__label">Adresse</p>
                            <p className="profil__valeur">{profil.adresse || 'Non renseignée'}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default Profil;
