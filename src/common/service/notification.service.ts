import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import cacheService, { CacheService } from "./cache.service";
import mongoose from "mongoose";

type UserIdType = mongoose.Types.ObjectId | string;

export class NotificationService {
    private cacheService: CacheService;
    private client: App | null = null; 

    constructor(cacheService: CacheService) { 
        this.cacheService = cacheService;
        
        try {
            const serviceAccountPath = resolve('./src/service-account.json');
            const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
            
          
            this.client = initializeApp({
                credential: cert(serviceAccount)
            });
       } catch (error) {
    console.error("Firebase initialization failed:", error);
    this.client = null;
}
    }

    key({ userId }: { userId: UserIdType }) {
        return `user:FCM:${userId.toString()}`;
    }

    async addFCM({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
    }

    async removeFCM({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
    }

    async getFCMs({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }

    async hasFCMs({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }

    async removeFCMUser({ userId }: { userId: UserIdType }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }

    async sendNotification({
        token,
        notification
    }: {
        token: string;
        notification: { title: string; body: string; imageUrl?: string };
    }) {
       
        if (!this.client) {
            console.log("⚠️ Skipping notification: Firebase not initialized.");
            return;
        }

        return await getMessaging(this.client).send({
            token,
            notification: {
                title: notification.title,
                body: notification.body,
            },
            data: {
                imageUrl: notification.imageUrl || ''
            }
        });
    }

    async sendNotifications({
        tokens,
        notification
    }: {
        tokens: string[],
        notification: { title: string, body: string, imageUrl?: string }
    }) {
      
        if (!this.client) return Promise.resolve();
        
        return await Promise.allSettled(tokens.map(token => this.sendNotification({token, notification})));
    }
}

export const notificationService = new NotificationService(cacheService);