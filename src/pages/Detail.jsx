import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'react-toastify';

import './Detail.css';

import MedicamentCard from '../components/MedicamentCard.jsx';

// prix en euros a la francaise (ex : 2,18 €)
function euro(montant) {
    return Number(montant).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
}

// setUtilisateur est reçu en props depuis App.jsx (en passant par AppRoutes)
function Detail({ setUtilisateur }) {
    const [medicament, setMedicament] = useState(null);
    const [similaires, setSimilaires] = useState([]);
    const [quantite, setQuantite] = useState(1);
    const [onglet, setOnglet] = useState('description');
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const { id } = useParams();

    // charge le medicament, puis 3 produits de la meme categorie
    useEffect(() => {
        async function chargerMedicament() {
            setChargement(true);
            setErreur('');
            setQuantite(1);
            setOnglet('description');
            try {
                // credentials: 'include' autorise le navigateur à recevoir (et plus tard envoyer) le cookie de l'API
                // Sans cette ligne, le navigateur ignore le cookie envoyé par l'API : on ne serait jamais connecté
                const reponse = await fetch(`http://localhost:3000/api/medicament/${id}`, {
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
                setMedicament(donnees);

                // retrouve le numero de la categorie a partir de son nom
                const reponseCategories = await fetch('http://localhost:3000/api/categories', { credentials: 'include' });
                const categories = reponseCategories.ok ? await reponseCategories.json() : [];
                const categorie = categories.find((c) => c.nom === donnees.categorie_nom);

                if (categorie) {
                    const reponseListe = await fetch(`http://localhost:3000/api/medicament?categorie=${categorie.id_cat}&page=1`, { credentials: 'include' });
                    const liste = reponseListe.ok ? await reponseListe.json() : null;
                    // on enleve le produit affiche et on garde 3 produits
                    setSimilaires((liste?.medicamentspage ?? []).filter((m) => m.id_med !== donnees.id_med).slice(0, 3));
                }
            } catch (err) {
                console.error(err);
                setErreur('Impossible de charger le médicament.');
            } finally {
                setChargement(false);
            }
        }

        chargerMedicament();
    }, [id]);

    if (chargement) {
        return <p className="fiche__message">Chargement du médicament...</p>;
    }

    if (erreur) {
        return <p className="fiche__message">{erreur}</p>;
    }

    // le ttc est calcule, jamais stocke
    const prixTTC = Number(medicament.prix_ht) * (1 + Number(medicament.taux_tva) / 100);
    const enStock = medicament.stock > 0;

    // le panier n'existe pas encore
    function ajouterAuPanier() {
        toast.info('Le panier arrive bientôt.');
    }

    return (
        <div className="fiche">
            {/* fil d'ariane */}
            <nav className="fiche__ariane">
                <Link to="/">Accueil</Link>
                <span>›</span>
                <Link to="/medicaments">Tous les produits</Link>
                <span>›</span>
                <span>{medicament.categorie_nom}</span>
                <span>›</span>
                <span className="fiche__ariane-actif">{medicament.nom} {medicament.dosage}</span>
            </nav>

            {/* image a gauche, infos a droite */}
            <section className="fiche__haut">
                <div className="fiche__image">
                    <span className="fiche__etiquette">Médicament</span>
                    <img
                        src={`/images/${medicament.image}`}
                        alt={medicament.nom}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                </div>

                <div className="fiche__infos">
                    <p className="fiche__marque">{medicament.reference}</p>

                    <div className="fiche__tags">
                        <span className="fiche__tag fiche__tag--bleu">Médicament</span>
                        <span className="fiche__tag fiche__tag--menthe">{medicament.categorie_nom}</span>
                        <span className="fiche__tag">{medicament.forme}</span>
                    </div>

                    <h1>{medicament.nom} {medicament.dosage}</h1>
                    <p className="fiche__sous-titre">{medicament.principe_actif} · {medicament.forme}</p>

                    <hr />

                    {/* prix ttc en gros, ht a cote */}
                    <p className="fiche__prix">
                        {euro(prixTTC)}
                        <span>soit {euro(medicament.prix_ht)} HT · TVA {Number(medicament.taux_tva).toLocaleString('fr-FR')} %</span>
                    </p>

                    {enStock
                        ? <p className="fiche__stock">En stock <span>· expédié sous 24 h</span></p>
                        : <p className="fiche__stock fiche__stock--rupture">Rupture de stock</p>}

                    {/* quantite + bouton */}
                    <div className="fiche__achat">
                        <div className="quantite">
                            <button onClick={() => setQuantite(quantite - 1)} disabled={quantite <= 1}>−</button>
                            <span>{quantite}</span>
                            <button onClick={() => setQuantite(quantite + 1)} disabled={quantite >= medicament.stock}>+</button>
                        </div>
                        <button className="bouton bouton--principal fiche__ajouter" onClick={ajouterAuPanier} disabled={!enStock}>
                            Ajouter au panier · {euro(prixTTC * quantite)}
                        </button>
                    </div>

                    {/* livraison, retrait, paiement */}
                    <ul className="fiche__services">
                        <li><strong>Livraison à domicile</strong> — Offerte dès 39 € · 3,90 € en dessous</li>
                        <li><strong>Retrait en pharmacie</strong> — Gratuit, prêt en 2 h</li>
                        <li><strong>Paiement sécurisé</strong> — Carte bancaire, PayPal, Apple Pay</li>
                    </ul>

                    {/* encart question */}
                    <div className="fiche__doute">
                        <div>
                            <strong>Un doute avant d'acheter ?</strong>
                            <p>Nos pharmaciens vous répondent du lundi au samedi, 9 h – 19 h.</p>
                        </div>
                        <a href="#" className="bouton bouton--blanc">Poser une question</a>
                    </div>
                </div>
            </section>

            {/* onglets */}
            <div className="fiche__onglets">
                <button className={onglet === 'description' ? 'active' : ''} onClick={() => setOnglet('description')}>Description</button>
                <button className={onglet === 'composition' ? 'active' : ''} onClick={() => setOnglet('composition')}>Composition</button>
            </div>

            <section className="fiche__contenu">
                <div className="fiche__texte">
                    {onglet === 'description' ? (
                        <>
                            <h3>Indications</h3>
                            <p>{medicament.description}</p>
                        </>
                    ) : (
                        <>
                            <h3>Principe actif</h3>
                            <p>{medicament.principe_actif}</p>
                            <h3>Dosage et forme</h3>
                            <p>{medicament.dosage} · {medicament.forme}</p>
                            <h3>Référence</h3>
                            <p>{medicament.reference}</p>
                        </>
                    )}
                </div>

                {/* encart menthe */}
                <aside className="fiche__savoir">
                    <p className="fiche__savoir-titre">Bon à savoir</p>
                    <ul>
                        <li>Lisez attentivement la notice avant utilisation.</li>
                        <li>Ne dépassez pas la dose indiquée.</li>
                        <li>En cas de doute, demandez conseil à votre pharmacien.</li>
                        <li>Tenir hors de la vue et de la portée des enfants.</li>
                    </ul>
                </aside>
            </section>

            <p className="fiche__avertissement">
                Ceci est un médicament. Lisez attentivement la notice avant utilisation. Si les symptômes persistent, consultez votre médecin ou demandez conseil à votre pharmacien.
            </p>

            {/* produits de la meme categorie */}
            <section>
                <div className="fiche__entete">
                    <h2>Vous pourriez aussi avoir besoin de</h2>
                    <Link to="/medicaments">Voir tout le catalogue →</Link>
                </div>
                <div className="fiche__similaires">
                    {similaires.map((m) => (
                        <MedicamentCard
                            key={m.id_med}
                            id_med={m.id_med}
                            nom={m.nom}
                            image={m.image}
                            dosage={m.dosage}
                            forme={m.forme}
                            prix_ht={m.prix_ht}
                            taux_tva={m.taux_tva}
                            stock={m.stock}
                            categorie_nom={m.categorie_nom}
                        />
                    ))}

                    {/* carte bleu nuit du figma */}
                    <div className="fiche__conseil">
                        <p className="fiche__conseil-tag">Conseil</p>
                        <h3>Bien utiliser vos médicaments</h3>
                        <p>Posologie, précautions, et quand consulter : le guide de nos pharmaciens.</p>
                        <a href="#" className="bouton bouton--blanc">Lire le conseil</a>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default Detail;
