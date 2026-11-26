import { simulerFetch } from "../outils/simulerFetch.js";

/* ---------- Configuration ---------- */

const MODE_HORS_LIGNE = true; // false : utiliser le vrai site dummyjson.com
const NOMBRE_ETUDIANTS_PAR_DEFAUT = 10;
const NOMBRE_UTILISATEURS_API = 6;

// Seuls les appels à l'API passent par simulerFetch (pas le fichier JSON local).
const appelerApi = (url) => (MODE_HORS_LIGNE ? simulerFetch(url) : fetch(url));

/* ---------- Partie E : fonctions d'API ---------- */

export async function chargerUtilisateurs(limite = 5, base = "https://dummyjson.com") {
  try {
    const response = await appelerApi(`${base}/users?limit=${limite}`);

    if (!response.ok) {
      console.error(`Erreur HTTP : ${response.status}`);
      return [];
    }

    const { users } = await response.json();
    return users.map(({ id, firstName, lastName, email }) => ({
      id,
      prenom: firstName,
      nom: lastName,
      email,
    }));
  } catch (erreur) {
    console.error(`Erreur réseau : ${erreur.message}`);
    return [];
  }
}

export async function chargerUtilisateur(id, base = "https://dummyjson.com") {
  try {
    const response = await appelerApi(`${base}/users/${id}`);

    if (response.status === 404) {
      console.error(`Utilisateur ${id} introuvable (404)`);
      return null;
    }

    if (!response.ok) {
      console.error(`Erreur HTTP : ${response.status}`);
      return null;
    }

    return await response.json();
  } catch (erreur) {
    console.error(`Erreur réseau : ${erreur.message}`);
    return null;
  }
}

/* ---------- Page web (ignorée par Node) ---------- */

// Minuscules et sans accents : "reseaux" trouve "Réseaux".
const normaliser = (texte) =>
  texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

function creerCarte(titreTexte, lignes) {
  const carte = document.createElement("article");

  const titre = document.createElement("h3");
  titre.textContent = titreTexte;

  const paragraphes = lignes.map((ligne) => {
    const paragraphe = document.createElement("p");
    paragraphe.textContent = ligne;
    return paragraphe;
  });

  carte.append(titre, ...paragraphes);
  return carte;
}

const carteEtudiant = ({ prenom, nom, filiere, note }) =>
  creerCarte(`${prenom} ${nom.toUpperCase()}`, [
    `Filière : ${filiere}`,
    `Note : ${note}`,
  ]);

const carteUtilisateur = ({ prenom, nom, email }) =>
  creerCarte(`${prenom} ${nom}`, [email]);

function demarrerPage() {
  const conteneur = document.getElementById("liste-etudiants");
  const conteneurApi = document.getElementById("liste-api");
  const message = document.getElementById("message");
  const formulaire = document.getElementById("formulaire-recherche");
  const champ = document.getElementById("champ-recherche");

  let etudiants = [];

  const ecrireMessage = (texte) => {
    if (message) message.textContent = texte;
  };

  function afficher(liste) {
    conteneur.replaceChildren(...liste.map(carteEtudiant));
    ecrireMessage(
      liste.length === 0
        ? "Aucun étudiant trouvé."
        : `${liste.length} étudiant(s) affiché(s).`
    );
  }

  // Recherche par nom, prénom ou filière.
  function rechercher() {
    const terme = normaliser(champ.value.trim());

    if (terme === "") {
      afficher(etudiants.slice(0, NOMBRE_ETUDIANTS_PAR_DEFAUT));
      return;
    }

    afficher(
      etudiants.filter(({ prenom, nom, filiere }) =>
        normaliser(`${prenom} ${nom} ${filiere}`).includes(terme)
      )
    );
  }

  async function chargerEtudiants() {
    try {
      const reponse = await fetch("./data/etudiants.json");

      if (!reponse.ok) {
        ecrireMessage(`Erreur de chargement (${reponse.status}).`);
        return;
      }

      etudiants = await reponse.json();
      afficher(etudiants.slice(0, NOMBRE_ETUDIANTS_PAR_DEFAUT));
    } catch (erreur) {
      console.error(erreur);
      ecrireMessage(
        "Impossible de charger les étudiants. Lancez le projet avec un serveur local."
      );
    }
  }

  async function afficherUtilisateursApi() {
    if (!conteneurApi) return;

    const utilisateurs = await chargerUtilisateurs(NOMBRE_UTILISATEURS_API);
    conteneurApi.replaceChildren(...utilisateurs.map(carteUtilisateur));
  }

  formulaire.addEventListener("submit", (event) => {
    event.preventDefault();
    rechercher();
  });
  champ.addEventListener("input", rechercher);

  chargerEtudiants();
  afficherUtilisateursApi();
}

if (typeof document !== "undefined") {
  demarrerPage();
}