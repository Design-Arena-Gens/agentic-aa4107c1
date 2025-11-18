import OpenAI from 'openai';

class MockOpenAI {
  chat = {
    completions: {
      create: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                Name: 'Example Name',
                Email: 'example@example.com',
                Company: 'Example Inc.'
              })
            }
          }
        ]
      })
    }
  } as any;
}

export function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return new MockOpenAI() as unknown as OpenAI;
  return new OpenAI({ apiKey });
}
