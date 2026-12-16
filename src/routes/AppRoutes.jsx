import { Routes, Route, Navigate } from 'react-router';
import Accueil from '../pages/Accueil.jsx';
import Detail from '../pages/Detail.jsx';
import Medicaments from '../pages/Medicaments.jsx'
import Connexion from '../pages/Connexion.jsx';
import Profil from '../pages/Profil.jsx';
import ChangementMdp from '../pages/Changementmdp.jsx';

// utilisateur, setUtilisateur et chargement viennent de App.jsx (props)
function AppRoutes({ utilisateur, setUtilisateur, chargement }) {

    // Tant que le serveur n'a pas dit qui est connecté, on n'affiche aucune page :
    // sinon on redirigerait vers la connexion quelqu'un qui est bel et bien connecté
    if (chargement) {
        return <p>Chargement...</p>;
    }

    // Page réservée aux utilisateurs connectés qui ont déjà changé leur mot de passe.
    // Attention : c'est du confort d'affichage, la vraie sécurité reste dans Node (les gardiens)
    function pageProtegee(page) {
        // SI personne n'est connecté, ALORS on envoie vers la connexion
        if (!utilisateur) {
            return <Navigate to="/connexion" replace />;
        }
        // SI c'est sa première connexion, ALORS il doit d'abord changer son mot de passe
        if (utilisateur.premiere_connexion === 1) {
            return <Navigate to="/changementmdp" replace />;
        }
        // SINON on affiche la page demandée
        return page;
    }

    // Page de changement de mot de passe : seulement pour un utilisateur connecté
    // qui n'a pas encore changé son mot de passe (il n'a droit qu'à un seul changement)
    function pageChangementMdp() {
        if (!utilisateur) {
            return <Navigate to="/connexion" replace />;
        }
        if (utilisateur.premiere_connexion !== 1) {
            return <Navigate to="/" replace />;
        }
        return <ChangementMdp setUtilisateur={setUtilisateur} />;
    }

    return (
        <Routes>
            {/* setUtilisateur est donné aux pages pour qu'elles puissent vider l'utilisateur si la session a expiré (réponse 401) */}
            <Route path="/" element={pageProtegee(<Accueil setUtilisateur={setUtilisateur} />)} />
            <Route path="/medicaments" element={pageProtegee(<Medicaments setUtilisateur={setUtilisateur} />)} />
            <Route path="/medicaments/:id" element={pageProtegee(<Detail setUtilisateur={setUtilisateur} />)} />
            <Route path="/profil" element={pageProtegee(<Profil setUtilisateur={setUtilisateur} />)} />
            {/* la connexion reste accessible à tout le monde */}
            <Route path="/connexion" element={<Connexion setUtilisateur={setUtilisateur} />} />
            <Route path="/changementmdp" element={pageChangementMdp()} />
        </Routes>
    );
}

export default AppRoutes;
