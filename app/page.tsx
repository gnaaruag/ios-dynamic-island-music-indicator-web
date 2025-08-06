

import MusicIndicator from '@/components/MusicIndicator';

export default function HomePage() {
  return (
    <main className="flex justify-center items-center h-screen ">
      <MusicIndicator
        albumSrc="https://i.scdn.co/image/ab67616d00001e025a89b59fec31efd8f780a6bb"       // Replace with your image
        audioSrc="/deceptacon.mp3"       // Replace with your audio
        songTitle="Deceptacon"
        artistName="Le Tigre"
      />
    </main>
  );
}

