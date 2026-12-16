import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import MiniSearch from 'minisearch';
import pool from './db.js';
import session from 'express-session';
import bcrypt from "bcrypt";
import { guard_login, guard_premiere_connexion, guard_changement_mpd_refuser, guard_admin, guard_fournisseur, guard_professionnel } from './middleware/auth.js';
import { log } from './logger.js';
import zxcvbn from 'zxcvbn';

const app = express();
const port = Number(process.env.API_PORT) || 3000;

// niveau zxcvbn exigé pour un nouveau mot de passe (de 0 = très faible à 4 = très fort)
const SCORE_MDP_MINIMUM = 4;

// taille maximale d'un mot de passe en octets (UTF-8) : bcrypt ne supporte pas plus de 72 octets
const TAILLE_MDP_MAX_OCTETS = 72;

// met un texte en minuscules et sans accents : "Hélios" devient "helios"
function normaliser(texte) {
    return texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');        
}

// recupere les morceaux du nom et de l'email pour vérifier que le mot de passe ne les reprend pas
function morceauxPersonnels(nom, email) {
    const morceaux = [normaliser(email), ...normaliser(`${nom} ${email}`).split(/[^a-z0-9]+/)];
    return [...new Set(morceaux)].filter((morceau) => morceau.length >= 4);// on ignore les morceaux de moins de 4 lettres ("du", "lab", "fr") pour ne pas bloquer des mots de passe sans raison
}
const MEDICAMENTS_PAR_PAGE = 6;

// chaque limiteur a un "handler" : la fonction appelée quand la limite est atteinte.
// il écrit le blocage dans le log, puis renvoie au front le code (options.statusCode) et le message (options.message) du limiteur

// on limite les requêtes a 100 par minute pour éviter les abus et protéger le serveur
const limiteur = rateLimit({
    windowMs: 60_000,
    limit: 100,
    statusCode: 429,
    message: { erreur: 'Trop de requêtes. Réessayez plus tard.' },
    handler: (req, res, next, options) => {
        log.avert(`Limite "général" atteinte (IP ${req.ip}) sur ${req.method} ${req.originalUrl}`);
        res.status(options.statusCode).json(options.message);
    }
});

// limiteur réservé à la route de connexion
const limiteurConnexion = rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    statusCode: 429,
    skipSuccessfulRequests: true,
    message: { erreur: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
    handler: (req, res, next, options) => {
        log.avert(`Limite "connexion" atteinte (IP ${req.ip}) sur ${req.method} ${req.originalUrl}`);
        res.status(options.statusCode).json(options.message);
    }
});

// limiteur réservé au changement de mot de passe
const limiteurChangementMdp = rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    statusCode: 429,
    skipSuccessfulRequests: true,
    // seul un mauvais ancien mot de passe (401) compte comme un échec 
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
    keyGenerator: (req) => `uti-${req.session.utilisateur.id_uti}`,
    message: { erreur: 'Trop de tentatives de changement de mot de passe. Réessayez dans 15 minutes.' },
    handler: (req, res, next, options) => {
        log.avert(`Limite "changement de mot de passe" atteinte (IP ${req.ip}, id_uti=${req.session.utilisateur.id_uti}) sur ${req.method} ${req.originalUrl}`);
        res.status(options.statusCode).json(options.message);
    }
});

// tous les app.use() sont exécutés sur chaque requête avant les routes

//les logs sont affichés dans le terminal du serveur pour chaque requête, avec la méthode, l'URL, le code de réponse, le temps de traitement et l'utilisateur (ou "anonyme" si pas connecté)

app.use((req, res, next) => {
    const debut = Date.now();

    // on garde le champ "erreur" renvoyé au front pour l'afficher dans le log
    const jsonOriginal = res.json.bind(res);
    res.json = (corps) => {
        res.locals.erreur = corps?.erreur;
        return jsonOriginal(corps);
    };

    res.on('finish', () => {
        const utilisateur = req.session?.utilisateur ? `id_uti=${req.session.utilisateur.id_uti}` : 'anonyme';
        const ligne = `${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - debut} ms) [${utilisateur}]`;

        if (res.statusCode >= 500) {
            log.erreur(`${ligne} : ${res.locals.erreur ?? ''}`);
        } else if (res.statusCode >= 400) {
            log.avert(`${ligne} : ${res.locals.erreur ?? ''}`);
        } else {
            log.info(ligne);
        }
    });

    next();
});

// sert à ce que le serveur puisse les lire le JSON envoyer par react
app.use(express.json());

// le navigateur refuse les requêtes de plusieurs port donc on utilise cors pour autoriser les requêtes de notre front react et de notre site netlify 
app.use(cors({
    credentials: true, // pour que le navigateur envoie les cookies de session
    origin: [
        'http://localhost:5173',
        'https://monsite.netlify.app' // À remplacer par la vraie adresse du site.
    ]
}));

app.use(limiteur);

app.use(session({
    secret: process.env.SESSION_SECRET, // jamais écrit en clair dans le code
    resave: false,
    saveUninitialized: false,
    rolling: true,            // la durée de vie repart à zéro à chaque requête
    cookie: {
        httpOnly: true,       // le JavaScript de la page ne peut pas lire le cookie
        sameSite: 'lax',      // limite l'envoi du cookie depuis un autre site
        secure: false,        // false en local (HTTP) ; true en production (HTTPS)
        maxAge: 15 * 60 * 1000 // durée de vie : 15 minutes
    }
}));

// route pour se connecter
app.post('/api/connexion', limiteurConnexion, async (req, res) => {
    try {
        // req.body ?? {} pour évite de planter si la requête n'a pas de body JSON.
        const { email, mot_de_passe } = req.body ?? {};

        if (typeof email !== 'string' || email.trim() === '' || email.length > 100) {
            log.avert('Connexion refusée : email absent, vide ou trop long');
            return res.status(400).json({ erreur: 'Email invalide.' });
        }
        if (typeof mot_de_passe !== 'string' || mot_de_passe === '') {
            log.avert(`Connexion refusée pour ${email.trim()} : mot de passe absent ou vide`);
            return res.status(400).json({ erreur: 'Mot de passe invalide.' });
        }

        const sql = 'SELECT id_uti, mot_de_passe, role, premiere_connexion FROM utilisateur WHERE email = ? AND actif = 1';
        const [resultats] = await pool.execute(sql, [email.trim()]);

        // le front reçoit le même message dans les deux cas, mais le log donne la vraie raison
        if (resultats.length === 0) {
            log.avert(`Connexion refusée pour ${email.trim()} : email inconnu ou compte désactivé (actif = 0)`);
            return res.status(401).json({ erreur: 'Email ou mot de passe invalide.' });
        }

        const utilisateur = resultats[0];

        const motDePasseCorrect = await bcrypt.compare(mot_de_passe, utilisateur.mot_de_passe);

        if (!motDePasseCorrect) {
            log.avert(`Connexion refusée pour ${email.trim()} (id_uti=${utilisateur.id_uti}) : mauvais mot de passe`);
            return res.status(401).json({ erreur: 'Email ou mot de passe invalide.' });
        }

        // régénère l'ID de session pour éviter les attaques de fixation de session
        req.session.regenerate((err) => {
            if (err) {
                log.erreur(`Connexion de id_uti=${utilisateur.id_uti} : échec de la régénération de la session`, err);
                return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
            }

            log.info(`Connexion réussie : id_uti=${utilisateur.id_uti}, rôle=${utilisateur.role}, premiere_connexion=${utilisateur.premiere_connexion}`);

            // on ne stocke dans la session que le strict nécessaire (jamais le mot de passe)
            req.session.utilisateur = {
                id_uti: utilisateur.id_uti,
                role: utilisateur.role,
                premiere_connexion: utilisateur.premiere_connexion
            };

            return res.json({ message: 'Connexion réussie', id_uti: utilisateur.id_uti, role: utilisateur.role, premiere_connexion: utilisateur.premiere_connexion });
        });
    } catch (error) {
        log.erreur('Erreur lors de la connexion :', error);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// route pour changer le mot de passe
app.post('/api/ChangementMotDePasse', guard_login, limiteurChangementMdp, guard_changement_mpd_refuser, async (req, res) => {
    // on garde l'id dès le début : après req.session.destroy() la session n'existe plus
    const id_uti = req.session.utilisateur.id_uti;

    try {
        // req.body ?? {} pour évite de planter si la requête n'a pas de body JSON.
        const { ancien_mot_de_passe, mot_de_passe, confirmer_mot_de_passe } = req.body ?? {};

        // on commence par vérifier que les champs sont bien des chaînes de caractères et qu'ils ne sont pas vides
        //typeof renvoie le type de la variable
        if (typeof ancien_mot_de_passe !== 'string' || ancien_mot_de_passe === '') {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : ancien mot de passe absent ou vide`);
            return res.status(400).json({ erreur: 'Ancien mot de passe invalide.' });
        }

        if (typeof mot_de_passe !== 'string' || mot_de_passe === '') {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : nouveau mot de passe absent ou vide`);
            return res.status(400).json({ erreur: 'Nouveau mot de passe invalide.' });
        }

        // buffer.byteLength renvoie la taille en octets d'une chaîne de caractères en UTF-8 
        if (Buffer.byteLength(mot_de_passe, 'utf8') > TAILLE_MDP_MAX_OCTETS) {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : nouveau mot de passe trop long (plus de ${TAILLE_MDP_MAX_OCTETS} octets)`);
            return res.status(400).json({ erreur: `Le mot de passe est trop long (${TAILLE_MDP_MAX_OCTETS} caractères maximum).` });
        }

        if (mot_de_passe !== confirmer_mot_de_passe) {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : la confirmation ne correspond pas au nouveau mot de passe`);
            return res.status(400).json({ erreur: 'Les mots de passe ne correspondent pas.' });
        }

        // on fait un SELECT du hash actuel à partir de l’id rangé dans la session.
        // on récupère aussi le nom et l'email pour vérifier que le nouveau mot de passe ne les reprend pas
        const sql_1 = 'SELECT nom, email, mot_de_passe FROM utilisateur WHERE id_uti = ? AND actif = 1 AND premiere_connexion = 1';
        const [utilisateurs] = await pool.execute(sql_1, [id_uti]);

        if (utilisateurs.length !== 1) {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : compte introuvable, désactivé ou premiere_connexion déjà à 0 en base (${utilisateurs.length} ligne(s) trouvée(s))`);
            return res.status(401).json({ erreur: 'mot de passe incorrect.' });
        }

        const ancienMotDePasseCorrect = await bcrypt.compare(ancien_mot_de_passe, utilisateurs[0].mot_de_passe);

        if (!ancienMotDePasseCorrect) {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : ancien mot de passe incorrect`);
            return res.status(401).json({ erreur: 'Ancien mot de passe invalide.' });
        }

        // le nouveau mot de passe ne doit pas reprendre le nom ou l'email de l'utilisateur
        const { nom, email } = utilisateurs[0];
        const morceaux = morceauxPersonnels(nom, email);
        const morceauRepris = morceaux.find((morceau) => normaliser(mot_de_passe).includes(morceau));

        if (morceauRepris) {
            // on n'écrit pas le morceau trouvé dans le log : il ferait deviner une partie du mot de passe
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : le nouveau mot de passe reprend le nom ou l'email`);
            return res.status(400).json({ erreur: 'Le mot de passe ne doit pas contenir votre nom ou votre adresse email.' });
        }

        // zxcvbn note la solidité de 0 à 4 ; les morceaux du nom et de l'email lui sont donnés pour qu'il les pénalise aussi
        const analyse = zxcvbn(mot_de_passe, morceaux);

        if (analyse.score < SCORE_MDP_MINIMUM) {
            log.avert(`Changement de mot de passe refusé pour id_uti=${id_uti} : mot de passe trop faible (score zxcvbn ${analyse.score}/4, ${SCORE_MDP_MINIMUM} exigé)`);
            return res.status(400).json({
                erreur: `Mot de passe trop faible (niveau ${analyse.score}/4, niveau ${SCORE_MDP_MINIMUM} exigé). Utilisez une phrase de plusieurs mots ou un mélange plus long de lettres, chiffres et symboles.`
            });
        }

        const nouveauHash = await bcrypt.hash(mot_de_passe, 12);

        // on fait un UPDATE du mot de passe et on met premiere_connexion à 0 pour indiquer que l'utilisateur a changé son mot de passe
        const sql_2 = 'UPDATE utilisateur SET mot_de_passe = ?, premiere_connexion = 0 WHERE id_uti = ? AND actif = 1 AND premiere_connexion = 1';
        const [resultatUpdate] = await pool.execute(sql_2, [nouveauHash, id_uti]);

        // affectedRows = nombre de lignes réellement modifiées par l'UPDATE (normalement 1)
        if (resultatUpdate.affectedRows !== 1) {
            log.avert(`Changement de mot de passe pour id_uti=${id_uti} : l'UPDATE a modifié ${resultatUpdate.affectedRows} ligne(s) au lieu de 1`);
        } else {
            log.info(`Mot de passe changé en base pour id_uti=${id_uti} (premiere_connexion passe à 0)`);
        }

        // on détruit la session pour forcer l'utilisateur à se reconnecter avec son nouveau mot de passe
        req.session.destroy((err) => {
            if (err) {
                log.erreur(`Changement de mot de passe pour id_uti=${id_uti} : échec de la destruction de la session`, err);
                return res.status(500).json({ erreur: 'Déconnexion échouée' });
            }
            res.clearCookie('connect.sid', { path: '/' });
            log.info(`Session détruite après le changement de mot de passe de id_uti=${id_uti}`);
            res.json({ message: 'Mot de passe changé avec succès, reconnectez-vous' });
        });

    } catch (error) {
        log.erreur(`Erreur lors du changement de mot de passe de id_uti=${id_uti} :`, error);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// fonction pour retrouver un utilisateur par son id_uti, uniquement si actif
async function trouverUtilisateurParId(id_uti) {
    const [resultats] = await pool.execute('SELECT id_uti, nom, email, role, adresse, premiere_connexion FROM utilisateur WHERE id_uti = ? AND actif = 1', [id_uti]);
    return resultats.length > 0 ? resultats[0] : null;
}

// pour ce souvenir de l"utilisateur si il refresh ou autre
app.get('/api/remember-me', guard_login, async (req, res) => {
    try {
        const utilisateur = await trouverUtilisateurParId(req.session.utilisateur.id_uti);

        if (!utilisateur) {
            log.avert(`remember-me : id_uti=${req.session.utilisateur.id_uti} n'existe plus ou est désactivé, session détruite`);
            req.session.destroy();
            return res.status(401).json({ erreur: 'Utilisateur introuvable.' });
        }

        return res.json(utilisateur);
    } catch (err) {
        log.erreur('Erreur lors de la récupération de l\'utilisateur (remember-me) :', err);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// route pour récupérer les informations d'un utilisateur par son id_uti
app.get('/api/utilisateur/:id_uti', guard_login, guard_premiere_connexion, async (req, res) => {
    const id = req.params.id_uti;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({ erreur: 'Identifiant invalide.' });
    }

    if (req.session.utilisateur.id_uti !== Number(id)) {
        log.avert(`Accès refusé : id_uti=${req.session.utilisateur.id_uti} a demandé le profil de id_uti=${id}, session détruite`);
        req.session.destroy();
        return res.status(403).json({ erreur: 'Accès refusé.' });
    }


    try {
        const utilisateur = await trouverUtilisateurParId(id);

        if (!utilisateur) {
            return res.status(404).json({ erreur: 'Utilisateur introuvable.' });
        }

        return res.json(utilisateur);
    } catch (err) {
        log.erreur(`Erreur lors de la récupération de l'utilisateur id_uti=${id} :`, err);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// route pour se déconnecter
app.post('/api/deconnexion', async (req, res) => {
    // on garde l'id avant de détruire la session, pour le log
    const id_uti = req.session.utilisateur?.id_uti;

    req.session.destroy((err) => {
        if (err) {
            log.erreur(`Déconnexion de id_uti=${id_uti} : échec de la destruction de la session`, err);
            return res.status(500).json({ erreur: 'Déconnexion échouée' });
        }
        res.clearCookie('connect.sid', { path: '/' });
        log.info(id_uti ? `Déconnexion de id_uti=${id_uti}` : 'Déconnexion demandée sans être connecté');
        res.json({ message: 'Déconnexion réussie' });
    });
});

// route pour récupérer la liste des catégories
app.get('/api/categories', guard_login, guard_premiere_connexion, async (req, res) => {

    try {
        const [categories] = await pool.execute('SELECT id_cat, nom FROM categorie ORDER BY id_cat');
        return res.json(categories);
    } catch (err) {
        log.erreur('Erreur lors de la récupération des catégories :', err);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// route pour récupérer la liste des médicaments avec ou sans filtre
app.get('/api/medicament', guard_login, guard_premiere_connexion, async (req, res) => {

    if (req.query.categorie !== undefined && typeof req.query.categorie !== 'string') {
        return res.status(400).json({ erreur: 'Catégorie invalide.' });
    }

    if (req.query.prix !== undefined && typeof req.query.prix !== 'string') {
        return res.status(400).json({ erreur: 'Prix invalide.' });
    }

    if (req.query.nom !== undefined && typeof req.query.nom !== 'string') {
        return res.status(400).json({ erreur: 'Nom invalide.' });
    }

    if (req.query.tri !== undefined && typeof req.query.tri !== 'string') {
        return res.status(400).json({ erreur: 'Tri invalide.' });
    }

    if (req.query.page !== undefined && typeof req.query.page !== 'string') {
        return res.status(400).json({ erreur: 'Numéro de page invalide.' });
    }

    const categorie = req.query.categorie?.trim();
    const prix = req.query.prix?.trim();
    const nom = req.query.nom?.trim();
    const triDemande = req.query.tri?.trim() ?? '';

    // la whitelist limite le tri aux colonnes de la table medicament pour éviter les injections SQL
    const whitelist = { nom: 'medicament.nom', prix: 'medicament.prix_ht' };

    // si le tri demandé n'est pas dans la whitelist, on utilise le tri par défaut
    const trie_resultat = Object.hasOwn(whitelist, triDemande) ? whitelist[triDemande] : 'medicament.id_med';

    // on commencence la pagination à la page 1
    const page = Number(req.query.page ?? 1);

    if (!Number.isSafeInteger(page) || page <= 0) {
        return res.status(400).json({ erreur: 'Numéro de page invalide.' });
    }

    // calcul de l'offset pour la pagination
    const pagination = (page - 1) * MEDICAMENTS_PAR_PAGE;

    // vérifie que l'offset est un nombre entier sûr
    if (!Number.isSafeInteger(pagination)) {
        return res.status(400).json({ erreur: 'Numéro de page trop grand.' });
    }

    if (categorie !== undefined && categorie !== '' && (!Number.isInteger(Number(categorie)) || Number(categorie) <= 0)) {
        return res.status(400).json({ erreur: 'Catégorie invalide.' });
    }

    if (prix !== undefined && prix !== '' && (!Number.isFinite(Number(prix)) || Number(prix) < 0)) {
        return res.status(400).json({ erreur: 'Prix invalide.' });
    }

    if (nom?.length > 100) {
        return res.status(400).json({ erreur: 'Recherche trop longue.' });
    }

    const conditionCatalogue = "WHERE medicament.statut_validation = 'validé' AND medicament.actif = 1";

    // requête SQL pour récupérer les médicaments avec ou sans filtre
    let sql = `SELECT medicament.id_med, medicament.nom, medicament.image, medicament.dosage, medicament.forme, medicament.prix_ht, medicament.taux_tva, medicament.stock, categorie.nom AS categorie_nom FROM medicament INNER JOIN categorie ON medicament.id_cat = categorie.id_cat ${conditionCatalogue}`;

    let sql_2 = `SELECT COUNT(*) AS total FROM medicament INNER JOIN categorie ON medicament.id_cat = categorie.id_cat ${conditionCatalogue}`;

    let sql_3 = `SELECT COUNT(*) AS nombre_medicaments, COALESCE(ROUND(AVG(medicament.prix_ht), 2), 0) AS prix_moyen FROM medicament INNER JOIN categorie ON medicament.id_cat = categorie.id_cat ${conditionCatalogue}`;

    // les paramètres sont stockés dans un tableau vide qui sera rempli en fonction des filtres appliqués
    const parametres = [];

    if (categorie !== undefined && categorie !== '') {
        sql += ' AND medicament.id_cat = ?';
        sql_2 += ' AND medicament.id_cat = ?';
        sql_3 += ' AND medicament.id_cat = ?';
        parametres.push(categorie);
    }

    if (prix !== undefined && prix !== '') {
        sql += ' AND medicament.prix_ht <= ?';
        sql_2 += ' AND medicament.prix_ht <= ?';
        sql_3 += ' AND medicament.prix_ht <= ?';
        parametres.push(prix);
    }

    // on ajoute le tri demandé par l'utilisateur ou le tri par défaut a la requête SQL peut importe si il y a un filtre ou pas
    sql += ` ORDER BY ${trie_resultat}, medicament.nom`;

    if (!nom) {
        sql += ` LIMIT ${MEDICAMENTS_PAR_PAGE} OFFSET ${pagination}`;
    }

    try {
        const [resultat] = await pool.execute(sql, parametres);

        let medicamentspage;
        let page_number;
        let moyenne = null;

        if (nom) {
            const miniSearch = new MiniSearch({
                idField: 'id_med',
                fields: ['nom'], // fields to index for full-text search
                storeFields: ['id_med', 'nom', 'image', 'dosage', 'forme', 'prix_ht', 'taux_tva', 'stock', 'categorie_nom'] // fields to return with search results
            });

            miniSearch.addAll(resultat);

            const medicamentsTrouves = miniSearch.search(nom, { prefix: true, fuzzy: 0.2 });

            if (triDemande === 'prix') {
                medicamentsTrouves.sort((a, b) => {
                    if (a.prix_ht - b.prix_ht === 0) {
                        return a.nom.localeCompare(b.nom, 'fr');
                    }
                    return a.prix_ht - b.prix_ht;
                });
            } else if (triDemande === 'nom') {
                medicamentsTrouves.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
            }

            page_number = Math.ceil(medicamentsTrouves.length / MEDICAMENTS_PAR_PAGE);
            medicamentspage = medicamentsTrouves.slice(pagination, pagination + MEDICAMENTS_PAR_PAGE);

            if (categorie) {
                const nombre_medicaments = medicamentsTrouves.length;
                const totalPrix = medicamentsTrouves.reduce((somme, medicament) => somme + Number(medicament.prix_ht), 0);
                const prix_moyen = nombre_medicaments > 0 ? Number((totalPrix / nombre_medicaments).toFixed(2)) : 0;

                moyenne = { nombre_medicaments, prix_moyen };
            }
        } else {
            const [resultat_total] = await pool.execute(sql_2, parametres);

            page_number = Math.ceil(resultat_total[0].total / MEDICAMENTS_PAR_PAGE);
            medicamentspage = resultat;

            if (categorie) {
                const [statistiques] = await pool.execute(sql_3, parametres);
                moyenne = statistiques[0];
            }
        }

        return res.json({ medicamentspage, page_number, moyenne });
    } catch (err) {
        log.erreur(`Erreur lors de la récupération des médicaments (${req.originalUrl}) :`, err);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// route pour récupérer les informations d'un médicament par son id_med
app.get('/api/medicament/:id', guard_login, guard_premiere_connexion, async (req, res) => {

    const id = req.params.id;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({ erreur: 'Identifiant invalide.' });
    }

    try {
        const [resultat] = await pool.execute("SELECT medicament.id_med, medicament.reference, medicament.nom, medicament.description, medicament.image, medicament.principe_actif, medicament.dosage, medicament.forme, medicament.prix_ht, medicament.taux_tva, medicament.stock, categorie.nom AS categorie_nom FROM medicament INNER JOIN categorie ON medicament.id_cat = categorie.id_cat WHERE medicament.id_med = ? AND medicament.statut_validation = 'validé' AND medicament.actif = 1", [id]);

        if (resultat.length === 0) {
            return res.status(404).json({ erreur: 'Médicament introuvable.' });
        }

        return res.json(resultat[0]);
    } catch (err) {
        log.erreur(`Erreur lors de la récupération du médicament id_med=${id} :`, err);
        return res.status(500).json({ erreur: 'Une erreur interne est survenue.' });
    }
});

// gestion des routes non trouvées
app.use((req, res) => {
    res.status(404).json({ erreur: 'Route introuvable.' });
});

// gestion des erreurs non attrapées par les routes (ex : JSON mal formé envoyé par le front)
// Express reconnaît ce middleware grâce à ses 4 paramètres
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        log.avert(`JSON invalide reçu sur ${req.method} ${req.originalUrl} : ${err.message}`);
        return res.status(400).json({ erreur: 'Données JSON invalides.' });
    }

    log.erreur(`Erreur non gérée sur ${req.method} ${req.originalUrl} :`, err);
    return res.status(err.status ?? 500).json({ erreur: 'Une erreur interne est survenue.' });
});

// démarre le serveur ; en cas d'échec (ex : port déjà utilisé), Express donne l'erreur dans err
app.listen(port, (err) => {
    if (err) {
        log.erreur(`Impossible de démarrer l'API sur le port ${port} :`, err);
        return;
    }
    log.info(`API disponible sur http://localhost:${port}`);
});
