/**
 * db.js — Couche de stockage local (IndexedDB)
 * -----------------------------------------------------------------------
 * Toutes les données de l'application vivent exclusivement sur l'appareil.
 * Aucun appel réseau n'est effectué par ce module.
 *
 * Stores créés :
 *  - profile    : un seul enregistrement (id="user") — prénom, unité, objectif actuel
 *  - exercises  : bibliothèque d'exercices (prédéfinis + personnalisés)
 *  - sessions   : séances effectuées (historique), chaque séance contient
 *                 directement ses exercices/séries (pas de store séparé pour
 *                 les séries : plus simple à lire/écrire pour ce volume de données)
 *  - templates  : modèles de séance / programmes générés
 *  - records    : records personnels, un enregistrement par exercice
 *
 * Ce module expose une API générique (get/getAll/put/remove/clear) utilisée
 * par toutes les pages, plus quelques raccourcis pratiques.
 */

const DB_NAME = "forge-db";
const DB_VERSION = 2;

const STORES = ["profile", "exercises", "sessions", "templates", "records", "suggestions"];

let dbPromise = null;

/** Ouvre (ou crée) la base IndexedDB. Retourne une promesse résolue avec l'objet IDBDatabase. */
function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      for (const storeName of STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: "id" });
        }
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });

  return dbPromise;
}

/** Génère un identifiant unique local (suffisant pour un usage mono-appareil). */
export function generateId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Lit un enregistrement par sa clé. Retourne `undefined` si absent. */
export async function dbGet(storeName, key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Lit tous les enregistrements d'un store. */
export async function dbGetAll(storeName) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

/** Crée ou remplace un enregistrement (l'objet doit avoir un champ `id`). */
export async function dbPut(storeName, value) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
  });
}

/** Supprime un enregistrement par sa clé. */
export async function dbDelete(storeName, key) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Vide entièrement un store. */
export async function dbClear(storeName) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Réinitialise complètement les données locales (tous les stores). */
export async function dbResetAll() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, "readwrite");
    for (const name of STORES) tx.objectStore(name).clear();
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Réinitialisation annulée"));
  });
}

/** Exporte toutes les données de l'application sous forme d'un objet JSON sérialisable. */
export async function exportAllData() {
  const data = { exportedAt: new Date().toISOString(), version: DB_VERSION };
  for (const storeName of STORES) {
    data[storeName] = await dbGetAll(storeName);
  }
  return data;
}

/** Vérifie une sauvegarde AVANT toute écriture. Lève une erreur si elle est inutilisable. */
export function validateImport(data) {
  const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isObject(data) || (!Array.isArray(data.sessions) && !Array.isArray(data.profile))) {
    throw new Error("Ce fichier n'est pas une sauvegarde Forge.");
  }
  for (const storeName of STORES) {
    if (data[storeName] === undefined) continue; // ancienne sauvegarde : store pas encore créé
    if (!Array.isArray(data[storeName])) throw new Error("Sauvegarde abîmée.");
    for (const record of data[storeName]) {
      if (!isObject(record) || typeof record.id !== "string" || !record.id) throw new Error("Sauvegarde abîmée.");
    }
  }
  for (const s of data.sessions || []) {
    const exercisesOk =
      Array.isArray(s.exercises) &&
      s.exercises.every((ex) => isObject(ex) && typeof ex.name === "string" && (ex.sets == null || (Array.isArray(ex.sets) && ex.sets.every(isObject))));
    if (Number.isNaN(Date.parse(s.startedAt)) || !exercisesOk) throw new Error("Une séance du fichier est abîmée.");
  }
  if ((data.exercises || []).some((ex) => typeof ex.name !== "string" || typeof ex.muscleGroup !== "string")) {
    throw new Error("Un exercice du fichier est abîmé.");
  }
  if ((data.templates || []).some((t) => !Array.isArray(t.days) || !t.days.every((d) => isObject(d) && Array.isArray(d.exercises)))) {
    throw new Error("Un programme du fichier est abîmé.");
  }
}

/** Décide quoi écrire pour un enregistrement importé en mode fusion (null = garder l'existant). */
function mergeRecord(storeName, current, incoming) {
  if (!current) return incoming;
  if (storeName === "profile") {
    // Les réglages présents gagnent ; le fichier complète seulement ce qui est vide.
    const isEmpty = (v) => v === null || v === undefined || v === "";
    const merged = { ...incoming };
    for (const [key, value] of Object.entries(current)) if (!isEmpty(value)) merged[key] = value;
    return merged;
  }
  if (storeName === "suggestions" && incoming.computedAt > current.computedAt) return incoming;
  return null;
}

/**
 * Importe une sauvegarde. mode "merge" : ajoute ce qui manque ; "replace" :
 * efface puis restaure. Une seule transaction : tout est écrit, ou rien.
 */
export async function importAllData(data, mode = "merge") {
  validateImport(data);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error("Import annulé"));

    for (const storeName of STORES) {
      const store = tx.objectStore(storeName);
      const incoming = data[storeName] || [];
      if (mode === "replace") {
        store.clear();
        incoming.forEach((record) => store.put(record));
        continue;
      }
      const request = store.getAll();
      request.onsuccess = () => {
        const byId = new Map(request.result.map((r) => [r.id, r]));
        const nameKey = (r) => r.name.trim().toLowerCase();
        const names = new Set(storeName === "exercises" ? request.result.map(nameKey) : []);
        for (const record of incoming) {
          if (storeName === "exercises") {
            if (names.has(nameKey(record))) continue;
            names.add(nameKey(record));
          }
          const next = mergeRecord(storeName, byId.get(record.id), record);
          if (next) store.put(next);
        }
      };
    }
  });
}

export { STORES };
