import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
import { imapService } from '@/lib/imap/imapService';
import { orderManager } from '@/lib/engine/orderManager';
import { sanitizeAlert } from '@/lib/security/sanitize';
import { readSettings } from '@/lib/storage/settingsStore';

export async function POST(req: NextRequest) {
  try {
    // SECURITY FIX (Phase 3): credentials are accepted ONLY from server-side
    // environment configuration. Request-body credentials were removed — they
    // previously allowed anyone to turn this endpoint into an arbitrary
    // mailbox probe / credential-injection vector.
    const settings = await readSettings();
    const { imapEmail: email, imapPassword: appPassword, imapHost, imapPort, imapSecure } = settings;

    if (!email || !appPassword) {
      return NextResponse.json(
        { success: false, error: 'IMAP credentials not configured on server. Set GMAIL_ADDRESS and GMAIL_APP_PASSWORD.' },
        { status: 503 }
      );
    }

    const alerts = await imapService.fetchRecentAlerts(email, appPassword, 15, { host: imapHost, port: imapPort, secure: imapSecure });
    const matchResults = [];

    for (const alert of alerts) {
      const match = await orderManager.processBankAlert(alert);
      matchResults.push({
        // SECURITY (Phase 3): sanitized alert — no raw email snippets or sender PII.
        alert: sanitizeAlert(alert),
        matched: match.matched,
        orderId: match.order?.id,
        tier: match.tier,
      });
    }

    return NextResponse.json({
      success: true,
      scannedCount: alerts.length,
      matchedCount: matchResults.filter((m) => m.matched).length,
      results: matchResults,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
