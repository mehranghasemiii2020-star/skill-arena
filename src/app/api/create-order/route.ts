import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const PLAN_PRICES_TOMAN: Record<'starter' | 'growth', { price: number; quota: number }> = {
  starter: { price: 390_000, quota: 15 },
  growth: { price: 990_000, quota: 60 },
};

const TOKEN_PRICE_TOMAN = 50_000;

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, serviceKey);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderType = body?.orderType as 'plan' | 'extra_tokens';
    const organizationId = String(body?.organizationId || '').trim();

    if (!organizationId || (orderType !== 'plan' && orderType !== 'extra_tokens')) {
      return NextResponse.json({ error: 'Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø³ÙØ§Ø±Ø´ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' }, { status: 400 });
    }

    let planSlug: string | null = null;
    let tokenCount = 0;
    let amountToman = 0;

    if (orderType === 'plan') {
      const slug = body?.planSlug as 'starter' | 'growth';
      if (!PLAN_PRICES_TOMAN[slug]) {
        return NextResponse.json({ error: 'Ù¾Ù„Ù† Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.' }, { status: 400 });
      }
      planSlug = slug;
      amountToman = PLAN_PRICES_TOMAN[slug].price;
    } else {
      const rawTokens = Number(body?.tokenCount ?? 0);
      if (!Number.isInteger(rawTokens) || rawTokens < 1 || rawTokens > 500) {
        return NextResponse.json({ error: 'ØªØ¹Ø¯Ø§Ø¯ ØªÙˆÚ©Ù† Ø¨Ø§ÛŒØ¯ Ø¨ÛŒÙ† Û± ØªØ§ ÛµÛ°Û° Ø¨Ø§Ø´Ø¯.' }, { status: 400 });
      }
      tokenCount = rawTokens;
      amountToman = tokenCount * TOKEN_PRICE_TOMAN;
    }

    const supabase = getServiceSupabase();

    const { data: order, error } = await supabase
      .from('organization_orders')
      .insert({
        organization_id: organizationId,
        order_type: orderType,
        plan_slug: planSlug,
        token_count: tokenCount,
        amount_toman: amountToman,
        status: 'pending',
      })
      .select('id, amount_toman')
      .single();

    if (error || !order) {
      return NextResponse.json(
        { error: 'Ø®Ø·Ø§ Ø¯Ø± Ø«Ø¨Øª Ø³ÙØ§Ø±Ø´: ' + (error?.message || '') },
        { status: 500 }
      );
    }

    const origin = req.nextUrl.origin;
    // Ø¯Ø± Ù…Ø±Ø­Ù„Ù‡ Ø§ØªØµØ§Ù„ ÙˆØ§Ù‚Ø¹ÛŒ Ø¯Ø±Ú¯Ø§Ù‡ØŒ Ø¨Ù‡ Ø¬Ø§ÛŒ callback Ù…Ø³ØªÙ‚ÛŒÙ…ØŒ authority/track_id Ø¯Ø±Ú¯Ø§Ù‡ Ø±Ø§ Ø°Ø®ÛŒØ±Ù‡ Ùˆ Ø¨Ù‡ Ø¢Ø¯Ø±Ø³ Ø¯Ø±Ú¯Ø§Ù‡ Ù‡Ø¯Ø§ÛŒØª Ú©Ù†ÛŒØ¯
    const mockCallbackUrl = `${origin}/api/billing/verify?orderId=${order.id}&status=OK`;

    return NextResponse.json({
      orderId: order.id,
      amountToman: order.amount_toman,
      paymentUrl: mockCallbackUrl,
    });
  } catch {
    return NextResponse.json({ error: 'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ± Ø¯Ø± Ø³Ø§Ø®Øª Ø³ÙØ§Ø±Ø´.' }, { status: 500 });
  }
}
