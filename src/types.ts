export type Artist = { id: string; username: string; stable_name: string; booth_number: string; bio: string; avatar_url?: string }
export type Product = { id: string; artist_id: string; title: string; description: string; category: string; rarity: 'N'|'R'|'SR'|'SSR'; price: number; stock: number; image_url?: string; artist?: Artist }
