import { useEffect } from 'react';
import { useState } from 'react';
import { ContextUtilisateur } from '../context/ContextUtilisateur.jsx';

function FournisseurUtilisateur({ children }) {
    const [utilisateur, setUtilisateur] = useState(null);
    const [chargement, setChargement] = useState(true);

    useEffect(() => {
        async function rememberContext() {
            try {
                const reponse = await fetch('http://localhost:3000/api/remember-me', {
                    credentials: 'include'
                });

                if (reponse.status === 401) {
                    setUtilisateur(null);
                    return;
                } else if (reponse.ok) {
                    const donnees = await reponse.json();
                    setUtilisateur(donnees);
                    return;
                }
                else if (!reponse.ok) {
                    throw new Error(`Erreur HTTP ${reponse.status}`);
                }
            } catch (err) {
                console.error(err);
            }
            finally {
                setChargement(false);
            }
        }
        rememberContext();
    }, []);
    return (
        <ContextUtilisateur.Provider value={{ utilisateur, setUtilisateur, chargement }}>
            {children}
        </ContextUtilisateur.Provider>
    );
}

export default FournisseurUtilisateur;