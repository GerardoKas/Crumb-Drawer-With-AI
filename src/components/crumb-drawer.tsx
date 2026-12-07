'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { IconDownload, IconPencil, IconSpinner } from '@/components/icons';
import { Skeleton } from './ui/skeleton';

function SubmitButton({ isPending }: { isPending: boolean }) {
  return (
    <Button
      type="submit"
      disabled={isPending}
      className="w-full font-bold transition-all duration-300 ease-in-out"
    >
      {isPending ? (
        <>
          <IconSpinner className="mr-2 h-5 w-5 animate-spin" />
          Conjurando...
        </>
      ) : (
        <>
          <IconPencil className="mr-2 h-5 w-5" />
          Generar
        </>
      )}
    </Button>
  );
}

export function CrumbDrawer() {
  const { toast } = useToast();
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('none');
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [isPending, setIsPending] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [fullPrompt, setFullPrompt] = useState<string | null>(null);
  
  useEffect(() => {
    try {
      const savedPrompt = localStorage.getItem('crumbDrawerPrompt');
      if (savedPrompt) setPrompt(savedPrompt);
      const savedStyle = localStorage.getItem('crumbDrawerStyle');
      if (savedStyle) setStyle(savedStyle);
    } catch (err) {
      console.error('[CRUMB_DRAWER_STORAGE_READ_ERROR]', err);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('crumbDrawerPrompt', prompt);
    } catch (err) {
      console.error('[CRUMB_DRAWER_STORAGE_WRITE_ERROR]', err);
    }
  }, [prompt]);

  useEffect(() => {
    try {
      localStorage.setItem('crumbDrawerStyle', style);
    } catch (err) {
      console.error('[CRUMB_DRAWER_STORAGE_WRITE_ERROR]', err);
    }
  }, [style]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'El prompt no puede estar vacío.' });
      return;
    }

    setIsPending(true);
    setGeneratedPrompt(null);
    setImageUrl(null);
    setFullPrompt(null);
    
    setElapsedTime(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsedTime((prevTime) => prevTime + 1);
    }, 1000);

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, style }),
      });

      const rawText = await response.text();
      let data: { imageUrl?: string; fullPrompt?: string; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch (parseError) {
        console.error('[CRUMB_DRAWER_PARSE_ERROR]', parseError, rawText);
        throw new Error(`El servidor devolvió una respuesta inválida (${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(data.error || `El servidor devolvió un error (${response.status}).`);
      }

      if (!data.imageUrl) {
        throw new Error('El servidor no devolvió una imagen válida.');
      }
      
      setImageUrl(data.imageUrl);
      setFullPrompt(data.fullPrompt ?? null);
      setGeneratedPrompt(prompt);
      toast({
        title: '¡Éxito!',
        description: 'Tu imagen ha sido conjurada.',
      });

    } catch (err) {
      console.error('[CRUMB_DRAWER_GENERATE_ERROR]', err);
      const message = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
      toast({
        variant: 'destructive',
        title: 'Error de Generación',
        description: message,
      });
    } finally {
      setIsPending(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const saveImage = async (objectUrl: string) => {
    try {
      const response = await fetch(objectUrl);
      if (!response.ok) {
        throw new Error(`No se pudo descargar la imagen (${response.status} ${response.statusText}).`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const now = new Date();
      const date = now.toISOString().slice(0, 10);
      const time = now.toTimeString().slice(0, 8).replace(/:/g, '-');
      link.href = url;
      link.download = `${date}-crumb-plus-${time}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('[CRUMB_DRAWER_SAVE_ERROR]', error);
      toast({
        variant: 'destructive',
        title: 'Fallo al Guardar',
        description: 'No se pudo guardar la imagen. Inténtalo de nuevo.',
      });
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  };

  return (
    <div className="container mx-auto px-4 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card className="border-primary/20 shadow-lg shadow-primary/5">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="prompt" className="text-lg font-semibold">
                  ¿Qué quieres dibujar?
                </Label>
                <Textarea
                  id="prompt"
                  name="prompt"
                  placeholder="Ej: Un gato detective con gabardina en una calle lluviosa."
                  rows={5}
                  required
                  className="bg-background/80 focus:bg-background transition-colors"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="style" className="text-lg font-semibold">
                  Estilo Artístico
                </Label>
                <Select name="style" value={style} onValueChange={setStyle}>
                    <SelectTrigger id="style">
                        <SelectValue placeholder="Selecciona un estilo" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">Sin estilo</SelectItem>
                        <SelectItem value="robert-crumb">Estilo Robert Crumb</SelectItem>
                        <SelectItem value="egyptian">Estilo Jeroglífico Egipcio</SelectItem>
                        <SelectItem value="cinematic">Estilo Cinematográfico</SelectItem>
                        <SelectItem value="polaroid">Estilo Polaroid</SelectItem>
                        <SelectItem value="medieval-tapestry">Estilo Tapiz Medieval</SelectItem>
                        <SelectItem value="medieval-stained-glass">Estilo Vitral Medieval</SelectItem>
                        <SelectItem value="cave-painting">Estilo Pintura Rupestre</SelectItem>
                        <SelectItem value="childs-drawing">Estilo de un niño pequeño</SelectItem>
                        <SelectItem value="disney">Estilo Disney</SelectItem>
                        <SelectItem value="simpsons">Estilo Simpsons</SelectItem>
                        <SelectItem value="south-park">Estilo South Park</SelectItem>
                        <SelectItem value="marc-chagall">Estilo Marc Chagall</SelectItem>
                        <SelectItem value="van-gogh">Estilo Van Gogh</SelectItem>
                        <SelectItem value="egon-schiele">Estilo Egon Schiele</SelectItem>
                        <SelectItem value="klimt">Estilo Klimt</SelectItem>
                        <SelectItem value="escher">Estilo Escher</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              <SubmitButton isPending={isPending} />
            </form>
          </CardContent>
        </Card>

        <div className="sticky top-8">
            <Card className="aspect-square w-full border-primary/20 shadow-lg shadow-primary/5">
                <CardContent className="p-4 h-full">
                    <div className="relative w-full h-full flex items-center justify-center bg-muted/50 rounded-md overflow-hidden">
                    {isPending && (
                        <div className="w-full h-full">
                            <Skeleton className="w-full h-full" />
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
                                <IconSpinner className="h-12 w-12 animate-spin text-primary-foreground" />
                                <p className="text-primary-foreground mt-4 text-lg font-semibold">Dibujando...</p>
                                <p className="text-primary-foreground/80 mt-2 text-sm font-mono tabular-nums">
                                    {formatTime(elapsedTime)}
                                </p>
                            </div>
                        </div>
                    )}
                    {!isPending && imageUrl && (
                        <>
                        <Image
                            src={imageUrl}
                            alt={generatedPrompt || 'Generated image'}
                            data-ai-hint="artwork"
                            fill
                            referrerPolicy="no-referrer"
                            className="object-contain"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            onError={(event) => {
                              console.error('[CRUMB_DRAWER_IMAGE_LOAD_ERROR]', event);
                              toast({
                                variant: 'destructive',
                                title: 'Error de Visualización',
                                description: 'No se pudo cargar la imagen generada.',
                              });
                            }}
                        />
                        <Button
                            variant="secondary"
                            size="lg"
                            className="absolute bottom-4 right-4 h-12 shadow-2xl transition-transform hover:scale-105"
                            onClick={() => saveImage(imageUrl!)}
                        >
                            <IconDownload className="mr-2 h-5 w-5" />
                            <span className="font-bold">Guardar Imagen</span>
                        </Button>
                        </>
                    )}
                    {!isPending && !imageUrl && (
                        <div className="text-center text-muted-foreground p-8">
                            <IconPencil className="mx-auto h-16 w-16 opacity-50" />
                            <p className="mt-4 text-lg">Tu obra aparecerá aquí.</p>
                            <p className="text-sm">¡Escribe algo y pulsa generar!</p>
                        </div>
                    )}
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
      {fullPrompt && (
        <Card className="mt-8 border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Prompt Final Utilizado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-mono bg-muted/50 p-4 rounded-md text-muted-foreground whitespace-pre-wrap">
              {fullPrompt}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}