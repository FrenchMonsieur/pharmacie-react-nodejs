import { useEffect, useState } from 'react';

import './App.css';

import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';

import AppRoutes from './routes/AppRoutes.jsx';

function App() {
    // l'utilisateur connecté (ou null si personne) est gardé ici, tout en haut de l'application,
    // puis transmis en props aux composants qui en ont besoin
    const [utilisateur, setUtilisateur] = useState(null);

    // true tant que le serveur n'a pas répondu : sans ça, au rechargement de la page,
    // React croirait que personne n'est connecté et renverrait vers la connexion trop tôt
    const [chargement, setChargement] = useState(true);

    // au chargement du site, on demande au serveur si quelqu'un est déjà connecté
    // (la session existe toujours côté serveur même si on recharge la page)
    useEffect(() => {
        async function chargerUtilisateur() {
            try {
                const reponse = await fetch('http://localhost:3000/api/remember-me', {
                    credentials: 'include'
                });

                if (reponse.ok) {
                    setUtilisateur(await reponse.json());
                } else {
                    // 401 : personne n'est connecté
                    setUtilisateur(null);
                }
            } catch (err) {
                console.error(err);
            } finally {
                // réponse reçue (ou serveur injoignable) : on sait maintenant qui est connecté
                setChargement(false);
            }
        }
        chargerUtilisateur();
    }, []);

    return (
        <>
            <Header utilisateur={utilisateur} setUtilisateur={setUtilisateur} />

            <main>
                <AppRoutes
                    utilisateur={utilisateur}
                    setUtilisateur={setUtilisateur}
                    chargement={chargement}
                />
            </main>

            {/* pied de page commun a toutes les pages */}
            <Footer />

        </>
    );
}

export default App;
