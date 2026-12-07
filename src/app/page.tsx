import { CrumbDrawer } from '@/components/crumb-drawer';

export default function Home() {
  return (
    <main>
      <header className="text-center pt-12 pb-8 px-4">
        <h1 className="text-5xl md:text-6xl font-headline font-bold text-primary tracking-tight">
          Crumb Drawer Plus
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl mx-auto text-lg">
          Transforma tus palabras en obras de arte únicas utilizando inteligencia artificial con diversos estilos artísticos.
        </p>
      </header>
      <CrumbDrawer />
    </main>
  );
}
