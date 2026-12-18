import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ProductGrid } from '../components/ProductGrid'
import { PromoBar } from '../components/PromoBar'
import { CATEGORIES, imageURL, products } from '../lib/data'

interface Campaign {
  headline: string
  body: string
  image: string
}

const trending = products.filter((p) => p.reviewCount > 600 && p.rating >= 4.6).slice(0, 8)

export function Home() {
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [promo, setPromo] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/campaign')
      .then((response) => response.json())
      .then(setCampaign)
    fetch('/api/promo')
      .then((response) => response.json())
      .then((body: { text: string }) => setPromo(body.text))
  }, [])

  return (
    <div className="home">
      {promo && <PromoBar text={promo} />} {/* @bug */}
      <section className="hero">
        {campaign && <img className="hero-image" src={campaign.image} alt="" loading="lazy" />} {/* @bug */}
        <div className="hero-copy">
          <span className="eyebrow">Winter 2026</span>
          <h1>{campaign?.headline ?? 'Outdoor goods, made to last'}</h1>
          <p>{campaign?.body ?? 'Gear for every trail, crag and campsite.'}</p>
          <Link to="/shop" className="button primary">
            Shop the collection <ArrowRight size={15} />
          </Link>
        </div>
      </section>
      <section className="categories">
        {CATEGORIES.map((category, i) => (
          <Link key={category} to={`/shop?category=${encodeURIComponent(category)}`} className="category-tile">
            <img src={imageURL((i % 12) + 1)} alt="" width={64} height={64} /> {/* @bug */}
            <span>{category}</span>
          </Link>
        ))}
      </section>
      <section>
        <div className="section-head">
          <h2>Trending this week</h2>
          <Link to="/shop">See everything</Link>
        </div>
        <ProductGrid products={trending} />
      </section>
      <section className="lookbook">
        <img src="/images/lookbook.png" alt="Packing up camp above the fjord" /> {/* @bug */}
        <div>
          <span className="eyebrow">Field notes</span>
          <h2>Three days on the Romsdalseggen</h2>
          <p>
            What our design team carried, what they'd leave at home next time, and the one stove that never let them
            down.
          </p>
        </div>
      </section>
    </div>
  )
}
