
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'react-toastify';

import './Medicaments.css';

import MedicamentCard from '../components/MedicamentCard.jsx';
import ConseilPopup from '../components/ConseilPopup.jsx';

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
function Medicaments({ setUtilisateur }) {
    const [medicaments, setMedicaments] = useState([]);
    const [categories, setCategories] = useState([]);
    const [page_number, setPage_number] = useState(1);
    const [popupOuvert, setPopupOuvert] = useState(false);

    // les filtres sont lus dans l'adresse (ex : /medicaments?categorie=3&nom=doli)
    const [params, setParams] = useSearchParams();
    const categorie = params.get('categorie') ?? '';
    const prix = params.get('prix') ?? '';
    const nom = params.get('nom') ?? '';
    const tri = params.get('tri') ?? '';
    const page = Number(params.get('page') ?? 1);

    // change un filtre dans l'adresse et revient a la page 1
    function changerFiltre(cle, valeur) {
        const nouveaux = new URLSearchParams(params);
        if (valeur === '') {
            nouveaux.delete(cle);
        } else {
            nouveaux.set(cle, valeur);
        }
        nouveaux.delete('page');
        setParams(nouveaux, { replace: true });
    }

    // change seulement la page
    function changerPage(numero) {
        const nouveaux = new URLSearchParams(params);
        nouveaux.set('page', numero);
        setParams(nouveaux);
    }
    const [chargementMedicament, setChargementMedicament] = useState(true);
    const [chargementCategorie, setChargementCategorie] = useState(true);
    const [erreur, setErreur] = useState('');
    const [moyenne, setMoyenne] = useState(null);

    useEffect(() => {

        // controller est la pour annuler la requete si l'utilisateur change de filtre avant que la requete ne soit finie
        const controller = new AbortController();
        const timer = setTimeout(() => {
            async function chargerMedicaments() {
                try {
                    setChargementMedicament(true);
                    setErreur('');
                    const reponse = await fetch(`http://localhost:3000/api/medicament?categorie=${categorie}&prix=${prix}&nom=${encodeURIComponent(nom)}&tri=${tri}&page=${page}`, {
                        signal: controller.signal,
                        // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
                        // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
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

                    setMedicaments(donnees.medicamentspage);
                    setPage_number(donnees.page_number);
                    setMoyenne(donnees.moyenne);
                } catch (err) {
                    if (err.name !== 'AbortError') {
                        setMedicaments([]);

                        console.error(err);

                        if (err.message === 'Erreur HTTP 429') {
                            setErreur('Trop de requêtes. Réessayez plus tard.');
                        } else {
                            setErreur('Impossible de charger les médicaments.');
                        }
                    }
                } finally {
                    if (!controller.signal.aborted) {
                        setChargementMedicament(false);
                    }
                }
            }
            chargerMedicaments();
        }, 500);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [categorie, prix, nom, tri, page]);

    useEffect(() => {
        async function chargerCategorie() {
            try {
                const reponse = await fetch('http://localhost:3000/api/categories', {
                    credentials: 'include'
                });

                // 401 : la session a expiré, on renvoie vers la page de connexion
                if (reponse.status === 401) {
                    toast.info('Votre session a expiré, veuillez vous reconnecter.', { toastId: 'session-expiree' });
                    setUtilisateur(null);
                    return;
                }

                if (!reponse.ok) {
                    throw new Error(`Erreur HTTP ${reponse.status}`);
                }

                const donnees = await reponse.json();

                setCategories(donnees);
            } catch (err) {
                console.error(err);

                setErreur('Impossible de charger la categorie.');
            } finally {
                setChargementCategorie(false);
            }
        }
        chargerCategorie();
    }, []);

    // nom de la categorie choisie, pour le titre
    const categorieChoisie = categories.find((c) => String(c.id_cat) === categorie);

    if (chargementCategorie) {
        return (
            <section className="catalogue-page">
                <p>Chargement des médicaments...</p>
            </section>
        );
    }

    return (
        <section className="catalogue-page">
            {/* fil d'ariane */}
            <nav className="catalogue__ariane">
                <Link to="/">Accueil</Link>
                <span>›</span>
                <span className="catalogue__ariane-actif">{categorieChoisie ? categorieChoisie.nom : 'Tous les produits'}</span>
            </nav>

            {/* petit bandeau du haut (comme le figma) */}
            <div className="catalogue__hero">
                <div className="catalogue__hero-texte">
                    <p className="catalogue__surtitre">L'attention au quotidien</p>
                    <h1>Votre pharmacie,<br />simplement.</h1>
                    <p>Médicaments sans ordonnance, soins et essentiels du quotidien. Un choix clair, accompagné du conseil de votre pharmacien.</p>
                </div>
                <div className="catalogue__hero-photo">
                    <img src="/images/accueil-pharmacie.jpg" alt="" />
                    <p className="catalogue__hero-badge">Le conseil fait la différence.</p>
                </div>
            </div>

            <div className="catalogue">
                {/* colonne des filtres */}
                <aside className="filtres">
                    <div className="filtres__entete">
                        <h2>Filtres</h2>
                        <button className="filtres__reset" onClick={() => setParams({})}>
                            Réinitialiser
                        </button>
                    </div>

                    {/* recherche par nom */}
                    <div className="filtres__bloc">
                        <h3>Nom du médicament</h3>
                        <input
                            type="search"
                            className="filtres__champ"
                            onChange={(e) => changerFiltre('nom', e.target.value)}
                            value={nom}
                            maxLength={100}
                            placeholder="Ex. Doliprane…"
                        />
                    </div>

                    {/* une seule categorie a la fois */}
                    <div className="filtres__bloc">
                        <h3>Catégorie</h3>
                        <label className="filtres__choix">
                            <input
                                type="radio"
                                name="categorie"
                                checked={categorie === ''}
                                onChange={() => changerFiltre('categorie', '')}
                            />
                            Toutes
                        </label>
                        {categories.map((c) => (
                            <label key={c.id_cat} className="filtres__choix">
                                <input
                                    type="radio"
                                    name="categorie"
                                    checked={categorie === String(c.id_cat)}
                                    onChange={() => changerFiltre('categorie', String(c.id_cat))}
                                />
                                {c.nom}
                            </label>
                        ))}
                    </div>

                    {/* prix maximum */}
                    <div className="filtres__bloc">
                        <h3>Prix max (HT)</h3>
                        <input
                            type="number"
                            min="0"
                            className="filtres__champ"
                            onChange={(e) => changerFiltre('prix', e.target.value)}
                            value={prix}
                            placeholder="Ex. 10 €"
                        />
                    </div>
                </aside>

                {/* liste des produits */}
                <div className="catalogue__contenu">
                    <div className="catalogue__entete">
                        <div>
                            <h1>{categorieChoisie ? categorieChoisie.nom : 'Tous les produits'}</h1>
                            {/* statistiques de la categorie */}
                            {categorie !== '' && moyenne && (
                                <p className="catalogue__stat">
                                    {moyenne.nombre_medicaments} produits · prix moyen {Number(moyenne.prix_moyen).toLocaleString('fr-FR')} € HT
                                </p>
                            )}
                        </div>

                        <label className="catalogue__tri">
                            Trier par
                            <select onChange={(e) => changerFiltre('tri', e.target.value)} value={tri}>
                                <option value="">Pertinence</option>
                                <option value="nom">Nom</option>
                                <option value="prix">Prix</option>
                            </select>
                        </label>
                    </div>

                    {erreur && <p className="catalogue__message">{erreur}</p>}

                    {chargementMedicament ? (
                        <p className="catalogue__message">Chargement des médicaments...</p>
                    ) : medicaments.length === 0 && !erreur ? (
                        <p className="catalogue__message">Aucun médicament ne correspond.</p>
                    ) : (
                        <div className="catalogue__grille">
                            {medicaments.map((medicament) => (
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
                    )}

                    {/* pagination */}
                    {page_number > 1 && (
                        <div className="pagination">
                            <button disabled={page <= 1} onClick={() => changerPage(page - 1)}>
                                ‹
                            </button>
                            {Array.from({ length: page_number }, (_, i) => i + 1).map((numero) => (
                                <button
                                    key={numero}
                                    className={numero === page ? 'active' : ''}
                                    onClick={() => changerPage(numero)}
                                >
                                    {numero}
                                </button>
                            ))}
                            <button disabled={page >= page_number} onClick={() => changerPage(page + 1)}>
                                ›
                            </button>
                        </div>
                    )}

                    {/* encart conseil en bas de la liste */}
                    <div className="catalogue__reflexe">
                        <div>
                            <strong>Le bon réflexe : demander conseil.</strong>
                            <p>Avant tout achat de médicament, demandez conseil à votre pharmacien et lisez la notice.</p>
                        </div>
                        <button onClick={() => setPopupOuvert(true)}>Contacter un pharmacien ↗</button>
                    </div>
                </div>
            </div>

            <ConseilPopup ouvert={popupOuvert} fermer={() => setPopupOuvert(false)} />
        </section>
    );
}


export default Medicaments;
