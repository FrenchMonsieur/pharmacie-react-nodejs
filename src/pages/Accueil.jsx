import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'react-toastify';

import './Accueil.css';

import MedicamentCard from '../components/MedicamentCard.jsx';

// couleurs pastel des 6 tuiles (comme le figma)
const COULEURS_TUILES = ['#E7F0FB', '#E3F2EC', '#FDF1DD', '#EEEAF8', '#FCE9EC', '#E8F4EA'];

// les 3 articles de conseil du figma
const CONSEILS = [
    { tag: 'Rhume', titre: 'Nez bouché : 5 gestes simples pour mieux respirer', lecture: '4 min de lecture', couleur: '#E7F0FB', image: 'conseil-rhume.jpg' },
    { tag: 'Douleur', titre: 'Paracétamol ou ibuprofène : lequel choisir ?', lecture: '6 min de lecture', couleur: '#E3F2EC', image: 'conseil-douleur.jpg' },
    { tag: 'Allergies', titre: 'Pollens : préparer le printemps sans éternuer', lecture: '5 min de lecture', couleur: '#EEEAF8', image: 'conseil-allergies.jpg' }
];

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
function Accueil({ setUtilisateur }) {
    const [categories, setCategories] = useState([]);
    const [nombres, setNombres] = useState({});
    const [essentiels, setEssentiels] = useState([]);
    const [erreur, setErreur] = useState('');

    // charge les categories et les premiers produits
    useEffect(() => {
        async function chargerAccueil() {
            try {
                // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
                // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
                const [reponseCategories, reponseMedicaments] = await Promise.all([
                    fetch('http://localhost:3000/api/categories', { credentials: 'include' }),
                    fetch('http://localhost:3000/api/medicament?page=1', { credentials: 'include' })
                ]);

                // 401 : la session a expiré (15 min sans activité)
                // on vide l'utilisateur, ce qui renvoie automatiquement vers la page de connexion
                if (reponseCategories.status === 401 || reponseMedicaments.status === 401) {
                    toast.info('Votre session a expiré, veuillez vous reconnecter.', { toastId: 'session-expiree' });
                    setUtilisateur(null);
                    return;
                }

                if (!reponseCategories.ok || !reponseMedicaments.ok) {
                    throw new Error('Erreur HTTP');
                }

                // 6 tuiles, comme le figma
                const toutes = await reponseCategories.json();
                const six = toutes.slice(0, 6);
                setCategories(six);

                // 4 produits pour la section "essentiels"
                const donnees = await reponseMedicaments.json();
                setEssentiels(donnees.medicamentspage.slice(0, 4));

                // nombre de produits de chaque tuile (renvoye par l'api dans "moyenne")
                const resultats = await Promise.all(six.map(async (categorie) => {
                    const reponse = await fetch(`http://localhost:3000/api/medicament?categorie=${categorie.id_cat}&page=1`, { credentials: 'include' });
                    const json = reponse.ok ? await reponse.json() : null;
                    return [categorie.id_cat, json?.moyenne?.nombre_medicaments ?? 0];
                }));
                setNombres(Object.fromEntries(resultats));
            } catch (err) {
                console.error(err);
                setErreur("Impossible de charger la page d'accueil.");
            }
        }
        chargerAccueil();
    }, []);

    return (
        <div className="accueil">
            {/* grand bandeau du haut */}
            <section className="hero">
                <div className="hero__texte">
                    <p className="hero__surtitre">Pharmacie en ligne agréée</p>
                    <h1>Votre pharmacie,<br />le conseil en plus.</h1>
                    <p className="hero__intro">
                        Médicaments sans ordonnance, soins et essentiels du quotidien,
                        préparés par des pharmaciens diplômés et livrés chez vous en 24 h.
                    </p>
                    <div className="hero__boutons">
                        <Link to="/medicaments" className="bouton bouton--principal">Découvrir le catalogue</Link>
                        <a href="#question" className="bouton bouton--secondaire">Parler à un pharmacien</a>
                    </div>
                    <ul className="hero__atouts">
                        <li>Pharmacie agréée ARS</li>
                        <li>Livraison 24 h</li>
                        <li>Paiement sécurisé</li>
                    </ul>
                </div>

                {/* photo du figma + 2 etiquettes posees dessus */}
                <div className="hero__photo">
                    <img src="/images/accueil-pharmacie.jpg" alt="Pharmacienne dans son officine" />
                    <p className="hero__note">★ <strong>4,8/5</strong> <span>· 12 400 avis</span></p>
                    <p className="hero__badge">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z" />
                        </svg>
                        Le conseil fait la différence.
                    </p>
                </div>
            </section>

            {erreur && <p className="accueil__erreur">{erreur}</p>}

            {/* 6 tuiles des categories */}
            <section>
                <div className="accueil__entete">
                    <h2>De quoi avez-vous besoin ?</h2>
                    <Link to="/medicaments">Toutes les catégories →</Link>
                </div>
                <div className="tuiles">
                    {categories.map((categorie, index) => (
                        <Link
                            key={categorie.id_cat}
                            to={`/medicaments?categorie=${categorie.id_cat}`}
                            className="tuile"
                            style={{ background: COULEURS_TUILES[index] }}
                        >
                            <span className="tuile__plus">+</span>
                            <span className="tuile__nom">{categorie.nom}</span>
                            <span className="tuile__nombre">{nombres[categorie.id_cat] ?? '…'} produits</span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* 4 produits */}
            <section>
                <div className="accueil__entete">
                    <h2>Les essentiels du moment</h2>
                    <Link to="/medicaments">Voir tout le catalogue →</Link>
                </div>
                <div className="essentiels">
                    {essentiels.map((medicament) => (
                        <MedicamentCard
                            key={medicament.id_med}
                            id_med={medicament.id_med}
                            nom={medicament.nom}
                            image={medicament.image}
                            dosage={medicament.dosage}
                            forme={medicament.forme}
                            prix_ht={medicament.prix_ht}
                            taux_tva={medicament.taux_tva}
                            stock={medicament.stock}
                            categorie_nom={medicament.categorie_nom}
                        />
                    ))}
                </div>
            </section>

            {/* bandeau bleu nuit */}
            <section className="bandeau">
                <div>
                    <h2>Livraison offerte dès 39 € d'achat</h2>
                    <p>Commandé avant 14 h, expédié le jour même. Retrait gratuit en pharmacie en 2 h.</p>
                </div>
                <Link to="/medicaments" className="bouton bouton--blanc">J'en profite</Link>
            </section>

            {/* 3 articles de conseil */}
            <section>
                <div className="accueil__entete">
                    <h2>Les conseils du pharmacien</h2>
                    <a href="#">Tous les conseils →</a>
                </div>
                <div className="conseils">
                    {CONSEILS.map((conseil) => (
                        <a key={conseil.tag} href="#" className="conseil">
                            <div className="conseil__visuel" style={{ background: conseil.couleur }}>
                                <img src={`/images/${conseil.image}`} alt="" />
                                <span className="conseil__tag">{conseil.tag}</span>
                            </div>
                            <h3>{conseil.titre}</h3>
                            <p>{conseil.lecture}</p>
                        </a>
                    ))}
                </div>
            </section>

            {/* encart question */}
            <section className="question" id="question">
                <div className="question__avatars">
                    {/* 3 pharmaciens dessinés */}
                    <img src="/images/pharmacien-1.jpg" alt="" />
                    <img src="/images/pharmacien-2.jpg" alt="" />
                    <img src="/images/pharmacien-3.jpg" alt="" />
                </div>
                <div className="question__texte">
                    <h3>Une question sur un traitement ?</h3>
                    <p>Nos pharmaciens diplômés vous répondent par chat ou téléphone, du lundi au samedi de 9 h à 19 h.</p>
                </div>
                <a href="#" className="bouton bouton--principal">Poser une question</a>
            </section>
        </div>
    );
}

export default Accueil;
