import { useEffect } from 'react';
import './ConseilPopup.css';

// faux contact pour le projet
const TELEPHONE_AFFICHE = '01 84 60 25 37';
const TELEPHONE_LIEN = 'tel:+33184602537';
const EMAIL = 'conseil@mediflore.fr';

// pop-up "besoin d'un conseil ?" : appeler ou envoyer un mail
// ouvert = true pour l'afficher, fermer = fonction qui la cache
function ConseilPopup({ ouvert, fermer }) {
    // la touche echap ferme la pop-up
    useEffect(() => {
        if (!ouvert) {
            return;
        }

        function toucheClavier(e) {
            if (e.key === 'Escape') {
                fermer();
            }
        }

        window.addEventListener('keydown', toucheClavier);
        return () => window.removeEventListener('keydown', toucheClavier);
    }, [ouvert, fermer]);

    if (!ouvert) {
        return null;
    }

    return (
        // fond sombre : un clic dessus ferme la pop-up
        <div className="popup__fond" onClick={fermer}>
            {/* la carte : un clic dedans ne ferme pas */}
            <div className="popup" role="dialog" aria-modal="true" aria-labelledby="popup-titre" onClick={(e) => e.stopPropagation()}>
                <button className="popup__fermer" onClick={fermer} aria-label="Fermer">×</button>

                <p className="popup__surtitre">Conseil pharmacien</p>
                <h2 id="popup-titre">Besoin d'un conseil ?</h2>
                <p className="popup__intro">Nos pharmaciens vous répondent du lundi au samedi, de 9 h à 19 h.</p>

                {/* choix 1 : appeler */}
                <a className="popup__choix" href={TELEPHONE_LIEN}>
                    <span className="popup__icone">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                        </svg>
                    </span>
                    <span>
                        <strong>Appeler un pharmacien</strong>
                        <span>{TELEPHONE_AFFICHE}</span>
                    </span>
                </a>

                {/* choix 2 : envoyer un mail */}
                <a className="popup__choix" href={`mailto:${EMAIL}?subject=Demande%20de%20conseil`}>
                    <span className="popup__icone">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="5" width="18" height="14" rx="2" />
                            <path d="m3 7 9 6 9-6" />
                        </svg>
                    </span>
                    <span>
                        <strong>Envoyer un e-mail</strong>
                        <span>{EMAIL}</span>
                    </span>
                </a>

                <p className="popup__note">En cas d'urgence, appelez le 15.</p>
            </div>
        </div>
    );
}

export default ConseilPopup;
