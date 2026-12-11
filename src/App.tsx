import { useEffect, useMemo, useState } from 'react'
import { Heart, Search, ShoppingBag, Sparkles, ArrowUpRight } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { sampleProducts } from './data'
import { isDemo, supabase } from './lib/supabase'
import type { Product } from './types'

const categories = ['Todo', 'Prints', 'Stickers', 'Charms', 'Comisiones']
const categoryMap: Record<string, string> = { Prints: 'print', Stickers: 'sticker', Charms: 'charm', Comisiones: 'commission' }
export default function App() {
  const [products, setProducts] = useState<Product[]>(sampleProducts)
  const [category, setCategory] = useState('Todo')
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState<string[]>([])
  const [user, setUser] = useState<{id:string;email?:string}|null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [qrToken, setQrToken] = useState('')
  useEffect(() => {
    if (!supabase) { const saved = localStorage.getItem('tracen-demo-user'); if (saved) setUser(JSON.parse(saved)); return }
    supabase.auth.getSession().then(({data}) => setUser(data.session?.user ?? null))
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!supabase) return
    let mounted = true
    const load = async () => {
      const {data,error} = await supabase!.from('products').select('*, artist:profiles!products_artist_id_fkey(id,username,stable_name,booth_number,bio,avatar_url)').order('created_at',{ascending:false})
      if (!error && data?.length && mounted) setProducts(data as Product[])
    }
    void load()
    const channel = supabase.channel('catalog-live').on('postgres_changes',{event:'*',schema:'public',table:'products'},()=>void load()).subscribe()
    return () => { mounted = false; void supabase!.removeChannel(channel) }
  }, [])
  const visible = useMemo(() => products.filter(p => (category === 'Todo' || p.category === categoryMap[category]) && (p.title + ' ' + (p.artist?.stable_name || '')).toLowerCase().includes(search.toLowerCase())), [products, category, search])
  const signIn = async (event:React.FormEvent) => {
    event.preventDefault()
    if (isDemo) { const demo={id:'demo-attendee',email}; localStorage.setItem('tracen-demo-user',JSON.stringify(demo)); setUser(demo); setAuthOpen(false); return }
    const result = isSignup ? await supabase!.auth.signUp({email,password}) : await supabase!.auth.signInWithPassword({email,password})
    if (result.error) { setNotice(result.error.message); return }
    if (isSignup) { setNotice('Cuenta creada. Revisa tu correo para confirmarla.'); setIsSignup(false); return }
    setUser(result.data.user); setAuthOpen(false)
  }
  const reserve = async (product:Product) => {
    if (!user) { setAuthOpen(true); return }
    if (isDemo) {
      if (product.stock < 1) { setNotice('Este artículo ya no tiene existencias.'); return }
      setProducts(list=>list.map(item=>item.id===product.id?{...item,stock:item.stock-1}:item)); setQrToken(crypto.randomUUID()); return
    }
    const {data,error}=await supabase!.rpc('reserve_item',{p_product_id:product.id,p_quantity:1})
    if (error) { setNotice(error.message.includes('Stock insuficiente')?'Se agotó justo antes de reservar.':error.message); return }
    setQrToken((data as {qr_token:string}).qr_token)
  }
  return <div className="page">
    <header><a className="brand" href="#inicio"><Sparkles size={19}/><span>TRACEN <b>SIVAR</b><small>ARTIST ALLEY</small></span></a><nav><a href="#catalogo">Explorar</a><a href="#artistas">Artistas</a><a href="#evento">El evento</a></nav>{user?<button className="login" onClick={async()=>{if(supabase)await supabase.auth.signOut();else localStorage.removeItem('tracen-demo-user');setUser(null)}}>{user.email||'Mi cuenta'}　·　Salir</button>:<button className="login" onClick={()=>{setIsSignup(false);setAuthOpen(true)}}>♡　 Iniciar sesión</button>}</header>
    <main id="inicio"><section className="hero"><div className="hero-copy"><div className="eyebrow">✦　EDICIÓN DE TEMPORADA　·　EL SALVADOR</div><h1>Arte que corre<br/>con <em>el corazón.</em></h1><p>Encuentra tu próxima pieza favorita. Apoya a artistas locales y reserva antes de que cruce la meta.</p><a className="cta" href="#catalogo">Explorar el catálogo <ArrowUpRight size={17}/></a><div className="caption">✳　Artistas salvadoreños <small>creando con pasión en cada edición</small></div></div><div className="hero-art"><div className="hero-image"/><div className="floating-note">✳　Hecho por artistas locales</div><span className="vertical">HECHO CON CARIÑO EN EL SALVADOR</span></div></section>
    <section className="event" id="evento"><span className="star">✳</span><span><small>PRÓXIMA PARADA</small><b>Nos vemos en el Artist Alley</b></span><span className="location">⌖　San Salvador, El Salvador</span><b className="edition">EDICIÓN 2026　↗</b></section>
    <section className="catalog" id="catalogo"><div className="heading"><div><small>EL PADDOCK CREATIVO</small><h2>Encuentra tu <em>favorito.</em></h2></div><a href="#artistas">Conoce a los artistas ↗</a></div><div className="toolbar"><div className="filters">{categories.map(c=><button className={category===c?'selected':''} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="search"><Search size={16}/><input placeholder="Buscar una pieza..." value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    <div className="grid">{visible.map(item=><article className="card" key={item.id}><div className="picture"><img src={item.image_url} alt={item.title}/><span className={'rarity '+item.rarity.toLowerCase()}>{item.rarity}</span><button className="favorite" onClick={()=>setFavorites(f=>f.includes(item.id)?f.filter(x=>x!==item.id):[...f,item.id])}><Heart size={18} fill={favorites.includes(item.id)?'currentColor':'none'}/></button>{item.stock<=3&&item.stock>0&&<span className="last">LAST SPURT</span>}</div><div className="details"><small className="artist">{item.artist?.stable_name}　·　{item.artist?.booth_number}</small><h3>{item.title}</h3><p>{item.description}</p><div className="price-row"><b>{'$'+Number(item.price).toFixed(2)} <small>USD</small></b><span>{item.stock} disponibles</span></div><button className="reserve" disabled={!item.stock} onClick={()=>void reserve(item)}><ShoppingBag size={16}/>{item.stock?'Apartar pieza':'Agotado'} <ArrowUpRight size={15}/></button></div></article>)}</div><div className="catalog-end">Mostrando {visible.length} piezas del Artist Alley <button onClick={()=>{setCategory('Todo');setSearch('')}}>Ver todo el catálogo　↗</button></div></section>
    <section className="artist-banner" id="artistas"><div><small>TU PRÓXIMA HISTORIA EMPIEZA AQUÍ</small><h2>Hecho a mano.<br/><em>Hecho de aquí.</em></h2><p>Detrás de cada pieza hay una persona, una mesa y un montón de ideas. Descubre a quienes hacen vibrar nuestro Artist Alley.</p><a className="dark-button" href="#catalogo">Descubrir artistas　↗</a></div><div className="seal">SIVAR<br/><small>CON MUCHO ARTE</small><br/>✳</div></section></main>
    <footer><b>TRACEN SIVAR</b><span>Un espacio para el arte independiente de El Salvador.</span><span>© 2026 Tracen Sivar · Hecho con cariño en Sivar</span></footer>
    {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    {authOpen&&<div className="overlay" onClick={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><div className="dialog"><button className="dialog-x" onClick={()=>setAuthOpen(false)}>×</button><Sparkles/><h2>{isSignup?'Crea tu cuenta':'Qué bueno verte'}</h2><p>Inicia sesión para apartar tus piezas favoritas.</p><form onSubmit={e=>void signIn(e)}><label>Correo electrónico<input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="cta">{isSignup?'Crear cuenta':'Iniciar sesión'} <ArrowUpRight size={16}/></button></form><small className="switch-auth">{isSignup?'¿Ya tienes cuenta?':'¿Primera vez?'} <button onClick={()=>setIsSignup(!isSignup)}>{isSignup?'Inicia sesión':'Crear cuenta'}</button></small>{isDemo&&<small>Modo demostración local.</small>}</div></div>}
    {qrToken&&<div className="overlay" onClick={()=>setQrToken('')}><div className="dialog qr-dialog" onClick={e=>e.stopPropagation()}><button className="dialog-x" onClick={()=>setQrToken('')}>×</button><div className="eyebrow">RESERVA CONFIRMADA</div><h2>Ya casi es tuya.</h2><p>Presenta este pase QR en la mesa del artista.</p><QRCodeSVG value={qrToken} size={190}/><code>{qrToken.slice(0,18).toUpperCase()}</code></div></div>}
  </div>
}
