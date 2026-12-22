import { createClient } from "redis"
import { REDIS_URL } from "../config"


export const client = createClient({
    url: REDIS_URL
})

client.on("error", (err) => {
    console.error("Redis Client Error:", err)
})
export async function connectRedis() {
    try {
        await client.connect()
        console.log("Redis connection established")
    } catch (error) {
        console.error("Failed to connect to Redis:", error);
        throw error; 
    }
}