export type Lang = "en" | "sw";
export type Variant = { id: string; size: number; stock: number };
export type Colour = { id: string; name: string; hex: string; bg: string; images: string[]; variants: Variant[] };
export type Status = "draft" | "live" | "hidden";
export type Card = {
  id: string; slug: string; name: string; category: string | null; category_id: string | null; audience: string[];
  price: number; was: number | null; is_new: boolean; status: Status; drop_at: string | null; created_at: string; colours: Colour[];
};
export type ShoeReview = { name: string; rating: number; body: string; at: string };
export type Product = Card & { description: string; upper: string; sole: string; lining: string; care: string; reviews: ShoeReview[] };
export type Category = { id: string; slug: string; name: string; name_sw: string };
export type Hours = Record<string, [string, string] | null>;
export type StoreLoc = { id: string; name: string; address: string; directions: string; phone: string; lat: number; lng: number; hours: Hours };
export type Zone = { id: string; name: string; fee: number; eta: string };
export type Page = { slug: string; title: string; title_sw: string; body: string; body_sw: string };
export type Post = { id: string; slug: string; title: string; excerpt: string; body: string; image: string; live: boolean; created_at: string };
export type Texts = Record<string, { en?: string; sw?: string }>;
export type Accent = "ember" | "cobalt" | "forest" | "plum" | "ink";
export type Settings = {
  plan: "duka" | "pro"; name: string; tagline: string; currency: string; whatsapp: string; email: string; city: string; logo_url: string;
  instagram: string; tiktok: string; facebook: string; announcements: string[]; accent: Accent; hero_product_id: string | null;
  texts: Texts; strip: string[]; hidden: string[]; hero_word: string;
  drop_title: string; drop_at: string | null; free_delivery_over: number; return_days: number; guarantee: string; welcome_code?: string;
};
export type Base = { settings: Settings; categories: Category[]; stores: StoreLoc[]; zones: Zone[]; pages: Page[]; posts: Post[] };
export type OrderStatus = "new" | "confirmed" | "sent" | "delivered" | "cancelled";
export type OrderItem = { id: string; product_id: string | null; variant_id: string | null; name: string; colour: string; size: number; price: number; qty: number; image: string };
export type Order = {
  id: string; number: string; name: string; phone: string; method: "delivery" | "pickup"; zone_name: string; address: string; lat: number | null; lng: number | null; note: string;
  subtotal: number; discount: number; fee: number; total: number; promo_code: string | null; status: OrderStatus; paid: boolean; lang: Lang; created_at: string;
  items: OrderItem[]; store: { name: string; address: string; lat: number; lng: number; phone: string } | null;
};
export type Quote = { items: OrderItem[]; subtotal: number; discount: number; fee: number; total: number; promo: string | null; promo_error: string | null };
export type DukaReview = { id: string; product: string; name: string; rating: number; body: string; status: "pending" | "approved" | "hidden"; created_at: string };
export type Promo = { code: string; percent: number | null; amount: number | null; min_total: number; ends_at: string | null; max_uses: number | null; uses: number; once_per_phone: boolean; active: boolean };
export type Staff = { user_id: string; email: string; role: "owner" | "helper" };
export type Subscriber = { contact: string; kind: "news" | "drop" | "restock"; wants: string | null; stock: number | null; created_at: string };
export type DukaData = Base & { products: Product[]; orders: Order[]; reviews: DukaReview[]; promos: Promo[]; subscribers: Subscriber[]; staff: Staff[] };
export type Sales = { orders: number; total: number; unpaid: number; pairs: number; days: { day: string; total: number; orders: number }[]; top: { name: string; pairs: number; total: number }[] };
