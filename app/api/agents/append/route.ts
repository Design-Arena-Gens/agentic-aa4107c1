import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getOpenAI } from '../../../../lib/openai';
import { appendRow, getSheetsClient, getDefaultSpreadsheetId } from '../../../../lib/sheets';

const FieldSchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  type: z.enum(['text', 'number', 'date', 'email', 'url']).default('text'),
  required: z.boolean().optional()
});

const RequestSchema = z.object({
  fields: z.array(FieldSchema).min(1),
  text: z.string().optional(),
  url: z.string().url().optional(),
  spreadsheetId: z.string().optional(),
  sheetName: z.string().optional()
}).refine((data) => !!data.text || !!data.url, {
  message: 'Either text or url must be provided',
  path: ['text']
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.parse(body);

    let sourceText = parsed.text ?? '';
    if (!sourceText && parsed.url) {
      try {
        const resp = await fetch(parsed.url);
        sourceText = await resp.text();
      } catch (e) {
        return NextResponse.json({ error: 'Failed to fetch URL content' }, { status: 400 });
      }
    }

    const openai = getOpenAI();

    const systemPrompt = `You are a precise information extraction agent. Extract the requested fields from the provided content. 
Return ONLY a JSON object where keys exactly match the field labels. If a field is missing, use null.`;

    const fieldDescriptions = parsed.fields.map((f) => `- ${f.label} (${f.type}${f.required ? ', required' : ''})`).join('\n');

    const userPrompt = `Fields to extract:\n${fieldDescriptions}\n\nContent:\n---\n${sourceText.slice(0, 8000)}\n---`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' }
    } as any);

    const message = completion.choices?.[0]?.message?.content || '{}';
    let extracted: Record<string, any> = {};
    try {
      extracted = JSON.parse(message);
    } catch {
      extracted = {};
    }

    // Normalize to field order
    const headers = parsed.fields.map((f) => f.label);
    const rowValues = headers.map((h) => extracted[h] ?? null);

    // Try append to Google Sheets if configured
    let appendResult: any = null;
    const spreadsheetId = parsed.spreadsheetId || getDefaultSpreadsheetId();
    if (spreadsheetId) {
      try {
        const sheets = await getSheetsClient();
        appendResult = await appendRow(sheets, spreadsheetId, parsed.sheetName || 'Sheet1', rowValues);
      } catch (e: any) {
        appendResult = { warning: 'Sheets append failed, returning mock only', detail: String(e?.message || e) };
      }
    } else {
      appendResult = { info: 'No Sheets credentials; using mock fallback' };
    }

    return NextResponse.json({ headers, rowValues, appendResult }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message || 'Invalid request';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
