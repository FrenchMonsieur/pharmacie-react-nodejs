
import { Link } from 'react-router';
import './MedicamentCard.css';

// prix en euros a la francaise (ex : 2,18 €)
function euro(montant) {
    return Number(montant).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
}

function MedicamentCard({ id_med, nom, image, dosage, forme, prix_ht, taux_tva, stock, categorie_nom }) {
    // le ttc est calcule, jamais stocke
    const prix_ttc = Number(prix_ht) * (1 + Number(taux_tva) / 100);

    return (
        <Link className="medicament-card" to={`/medicaments/${id_med}`}>
            {/* image avec la categorie par dessus */}
            <div className="medicament-card__image">
                <span className="medicament-card__badge">{categorie_nom}</span>
                <img
                    src={`/images/${image}`}
                    alt={nom}
                    // si l'image n'existe pas, on la cache
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
            </div>

            <div className="medicament-card__infos">
                <p className="medicament-card__forme">{forme}</p>
                <h2 className="medicament-card__title">{nom} {dosage}</h2>

                {/* stock */}
                {stock > 0
                    ? <p className="medicament-card__stock">En stock</p>
                    : <p className="medicament-card__stock medicament-card__stock--rupture">Rupture de stock</p>}

                {/* prix ttc en gros, ht en dessous */}
                <div className="medicament-card__bas">
                    <div>
                        <p className="medicament-card__price">{euro(prix_ttc)}</p>
                        <p className="medicament-card__ht">{euro(prix_ht)} HT · TVA {Number(taux_tva).toLocaleString('fr-FR')} %</p>
                    </div>
                    <span className="medicament-card__bouton">Voir</span>
                </div>
            </div>
        </Link>
    );
}
export default MedicamentCard;
