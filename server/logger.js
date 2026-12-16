// petit outil de log : affiche la date, le niveau et le message dans le terminal du serveur
// règle : on n'écrit JAMAIS de mot de passe ni de hash dans les logs
function ecrire(niveau, message, details) { // niveau : INFO, AVERT, ERREUR
    const ligne = `[${new Date().toISOString()}] [${niveau}] ${message}`; // toISOString transforme la date en format lisible YYYY-MM-DDTHH:mm:ss.sssZ

    // on choisit la fonction d'affichage selon la gravité
    let sortie;
    if (niveau === 'ERREUR') {
        sortie = console.error;
    } else if (niveau === 'AVERT') {
        sortie = console.warn;
    } else {
        sortie = console.log;
    }

    // si on a les détails, on les affiche aussi
    if (details === undefined) {
        sortie(ligne);
    } else {
        sortie(ligne, details);
    }
}

function info(message, details) {
    ecrire('INFO', message, details);
}

function avert(message, details) {
    ecrire('AVERT', message, details);
}

function erreur(message, details) {
    ecrire('ERREUR', message, details);
}

// on range les 3 fonctions dans un objet appelé log
export const log = {
    info: info,
    //  ↑ nom de la propriété     ↑ la fonction déclarée
    avert: avert,
    erreur: erreur
};