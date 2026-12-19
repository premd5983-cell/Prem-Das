import { GameClientEntry } from '@/components/GameClientEntry';

export default function HomePage() {
  const googleMapsApiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    '';

  return <GameClientEntry googleMapsApiKey={googleMapsApiKey} />;
}
