import VehicleCard from './VehicleCard'
import { formatNumber } from '../utils/format'

export default function AuctionCard({ car, showDetails = true }) {
  const details = showDetails
    ? [
        car.auction_date && `Аукцион ${new Date(`${car.auction_date}T00:00:00`).toLocaleDateString('ru-RU')}`,
        car.productionDate && `${car.productionDate} г.`,
        car.engine_volume && `${(car.engine_volume / 1000).toFixed(1)} л`,
        car.mileage != null && `${formatNumber(car.mileage)} км`,
        car.rating != null && `Оценка ${car.rating.toFixed(1)}`,
      ].filter(Boolean)
    : []
  return (
    <VehicleCard
      title={car.name || 'Автомобиль с аукциона'} image={car.image_url}
      price={car.price_jpy ? `¥${formatNumber(car.price_jpy)}` : 'Цена не указана'}
      source="Аукцион Японии" details={details} href={car.url}
      placement="auction_lot" linkLabel="Смотреть лот на Дроме"
    />
  )
}
