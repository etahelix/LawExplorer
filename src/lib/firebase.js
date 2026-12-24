import { initializeApp, getApps, getApp } from "firebase/app";
import {
    getAuth,
    getRedirectResult,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    signOut,
} from "firebase/auth";
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    getDocFromServer,
    getDocs,
    deleteDoc,
    collection,
    query,
    where,
    orderBy,
    limit,
    increment,
    serverTimestamp,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const VALID_LANGS = new Set(["en", "hi", "ta", "te", "kn", "ml", "bn"]);

export const OperationType = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    LIST: "list",
    GET: "get",
    WRITE: "write",
};

export function handleFirestoreError(error, operationType, path) {
    const errInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
            userId: auth.currentUser?.uid || null,
            email: auth.currentUser?.email || null,
            emailVerified: auth.currentUser?.emailVerified ?? null,
            isAnonymous: auth.currentUser?.isAnonymous ?? null,
            tenantId: auth.currentUser?.tenantId || null,
            providerInfo:
                auth.currentUser?.providerData?.map((provider) => ({
                    providerId: provider.providerId,
                    email: provider.email,
                })) || [],
        },
        operationType,
        path,
    };
    console.error("Firestore Error: ", JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection() {
    if (typeof window === "undefined" || connectionTested) return;
    connectionTested = true;
    try {
        await getDocFromServer(doc(db, "test", "connection"));
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("the client is offline")
        ) {
            console.error("Please check your Firebase configuration.");
        }
    }
}

export function buildFirestoreTableName(displayName, email, uid) {
    const safeName = String(displayName || email || "citizen")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 22);
    const shortUid = String(uid || "user")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 8);
    return `user_${safeName || "citizen"}_${shortUid || "acct"}`;
}

function sanitizeDocId(raw) {
    const cleaned = String(raw || `${Date.now()}`)
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 120);
    return cleaned || `entry_${Date.now()}`;
}

export async function ensureUserProfileInFirestore(overrides = {}) {
    const user = auth.currentUser;
    if (!user?.uid) return null;

    const profilePath = `users/${user.uid}`;
    const userRef = doc(db, "users", user.uid);
    const privateTableName = buildFirestoreTableName(
        overrides.displayName || user.displayName,
        overrides.email || user.email,
        user.uid,
    );

    try {
        const snap = await getDoc(userRef);
        const safeLang =
            overrides.preferredLang && VALID_LANGS.has(overrides.preferredLang)
                ? overrides.preferredLang
                : undefined;

        if (!snap.exists()) {
            const payload = {
                uid: user.uid,
                displayName: String(
                    overrides.displayName || user.displayName || "",
                ).slice(0, 120),
                email: String(overrides.email || user.email || "").slice(0, 180),
                photoURL: String(
                    overrides.photoURL || user.photoURL || "",
                ).slice(0, 500),
                privateTableName,
                provider: "google",
                totalSearches: 0,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                ...(safeLang ? { preferredLang: safeLang } : {}),
            };
            await setDoc(userRef, payload);
            return payload;
        }

        const updatePayload = {
            displayName: String(
                overrides.displayName ?? user.displayName ?? snap.data()?.displayName ?? "",
            ).slice(0, 120),
            email: String(
                overrides.email ?? user.email ?? snap.data()?.email ?? "",
            ).slice(0, 180),
            photoURL: String(
                overrides.photoURL ?? user.photoURL ?? snap.data()?.photoURL ?? "",
            ).slice(0, 500),
            privateTableName: snap.data()?.privateTableName || privateTableName,
            provider: "google",
            updatedAt: serverTimestamp(),
            ...(safeLang ? { preferredLang: safeLang } : {}),
        };
        await updateDoc(userRef, updatePayload);
        return { ...snap.data(), ...updatePayload };
    } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
}

export async function getUserProfileFromFirestore() {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const path = `users/${uid}`;
    try {
        const snap = await getDoc(doc(db, "users", uid));
        if (!snap.exists()) return null;
        const data = snap.data();
        return {
            ...data,
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || "",
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || "",
        };
    } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
    }
}

export async function syncLanguageToFirestore(langCode) {
    const uid = auth.currentUser?.uid;
    if (!uid || !VALID_LANGS.has(langCode)) return;
    const path = `users/${uid}`;
    const userRef = doc(db, "users", uid);
    try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
            await ensureUserProfileInFirestore({ preferredLang: langCode });
            return;
        }
        await updateDoc(userRef, {
            preferredLang: langCode,
            updatedAt: serverTimestamp(),
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
    }
}

async function finalizeGoogleUser(user) {
    const idToken = await user.getIdToken();
    const privateTableName = buildFirestoreTableName(
        user.displayName,
        user.email,
        user.uid,
    );

    let savedLang = null;
    try {
        if (typeof window !== "undefined") {
            const localLang = window.localStorage.getItem("lawexplorer_lang");
            if (localLang && VALID_LANGS.has(localLang)) {
                savedLang = localLang;
            }
        }
    } catch {
        // Ignore storage error
    }

    await ensureUserProfileInFirestore({
        displayName: user.displayName || "",
        email: user.email || "",
        photoURL: user.photoURL || "",
        ...(savedLang ? { preferredLang: savedLang } : {}),
    });

    return {
        token: idToken,
        user: {
            uid: user.uid,
            name: user.displayName || user.email || "Citizen",
            email: user.email || "",
            photoURL: user.photoURL || "",
            provider: "google",
            tableName: privateTableName,
        },
    };
}

export async function signInWithGoogle() {
    const result = await signInWithPopup(auth, googleProvider);
    return finalizeGoogleUser(result.user);
}

export async function startGoogleRedirectSignIn() {
    await signInWithRedirect(auth, googleProvider);
}

export async function completeGoogleRedirectSignIn() {
    const result = await getRedirectResult(auth);
    if (!result?.user) return null;
    return finalizeGoogleUser(result.user);
}

export async function signOutFirebase() {
    try {
        await signOut(auth);
    } catch {
        // Ignore if not signed into Firebase
    }
}

export async function saveHistoryToFirestore(entry, { bumpCounter = true } = {}) {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const entryId = sanitizeDocId(entry.id || `h_${Date.now()}`);
    const path = `users/${uid}/searchHistory`;
    const safeLang = VALID_LANGS.has(entry.lang) ? entry.lang : "en";

    try {
        await setDoc(doc(db, path, entryId), {
            ownerId: uid,
            query: String(entry.query || "Legal query").slice(0, 500),
            lang: safeLang,
            lawTitle: String(entry.law_title || entry.lawTitle || "").slice(0, 200),
            lawSection: String(entry.law_section || entry.lawSection || "").slice(0, 200),
            response: String(entry.response || "").slice(0, 12000),
            source: String(entry.source || "lawexplorer").slice(0, 64),
            createdAt: serverTimestamp(),
        });

        if (bumpCounter) {
            const profilePath = `users/${uid}`;
            try {
                const profileRef = doc(db, "users", uid);
                const snap = await getDoc(profileRef);
                if (!snap.exists()) {
                    await ensureUserProfileInFirestore();
                } else {
                    await updateDoc(profileRef, {
                        totalSearches: increment(1),
                        updatedAt: serverTimestamp(),
                    });
                }
            } catch (counterErr) {
                handleFirestoreError(counterErr, OperationType.UPDATE, profilePath);
            }
        }
        return entryId;
    } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `${path}/${entryId}`);
    }
}

export async function listHistoryFromFirestore() {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const path = `users/${uid}/searchHistory`;
    try {
        const q = query(
            collection(db, path),
            where("ownerId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(50),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
            const data = d.data();
            return {
                id: d.id,
                query: data.query || "",
                lang: data.lang || "en",
                law_title: data.lawTitle || "",
                law_section: data.lawSection || "",
                response: data.response || "",
                source: data.source || "",
                created_at:
                    data.createdAt?.toDate?.()?.toISOString?.() ||
                    new Date().toISOString(),
            };
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
    }
}

export async function deleteHistoryFromFirestore(entryId) {
    const uid = auth.currentUser?.uid;
    if (!uid || !entryId) return;
    const safeId = sanitizeDocId(entryId);
    const path = `users/${uid}/searchHistory`;
    try {
        await deleteDoc(doc(db, path, safeId));
    } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${path}/${safeId}`);
    }
}

export async function saveBookmarkToFirestore(item) {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const bookmarkId = sanitizeDocId(item.id || `b_${Date.now()}`);
    const path = `users/${uid}/bookmarks`;
    try {
        await setDoc(doc(db, path, bookmarkId), {
            ownerId: uid,
            title: String(item.title || "Saved Law").slice(0, 240),
            section: String(item.section || "").slice(0, 200),
            summary: String(item.summary || "").slice(0, 4000),
            createdAt: serverTimestamp(),
        });
        return bookmarkId;
    } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `${path}/${bookmarkId}`);
    }
}

export async function listBookmarksFromFirestore() {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const path = `users/${uid}/bookmarks`;
    try {
        const q = query(
            collection(db, path),
            where("ownerId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(50),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
            const data = d.data();
            return {
                id: d.id,
                title: data.title || "",
                section: data.section || "",
                summary: data.summary || "",
                created_at:
                    data.createdAt?.toDate?.()?.toISOString?.() ||
                    new Date().toISOString(),
            };
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
    }
}

export async function deleteBookmarkFromFirestore(bookmarkId) {
    const uid = auth.currentUser?.uid;
    if (!uid || !bookmarkId) return;
    const safeId = sanitizeDocId(bookmarkId);
    const path = `users/${uid}/bookmarks`;
    try {
        await deleteDoc(doc(db, path, safeId));
    } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${path}/${safeId}`);
    }
}

export async function saveHelperMessageToFirestore(entry) {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const msgId = sanitizeDocId(
        entry.id || `hm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    );
    const path = `users/${uid}/helperMessages`;
    const safeRole = entry.role === "model" ? "model" : "user";
    const safeLang = VALID_LANGS.has(entry.lang) ? entry.lang : "en";
    const safeText = String(entry.text || "").trim().slice(0, 6000);
    if (!safeText) return null;

    try {
        await setDoc(doc(db, path, msgId), {
            ownerId: uid,
            role: safeRole,
            text: safeText,
            lang: safeLang,
            createdAt: serverTimestamp(),
        });
        return msgId;
    } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `${path}/${msgId}`);
    }
}

export async function listHelperMessagesFromFirestore() {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const path = `users/${uid}/helperMessages`;
    try {
        const q = query(
            collection(db, path),
            where("ownerId", "==", uid),
            orderBy("createdAt", "asc"),
            limit(50),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
            const data = d.data();
            return {
                id: d.id,
                role: data.role === "model" ? "model" : "user",
                text: data.text || "",
                lang: data.lang || "en",
                created_at:
                    data.createdAt?.toDate?.()?.toISOString?.() ||
                    new Date().toISOString(),
            };
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
    }
}

export async function clearHelperMessagesFromFirestore(ids = []) {
    const uid = auth.currentUser?.uid;
    if (!uid || !Array.isArray(ids) || ids.length === 0) return;
    const path = `users/${uid}/helperMessages`;
    for (const id of ids.slice(0, 50)) {
        const safeId = sanitizeDocId(id);
        try {
            await deleteDoc(doc(db, path, safeId));
        } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `${path}/${safeId}`);
        }
    }
}

export async function syncLocalDataToFirestore({
    history = [],
    bookmarks = [],
    helperMessages = [],
} = {}) {
    const uid = auth.currentUser?.uid;
    if (!uid) return { syncedHistory: 0, syncedBookmarks: 0, syncedMessages: 0 };

    const [remoteHistory, remoteBookmarks, remoteMessages] = await Promise.all([
        listHistoryFromFirestore(),
        listBookmarksFromFirestore(),
        listHelperMessagesFromFirestore(),
    ]);

    const existingHistoryIds = new Set(remoteHistory.map((h) => h.id));
    const existingBookmarkIds = new Set(remoteBookmarks.map((b) => b.id));
    const existingMsgIds = new Set(remoteMessages.map((m) => m.id));

    let syncedHistory = 0;
    for (const item of (history || []).slice(0, 15)) {
        const docId = sanitizeDocId(item.id || `h_${Date.now()}`);
        if (!existingHistoryIds.has(docId) && item.query) {
            await saveHistoryToFirestore(
                { ...item, id: docId },
                { bumpCounter: false },
            );
            existingHistoryIds.add(docId);
            syncedHistory += 1;
        }
    }

    let syncedBookmarks = 0;
    for (const b of (bookmarks || []).slice(0, 20)) {
        const docId = sanitizeDocId(b.id || `b_${Date.now()}`);
        if (!existingBookmarkIds.has(docId) && b.title) {
            await saveBookmarkToFirestore({ ...b, id: docId });
            existingBookmarkIds.add(docId);
            syncedBookmarks += 1;
        }
    }

    let syncedMessages = 0;
    for (const m of (helperMessages || []).slice(0, 20)) {
        const docId = sanitizeDocId(
            m.id || `hm_${Date.now()}_${syncedMessages}`,
        );
        if (!existingMsgIds.has(docId) && m.text) {
            await saveHelperMessageToFirestore({ ...m, id: docId });
            existingMsgIds.add(docId);
            syncedMessages += 1;
        }
    }

    return { syncedHistory, syncedBookmarks, syncedMessages };
}
