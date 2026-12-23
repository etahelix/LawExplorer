import { initializeApp, getApps, getApp } from "firebase/app";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
} from "firebase/auth";
import {
    getFirestore,
    doc,
    setDoc,
    getDocFromServer,
    getDocs,
    deleteDoc,
    collection,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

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

export async function signInWithGoogle() {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const idToken = await user.getIdToken();

    const safeName = String(user.displayName || user.email || "citizen")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 22);
    const shortUid = String(user.uid || "user")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 8);
    const privateTableName = `user_${safeName || "citizen"}_${shortUid || "acct"}`;

    try {
        const profilePath = `users/${user.uid}`;
        await setDoc(
            doc(db, "users", user.uid),
            {
                uid: user.uid,
                displayName: (user.displayName || "").slice(0, 120),
                email: (user.email || "").slice(0, 180),
                photoURL: (user.photoURL || "").slice(0, 500),
                privateTableName,
                updatedAt: serverTimestamp(),
            },
            { merge: true },
        ).catch((err) => handleFirestoreError(err, OperationType.WRITE, profilePath));
    } catch {
        // Non-fatal if profile sync is denied; auth session still succeeds
    }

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

export async function signOutFirebase() {
    try {
        await signOut(auth);
    } catch {
        // Ignore if not signed into Firebase
    }
}

function sanitizeDocId(raw) {
    const cleaned = String(raw || `${Date.now()}`)
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 120);
    return cleaned || `entry_${Date.now()}`;
}

export async function saveHistoryToFirestore(entry) {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const entryId = sanitizeDocId(entry.id || `h_${Date.now()}`);
    const path = `users/${uid}/searchHistory`;
    try {
        await setDoc(doc(db, path, entryId), {
            ownerId: uid,
            query: String(entry.query || "").slice(0, 500),
            lawTitle: String(entry.law_title || entry.lawTitle || "").slice(0, 200),
            lawSection: String(entry.law_section || entry.lawSection || "").slice(0, 200),
            response: String(entry.response || "").slice(0, 12000),
            createdAt: serverTimestamp(),
        });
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
                law_title: data.lawTitle || "",
                law_section: data.lawSection || "",
                response: data.response || "",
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
            title: String(item.title || "").slice(0, 240),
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
