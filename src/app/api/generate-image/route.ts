import {NextRequest, NextResponse} from 'next/server';
import {generateImage} from '@/ai/flows/generate-crumb-image';
import {z} from 'zod';

const schema = z.object({
  prompt: z.string().min(1).max(4000),
  style: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedFields = schema.safeParse(body);

    if (!validatedFields.success) {
      console.error('[IMAGE_GENERATION_VALIDATION_ERROR]', validatedFields.error.flatten());
      return NextResponse.json({error: 'Invalid input.'}, {status: 400});
    }

    const {prompt, style} = validatedFields.data;

    const result = await generateImage({prompt, style});

    return NextResponse.json(result, { status: 200 });
    
  } catch (error) {
    console.error('[IMAGE_GENERATION_ERROR]', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return NextResponse.json({error: `Image generation failed: ${errorMessage}`}, {status: 500});
  }
}
