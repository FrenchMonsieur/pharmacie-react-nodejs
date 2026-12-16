import { log } from '../logger.js';

// Middleware pour protéger les routes nécessitant une authentification ou un rôle spécifique

export async function guard_login(req, res, next) { 
    if (!req.session.utilisateur) {
        log.avert(`guard_login : ${req.method} ${req.originalUrl} refusé, aucun utilisateur en session (cookie absent ou session expirée)`); // req.originalUrl contient l'URL complète de la requête et req.method contient la méthode HTTP (GET, POST, etc.)
        return res.status(401).json({ erreur: 'Utilisateur non connecté.' });
    }
    else {
        next(); // next sert à passer a la suite si tout est ok
    }
}

export async function guard_admin(req, res, next) {
    if (req.session.utilisateur.role !== 'admin') {
        log.avert(`guard_admin : id_uti=${req.session.utilisateur.id_uti} (rôle ${req.session.utilisateur.role}) refusé sur ${req.method} ${req.originalUrl}`);
        return res.status(403).json({ erreur: 'Accès refusé. Rôle administrateur requis.' });
    }
    else {
        next();
    }
}

export async function guard_fournisseur(req, res, next) {
    if (req.session.utilisateur.role !== 'fournisseur') {
        log.avert(`guard_fournisseur : id_uti=${req.session.utilisateur.id_uti} (rôle ${req.session.utilisateur.role}) refusé sur ${req.method} ${req.originalUrl}`);
        return res.status(403).json({ erreur: 'Accès refusé. Rôle fournisseur requis.' });
    }
    else {
        next();
    }
}

export async function guard_professionnel(req, res, next) {
    if (req.session.utilisateur.role !== 'professionnel') {
        log.avert(`guard_professionnel : id_uti=${req.session.utilisateur.id_uti} (rôle ${req.session.utilisateur.role}) refusé sur ${req.method} ${req.originalUrl}`);
        return res.status(403).json({ erreur: 'Accès refusé. Rôle professionnel requis.' });
    }
    else {
        next();
    }
}

export async function guard_premiere_connexion(req, res, next) {
    if (req.session.utilisateur.premiere_connexion === 1) {
        log.avert(`guard_premiere_connexion : id_uti=${req.session.utilisateur.id_uti} doit d'abord changer son mot de passe, ${req.method} ${req.originalUrl} refusé`);
        return res.status(403).json({ erreur: 'Accès refusé. Changement de mot de passe requis.' });
    }
    else {
        next();
    }
}

export async function guard_changement_mpd_refuser(req, res, next) {
    if (req.session.utilisateur.premiere_connexion === 0) {
        log.avert(`guard_changement_mpd_refuser : id_uti=${req.session.utilisateur.id_uti} a déjà changé son mot de passe, ${req.method} ${req.originalUrl} refusé`);
        return res.status(403).json({ erreur: 'Accès refusé. Vous avez déjà changé votre mot de passe.' });
    }
    else {
        next();
    }
}
