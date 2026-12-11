import "dotenv/config";
import { initializeApp, cert } from "firebase-admin/app";

const serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
);

export const app = initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id
});