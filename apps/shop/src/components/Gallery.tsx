import { useState } from 'react'
import { imageURL } from '../lib/data'

export function Gallery({ images, alt }: { images: number[]; alt: string }) {
  const [current, setCurrent] = useState(images[0]!)
  return (
    <div className="gallery">
      <img className="gallery-main" src={imageURL(current)} alt={alt} width={560} height={560} /> {/* @bug */}
      <div className="gallery-thumbs">
        {images.map((image) => (
          <button
            key={image}
            className={image === current ? 'thumb active' : 'thumb'}
            onClick={() => setCurrent(image)}
            aria-label="Show this photo"
          >
            <img src={imageURL(image)} alt="" width={72} height={72} /> {/* @bug */}
          </button>
        ))}
      </div>
    </div>
  )
}
