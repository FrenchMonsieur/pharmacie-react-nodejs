import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";

import "./Connexion.css";
import PanneauConnexion from "../components/PanneauConnexion.jsx";

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
const Connexion = ({ setUtilisateur }) => {
    const [email, setEmail] = useState("");
    const [mot_de_passe, setMotDePasse] = useState("");
    const [erreurs, setErreurs] = useState({});
    const naviguer = useNavigate();

    // Vérifie l'email et le mot de passe avant l'envoi
    const validerFormulaire = () => {
        const erreurs = {};
        if (!email) {
            erreurs.email = "L'email est obligatoire";
        } else if (!/\S+@\S+\.\S+/.test(email)) {
            erreurs.email = "Veuillez saisir une adresse email valide";
        }
        if (!mot_de_passe) {
            erreurs.mot_de_passe = "Le mot de passe est obligatoire";
        }
        return erreurs;
    };

    // Gère l'envoi du formulaire
    const gererSoumission = async (e) => {
        e.preventDefault();

        // Vérifie les champs du formulaire
        const erreursValidation = validerFormulaire();
        if (Object.keys(erreursValidation).length > 0) {
            setErreurs(erreursValidation);
            return;
        }

        try {
            // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
            // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
            const reponse = await fetch("http://localhost:3000/api/connexion", {
                credentials: 'include',
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, mot_de_passe }),
            });
            const donnees = await reponse.json();

            if (reponse.ok) {
                // on prévient App.jsx qu'un utilisateur vient de se connecter : le Header se met à jour tout de suite
                setUtilisateur({
                    id_uti: donnees.id_uti,
                    role: donnees.role,
                    premiere_connexion: donnees.premiere_connexion
                });

                // première connexion : il doit d'abord changer son mot de passe
                if (donnees.premiere_connexion === 1) {
                    naviguer("/changementmdp");
                    toast.info("Veuillez changer votre mot de passe.");
                } else {
                    naviguer("/"); // après la connexion : page d'accueil
                    toast.success("Connexion réussie !");
                }
            } else {
                toast.error(donnees.erreur || "Échec de la connexion");
            }
        } catch (erreur) {
            console.error("Erreur pendant la connexion :", erreur);
            toast.error("Une erreur est survenue. Veuillez réessayer plus tard.");
        }
    };




    return (
        <div className="connexion">
            {/* panneau menthe a gauche */}
            <PanneauConnexion />

            {/* formulaire a droite */}
            <div className="conteneur-connexion">
                <p className="connexion__surtitre">Espace professionnel</p>
                <h2>Connexion</h2>
                <p className="connexion__intro">Connectez-vous avec l'adresse e-mail fournie par votre administrateur.</p>
                <form onSubmit={gererSoumission}>
                    <div className="groupe-formulaire">
                        <label>Email</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="Saisissez votre email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        {erreurs.email && <span className="message-erreur">{erreurs.email}</span>}
                    </div>
                    <div className="groupe-formulaire">
                        <label>Mot de passe</label>
                        <input
                            type="password"
                            name="mot_de_passe"
                            placeholder="Saisissez votre mot de passe"
                            value={mot_de_passe}
                            onChange={(e) => setMotDePasse(e.target.value)}
                        />
                        {erreurs.mot_de_passe && <span className="message-erreur">{erreurs.mot_de_passe}</span>}
                    </div>
                    <button type="submit" className="bouton-connexion">
                        Se connecter
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Connexion;
