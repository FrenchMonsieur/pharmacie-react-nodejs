import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";

import "./Connexion.css";
import PanneauConnexion from "../components/PanneauConnexion.jsx";

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
const ChangementMdp = ({ setUtilisateur }) => {
    const [ancien_mot_de_passe, setAncienMotDePasse] = useState("");
    const [mot_de_passe, setMotDePasse] = useState("");
    const [confirmer_mot_de_passe, setConfirmerMotDePasse] = useState("");
    const [erreurs, setErreurs] = useState({});
    const naviguer = useNavigate();

    // Vérifie le mot de passe avant l'envoi
    const validerFormulaire = () => {
        const erreurs = {};
        if (!ancien_mot_de_passe) {
            erreurs.ancien_mot_de_passe = "L'ancien mot de passe est obligatoire";
        }
        if (!mot_de_passe) {
            erreurs.mot_de_passe = "Le mot de passe est obligatoire";
        }
        if (!confirmer_mot_de_passe) {
            erreurs.confirmer_mot_de_passe = "La confirmation du mot de passe est obligatoire";
        }
        if (mot_de_passe !== confirmer_mot_de_passe) {
            erreurs.confirmer_mot_de_passe = "Les mots de passe ne correspondent pas";
        }
        return erreurs;
    };

    // Gère l'envoi du formulaire
    const gererSoumission = async (e) => {
        e.preventDefault(); // empêche le rechargement de la page lors de la soumission du formulaire

        // Vérifie les champs du formulaire
        const erreursValidation = validerFormulaire();
        if (Object.keys(erreursValidation).length > 0) {
            setErreurs(erreursValidation);
            return;
        }

        try {
            // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
            // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
            const reponse = await fetch("http://localhost:3000/api/ChangementMotDePasse", {
                credentials: 'include',
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ ancien_mot_de_passe, mot_de_passe, confirmer_mot_de_passe }),
            });
            // 401 : la session a expiré (15 min sans activité)
            // on vide l'utilisateur, ce qui renvoie automatiquement vers la page de connexion
            if (reponse.status === 401) {
                toast.info('Votre session a expiré, veuillez vous reconnecter.', { toastId: 'session-expiree' });
                setUtilisateur(null);
                return;
            }

            const donnees = await reponse.json();

            if (reponse.ok) {
                // le serveur vient de détruire la session : plus personne n'est connecté
                setUtilisateur(null);
                naviguer("/connexion")
                toast.success("Mot de passe changé avec succès !");
            } else {
                toast.error(donnees.erreur || "Échec du changement de mot de passe");
            }
        } catch (erreur) {
            console.error("Erreur pendant le changement de mot de passe :", erreur);
            toast.error("Une erreur est survenue. Veuillez réessayer plus tard.");
        }
    };

    return (
        <div className="connexion">
            {/* panneau menthe a gauche */}
            <PanneauConnexion />

            {/* formulaire a droite */}
            <div className="conteneur-connexion">
                <p className="connexion__surtitre">Première connexion</p>
                <h2>Changement de mot de passe</h2>
                <p className="connexion__intro">Choisissez un nouveau mot de passe personnel avant d'accéder au catalogue.</p>
                <form onSubmit={gererSoumission}>
                    <div className="groupe-formulaire">
                        <label>Ancien mot de passe</label>
                        <input
                            type="password"
                            name="ancien_mot_de_passe"
                            placeholder="Saisissez votre ancien mot de passe"
                            value={ancien_mot_de_passe}
                            onChange={(e) => setAncienMotDePasse(e.target.value)}
                        />
                        {erreurs.ancien_mot_de_passe && <span className="message-erreur">{erreurs.ancien_mot_de_passe}</span>}
                    </div>
                    <div className="groupe-formulaire">
                        <label>Nouveau mot de passe</label>
                        <input
                            type="password"
                            name="mot_de_passe"
                            placeholder="Saisissez votre nouveau mot de passe"
                            value={mot_de_passe}
                            onChange={(e) => setMotDePasse(e.target.value)}
                        />
                        {erreurs.mot_de_passe && <span className="message-erreur">{erreurs.mot_de_passe}</span>}
                    </div>

                    <div className="groupe-formulaire">
                        <label>Confirmer le mot de passe</label>
                        <input
                            type="password"
                            name="confirmer_mot_de_passe"
                            placeholder="Confirmez votre mot de passe"
                            value={confirmer_mot_de_passe}
                            onChange={(e) => setConfirmerMotDePasse(e.target.value)}
                        />
                        {erreurs.confirmer_mot_de_passe && <span className="message-erreur">{erreurs.confirmer_mot_de_passe}</span>}
                    </div>
                    <button type="submit" className="bouton-connexion">
                        Changer le mot de passe
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChangementMdp;
