import Logo from './Logo.jsx';
import './Footer.css';

// petites icones vertes des 3 atouts
function IconeColis() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3z" />
            <path d="M3 7.5 12 12l9-4.5M12 12v9" />
        </svg>
    );
}

function IconeCamion() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
            <circle cx="7" cy="17.5" r="1.8" />
            <circle cx="17" cy="17.5" r="1.8" />
        </svg>
    );
}

function IconeCadenas() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
    );
}

// pied de page commun a toutes les pages (comme le figma)
function Footer() {
    return (
        <footer className="footer">
            {/* bande des 3 atouts */}
            <div className="footer__atouts">
                <div className="footer__atout">
                    <IconeColis />
                    <div>
                        <strong>Préparation soignée</strong>
                        <span>Chaque commande compte.</span>
                    </div>
                </div>
                <div className="footer__atout">
                    <IconeCamion />
                    <div>
                        <strong>Livraison à domicile</strong>
                        <span>Offerte dès 39 € d'achat.</span>
                    </div>
                </div>
                <div className="footer__atout">
                    <IconeCadenas />
                    <div>
                        <strong>Paiement sécurisé</strong>
                        <span>Vos achats en toute sérénité.</span>
                    </div>
                </div>
            </div>

            {/* bloc vert */}
            <div className="footer__principal">
                <div className="footer__marque">
                    <Logo blanc />
                    <p>L'essentiel de la pharmacie,<br />avec l'attention en plus.</p>
                </div>

                <div className="footer__colonne">
                    <h4>La pharmacie</h4>
                    <a href="#">Notre approche</a>
                    <a href="#">Contacter un pharmacien</a>
                    <a href="#">Nos conseils</a>
                </div>

                <div className="footer__colonne">
                    <h4>Votre commande</h4>
                    <a href="#">Livraison & retours</a>
                    <a href="#">Paiement sécurisé</a>
                    <a href="#">Questions fréquentes</a>
                </div>

                <div className="footer__colonne">
                    <h4>En toute transparence</h4>
                    <a href="#">Mentions légales</a>
                    <a href="#">Conditions de vente</a>
                    <a href="#">Données personnelles</a>
                </div>
            </div>

            {/* derniere ligne */}
            <div className="footer__bas">
                <span>© 2026 Médiflore — Marque conceptuelle, sans vente réelle.</span>
                <span>Prix et disponibilités fictifs · Visuels illustratifs · Demandez conseil à votre pharmacien.</span>
            </div>
        </footer>
    );
}

export default Footer;
