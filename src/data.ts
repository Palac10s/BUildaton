import type { Artist, Product } from './types'
export const artists: Artist[] = [
  { id:'a1', username:'fer_art', stable_name:'Establo Cuscatlán Art', booth_number:'A-01', bio:'Prints brillantes y personajes con mucho corazón.' },
  { id:'a2', username:'sakura_sv', stable_name:'Círculo Torogoz', booth_number:'A-04', bio:'Pequeñas piezas hechas para acompañarte a todas partes.' },
  { id:'a3', username:'luzdeagosto', stable_name:'Luz de Agosto', booth_number:'B-12', bio:'Ilustración original inspirada en nuestra tierra.' },
]
export const sampleProducts: Product[] = [
  { id:'p1',artist_id:'a1',title:'Oguri Cap · Sivar Edition',description:'Print holográfico tamaño A4, edición limitada.',category:'print',rarity:'SSR',price:8,stock:3,image_url:'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=900&q=85',artist:artists[0] },
  { id:'p2',artist_id:'a2',title:'Pack Torogoz Chibi',description:'Cinco stickers de vinilo laminado mate.',category:'sticker',rarity:'SR',price:3.5,stock:12,image_url:'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=85',artist:artists[1] },
  { id:'p3',artist_id:'a2',title:'Charm Teio & Torogoz',description:'Charm acrílico doble cara de 6 cm.',category:'charm',rarity:'SSR',price:6,stock:2,image_url:'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=900&q=85',artist:artists[1] },
  { id:'p4',artist_id:'a3',title:'Atardecer en el Boquerón',description:'Print en papel texturizado de algodón.',category:'print',rarity:'R',price:7,stock:8,image_url:'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=900&q=85',artist:artists[2] },
  { id:'p5',artist_id:'a1',title:'Llavero Estrella Tracen',description:'Acrílico tornasolado con ilustración original.',category:'charm',rarity:'SR',price:5,stock:6,image_url:'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=85',artist:artists[0] },
  { id:'p6',artist_id:'a3',title:'Mini retrato en vivo',description:'Comisión digital rápida durante el evento.',category:'commission',rarity:'SSR',price:12,stock:4,image_url:'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?auto=format&fit=crop&w=900&q=85',artist:artists[2] },
]
