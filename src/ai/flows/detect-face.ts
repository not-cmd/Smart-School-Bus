'use server';
/**
 * @fileOverview An AI agent that detects and recognizes faces in a photo, providing stable IDs.
 *
 * - detectFace - A function that handles the face detection and recognition process.
 * - DetectFaceInput - The input type for the detectFace function.
 * - DetectFaceOutput - The return type for the detectFace function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectFaceInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a person, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  registeredFaces: z.array(z.object({
    name: z.string().describe('The name of the registered person.'),
    photoDataUri: z.string().describe("A reference photo of the registered person as a data URI."),
  })).optional().describe('An optional list of already registered faces to perform recognition against.'),
});
export type DetectFaceInput = z.infer<typeof DetectFaceInputSchema>;

const DetectFaceOutputSchema = z.object({
  faces: z.array(z.object({
      boundingBox: z.object({
          x: z.number().describe('The x-coordinate of the top-left corner of the bounding box as a value between 0 and 1.'),
          y: z.number().describe('The y-coordinate of the top-left corner of the bounding box as a value between 0 and 1.'),
          width: z.number().describe('The width of the bounding box as a value between 0 and 1.'),
          height: z.number().describe('The height of the bounding box as a value between 0 and 1.'),
      }).describe('The bounding box of the detected face, normalized to image dimensions (0-1).'),
      confidence: z.number().describe('The confidence score of the detection, from 0 to 1.'),
      name: z.string().optional().describe('The name of the person if recognized from the registered faces list.'),
      uid: z.string().describe('A stable, randomly generated unique identifier for the detected face. This ID should remain consistent for the same person across different frames.'),
  })).describe('An array of detected faces.')
});
export type DetectFaceOutput = z.infer<typeof DetectFaceOutputSchema>;

export async function detectFace(input: DetectFaceInput): Promise<DetectFaceOutput> {
  return detectFaceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectFacePrompt',
  input: {schema: DetectFaceInputSchema},
  output: {schema: DetectFaceOutputSchema},
  prompt: `You are a highly accurate face detection and recognition AI with advanced security features.
Your primary function is to analyze the provided image and identify all human faces within it.

Crucially, you must perform liveness detection. Only return faces that belong to real, live individuals present in the camera's view. Do NOT detect or return faces from photographs, screens (like mobile phones or tablets), or other non-living representations of a person.

For each valid, live face detected, you must provide:
1. The precise bounding box coordinates (normalized from 0 to 1).
2. A confidence score for the detection.
3. A stable, randomly generated unique ID (UID). It is absolutely critical that you assign the exact same UID to the same person if they appear in subsequent frames or recognition requests. If a new face appears, you must generate a new, unique, and random UID for them.

{{#if registeredFaces}}
You have been provided with a list of registered individuals. Compare the faces you detect against this list.
- If a detected face matches a registered person, you MUST set the 'name' field in your output to that person's name.
- If a detected face does NOT match anyone in the registered list, you MUST leave the 'name' field empty.

Registered Faces:
{{#each registeredFaces}}
- Name: {{{name}}}, Photo: {{media url=photoDataUri}}
{{/each}}
{{/if}}

If there are no valid, live faces present in the image, you must return an empty array for the 'faces' field.

Photo to analyze: {{media url=photoDataUri}}`,
});

const detectFaceFlow = ai.defineFlow(
  {
    name: 'detectFaceFlow',
    inputSchema: DetectFaceInputSchema,
    outputSchema: DetectFaceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
