'use server';

/**
 * @fileOverview Genera imágenes utilizando un proveedor gratuito dentro de un flujo de Genkit.
 * Esto evita errores de facturación de Google Cloud en el prototipo.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('El prompt de texto para generar la imagen.'),
  style: z.string().describe('El estilo artístico para la imagen generada.'),
});
export type GenerateImageInput = z.infer<typeof GenerateImageInputSchema>;

const GenerateImageOutputSchema = z.object({
  imageUrl: z.string().describe('La URL o URI de datos de la imagen generada.'),
  fullPrompt: z.string().describe('El prompt detallado completo enviado al modelo.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

function getStylePrompt(style: string, prompt: string): string {
  switch (style) {
    case 'none':
      return prompt;
    case 'egyptian':
      return `A simple ancient Egyptian hieroglyph carved on a stone wall, depicting: ${prompt}`;
    case 'cinematic':
      return `Highly detailed cinematic film still, dramatic lighting, high contrast, widescreen: ${prompt}`;
    case 'polaroid':
      return `1970s vintage Polaroid photograph, warm color cast, white border, sharp focus, analog aesthetic: ${prompt}`;
    case 'medieval-tapestry':
      return `A woven European tapestry from the late Middle Ages, woven texture, muted colors: ${prompt}`;
    case 'disney':
      return `Classic 2D animation style, vibrant color palette, magic and wonder, clean lines: ${prompt}`;
    case 'simpsons':
      return `Satirical animation style, yellow skin, large round eyes, bold black outlines: ${prompt}`;
    case 'escher':
      return `Black and white image in the style of M.C. Escher, impossible architecture, paradoxical perspectives: ${prompt}`;
    case 'marc-chagall':
      return `Vibrant, dreamlike style of Marc Chagall, whimsical composition, floating figures: ${prompt}`;
    case 'van-gogh':
      return `Post-impressionist style of Vincent van Gogh, thick impasto brushstrokes, movement: ${prompt}`;
    case 'egon-schiele':
      return `Austrian Expressionist style of Egon Schiele, raw distorted figures, sharp lines: ${prompt}`;
    case 'klimt':
      return `Lavish symbolic style of Gustav Klimt, ornate patterns, gold leaf textures: ${prompt}`;
    case 'medieval-stained-glass':
      return `Medieval stained glass window style, vibrant glass, bold black lead lines: ${prompt}`;
    case 'cave-painting':
      return `Prehistoric cave painting on rough rock wall, earthy colors: ${prompt}`;
    case 'childs-drawing':
      return `Drawing by a young child, simple shapes, crayon textures, bright primary colors: ${prompt}`;
    case 'south-park':
      return `Generate an image with South Park Style: ${prompt}`;
    case 'robert-crumb':
    default:
      return `Black and white image in the style of R. Crumb, heavily cross-hatched, gritty: ${prompt}`;
  }
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: GenerateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async (input) => {
    const fullPrompt = getStylePrompt(input.style, input.prompt);

    try {
      // Usamos un proveedor gratuito para evitar errores de pago en el prototipo
      const seed = Math.floor(Math.random() * 1000000);
      const encodedPrompt = encodeURIComponent(fullPrompt);
      const freeImageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true&seed=${seed}`;

      const response = await fetch(freeImageUrl);
      if (!response.ok) {
        const errorText = await response.text().catch((readErr) => {
          console.error('[IMAGE_PROVIDER_RESPONSE_READ_ERROR]', readErr);
          return '';
        });
        console.error('[IMAGE_PROVIDER_ERROR]', {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
        });
        throw new Error(`Error al conectar con el motor de arte gratuito (${response.status}).`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const contentType = response.headers.get('content-type') || 'image/png';
      const mimeType = contentType.startsWith('image/') ? contentType.split(';')[0] : 'image/png';
      const dataUri = `data:${mimeType};base64,${base64}`;

      return { 
        imageUrl: dataUri, 
        fullPrompt 
      };
    } catch (error: unknown) {
      console.error('Generation Error:', error);
      const message = error instanceof Error ? error.message : 'No se pudo conjurar la imagen.';
      throw new Error(`Error de Arte: ${message}`);
    }
  }
);
