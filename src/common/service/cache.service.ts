import { createClient, RedisClientType } from "redis";
import { REDIS_URL } from "../../config";

export class CacheService {
    private readonly client: RedisClientType
    constructor() {
    console.log("REDIS URI EXISTS:", Boolean(REDIS_URL));

    this.client = createClient({
        url: REDIS_URL
    });

    this.client.on("error", (err) => {
        console.error("Redis Client Error:", err);
    });

    this.connect();
}

   async connect() {
    try {
        await this.client.connect();
        console.log('REDIS CONNECTED');
    } catch (error) {
        console.log('Fail to connect REDIS');
        console.error(error);
    }
}    async  set({ key, value, ttl = undefined }:{key:string, value:any, ttl?:number|undefined })  {
        if (typeof value === "object") {
            value = JSON.stringify(value)
        }
        if (ttl !== undefined) {
            return await this.client.set(key, value, {...(ttl?{EX:ttl}:{})})
        }
        return await this.client.set(key, value)
    }
    
    async  get   ({ key } : {key:string})  {
        let value = await this.client.get(key)
        try {
            return JSON.parse(value as string)
        } catch (error) {
            return value
        }
    }
    
    async exist ({ key } : {key:string}) {
        return await this.client.exists(key)
    }
    
    async update ({ key, value, ttl = undefined } : {key:string, value:any, ttl?:number})  {
        if (!await this.exist({ key })) {
            return 0
        }
        return await this.set({ key, value, ttl })
    }
    
   async del  ({ key } : {key:string|string[]})  {
        return await this.client.del(key)
    }
    
    async delMultiple({ keys = [] } : {keys:string[]})  {
        if (!keys.length) return 0
        return await this.client.del(keys)
    }
    
   async keys  ({ prefix } : {prefix:string})  {
        return await this.client.keys(`${prefix}*`)
    }
    
   async ttl  ({ key } : {key:string})  {
        return await this.client.ttl(key)
    }
   async expire  ({ key, ttl } : {key:string, ttl:number})  {
        return await this.client.expire(key, ttl)
    }
  async incrBy ({ key,value=1 } : {key:string, value?:number})  {
        return await this.client.incrBy(key,value)
    }
 async sAdd({ key, value }: { key: string, value: string }) {
    return await this.client.sAdd(key, value);
  }

  async sRem({ key, value }: { key: string, value: string }) {
    return await this.client.sRem(key, value);
  }

  async sMembers({key}:{key:string}) {
    return await this.client.sMembers(key);
  }

  async sCard({key}:{key:string}) {
    return await this.client.sCard(key);
  }
}
export default new CacheService