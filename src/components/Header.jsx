import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'react-toastify';
import Logo from './Logo.jsx';
import ConseilPopup from './ConseilPopup.jsx';
import './Header.css';

// utilisateur et setUtilisateur sont reçus en props depuis App.jsx
function Header({ utilisateur, setUtilisateur }) {
    const [categories, setCategories] = useState([]);
    const [popupOuvert, setPopupOuvert] = useState(false);
    const champRecherche = useRef(null);
    const naviguer = useNavigate();

    // page et categorie actuelles, pour souligner le bon lien
    const location = useLocation();
    const [params] = useSearchParams();
    const surCatalogue = location.pathname === '/medicaments';
    const categorieActive = params.get('categorie') ?? '';

    // charge les categories pour le menu
    // relancé à chaque connexion / déconnexion, car la route demande d'être connecté
    useEffect(() => {
        if (!utilisateur) {
            setCategories([]);
            return;
        }

        async function chargerCategories() {
            try {
                const reponse = await fetch('http://localhost:3000/api/categories', {
                    credentials: 'include'
                });

                // 401 : la session a expiré, on vide l'utilisateur (retour à la page de connexion)
                if (reponse.status === 401) {
                    toast.info('Votre session a expiré, veuillez vous reconnecter.', { toastId: 'session-expiree' });
                    setUtilisateur(null);
                    return;
                }

                if (reponse.ok) {
                    setCategories(await reponse.json());
                }
            } catch (err) {
                console.error(err);
            }
        }
        chargerCategories();
    }, [utilisateur]);

    // ctrl + k (ou cmd + k) place le curseur dans la recherche, comme indique dans le champ
    useEffect(() => {
        function raccourci(e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                champRecherche.current?.focus();
            }
        }
        window.addEventListener('keydown', raccourci);
        return () => window.removeEventListener('keydown', raccourci);
    }, []);

    // envoie la recherche au catalogue
    function rechercher(e) {
        e.preventDefault();
        const texte = e.target.elements.recherche.value;
        naviguer(`/medicaments?nom=${encodeURIComponent(texte)}`);
    }

    // deconnecte l'utilisateur
    async function deconnecter() {
        try {
            const reponse = await fetch('http://localhost:3000/api/deconnexion', {
                method: 'POST',
                credentials: 'include'
            });
            if (reponse.ok) {
                // plus personne n'est connecté
                setUtilisateur(null);
                naviguer('/connexion');
            }
        } catch (err) {
            console.error(err);
        }
    }

    return (
        <header className="header">
            {/* bandeau du haut */}
            <div className="header__bandeau">
                <span>Une pharmacie à votre écoute, même en ligne.</span>
                <span className="header__maquette">Maquette conceptuelle · Prix et disponibilités fictifs</span>
                {/* ouvre la pop-up appeler / envoyer un mail */}
                <button className="header__aide" onClick={() => setPopupOuvert(true)}>Besoin d'un conseil ? ↗</button>
            </div>

            <ConseilPopup ouvert={popupOuvert} fermer={() => setPopupOuvert(false)} />

            {/* logo, recherche, compte, panier */}
            <div className="header__principal">
                <Logo />

                <form className="header__recherche" onSubmit={rechercher}>
                    {/* icone loupe */}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="7" />
                        <line x1="16.5" y1="16.5" x2="21" y2="21" />
                    </svg>
                    <input
                        type="search"
                        name="recherche"
                        placeholder="Rechercher un médicament, un produit, une marque…"
                        ref={champRecherche}
                    />
                    {/* rappel du raccourci clavier */}
                    <kbd className="header__raccourci">Ctrl K</kbd>
                </form>

                {/* liens du compte : seulement si quelqu'un est connecté */}
                {utilisateur ? (
                    <>
                        <Link to="/profil" className="header__lien">
                            {/* icone compte */}
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="8" r="4" />
                                <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
                            </svg>
                            Mon compte
                        </Link>

                        <Link to="/panier" className="header__lien header__lien--panier">
                            {/* icone sac */}
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 8h14l-1 13H6L5 8z" />
                                <path d="M9 8a3 3 0 0 1 6 0" />
                            </svg>
                            Panier
                            {/* compteur, relie au panier plus tard */}
                            <span className="pastille">0</span>
                        </Link>

                        <button className="header__deconnexion" onClick={deconnecter}>
                            Déconnexion
                        </button>
                    </>
                ) : (
                    <Link to="/connexion" className="header__lien">
                        Se connecter
                    </Link>
                )}
            </div>

            {/* menu des categories */}
            <nav className="header__nav">
                <Link
                    to="/medicaments"
                    className={surCatalogue && categorieActive === '' ? 'active' : ''}
                >
                    Tous les produits
                </Link>
                {categories.map((categorie) => (
                    <Link
                        key={categorie.id_cat}
                        to={`/medicaments?categorie=${categorie.id_cat}`}
                        className={surCatalogue && categorieActive === String(categorie.id_cat) ? 'active' : ''}
                    >
                        {categorie.nom}
                    </Link>
                ))}
                <a href="#" className="header__conseils">
                    {/* icone bulle */}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
                    </svg>
                    Les conseils du pharmacien
                </a>
            </nav>
        </header>
    );
}

export default Header;
