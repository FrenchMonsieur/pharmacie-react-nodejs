function DetailCard({ reference, nom, description, principe_actif, dosage, forme, prix_ht, taux_tva, stock, categorie_nom }) {
    return (
        <article className="detail-card">
            <h2 className="detail-card__title">{nom} {dosage}</h2>
            <p className="detail-card_reference">référence :{reference}</p>
            <p className="detail-card_description">{description}</p>
            <p className="detail-card_principe">principe actif :{principe_actif}</p>
            <p className="detail-card_forme">forme :{forme}</p>
            <p className="detail-card_price">{prix_ht} € HT (TVA {taux_tva} %)</p>
            <p className="detail-card_stock">{stock} en stock</p>
            <p className="detail-card_categorie">catégorie :{categorie_nom}</p>
        </article>
    );
}
export default DetailCard;
