import { google, sheets_v4 } from 'googleapis';

function getServiceAccount() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKeyRaw = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (!clientEmail || !privateKeyRaw) return null;
  const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
  return { clientEmail, privateKey };
}

export async function getSheetsClient(): Promise<sheets_v4.Sheets> {
  const sa = getServiceAccount();
  if (!sa) throw new Error('Google Sheets credentials not provided');
  const auth = new google.auth.JWT({
    email: sa.clientEmail,
    key: sa.privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  await auth.authorize();
  return google.sheets({ version: 'v4', auth });
}

export function getDefaultSpreadsheetId(): string | null {
  return process.env.GOOGLE_SPREADSHEET_ID || null;
}

export async function appendRow(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  rowValues: any[]
) {
  const range = `${sheetName}!A:Z`;
  const res = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [rowValues] }
  });
  return res.data;
}
