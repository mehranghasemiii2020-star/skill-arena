<<<<<<< HEAD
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
      return NextResponse.json({ error: 'اطلاعات سفارش نامعتبر است.' }, { status: 400 });
    }

    let planSlug: string | null = null;
    let tokenCount = 0;
    let amountToman = 0;

    if (orderType === 'plan') {
      const slug = body?.planSlug as 'starter' | 'growth';
      if (!PLAN_PRICES_TOMAN[slug]) {
        return NextResponse.json({ error: 'پلن انتخاب‌شده معتبر نیست.' }, { status: 400 });
      }
      planSlug = slug;
      amountToman = PLAN_PRICES_TOMAN[slug].price;
    } else {
      const rawTokens = Number(body?.tokenCount ?? 0);
      if (!Number.isInteger(rawTokens) || rawTokens < 1 || rawTokens > 500) {
        return NextResponse.json({ error: 'تعداد توکن باید بین ۱ تا ۵۰۰ باشد.' }, { status: 400 });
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
        { error: 'خطا در ثبت سفارش: ' + (error?.message || '') },
        { status: 500 }
      );
    }

    const origin = req.nextUrl.origin;
    // در مرحله اتصال واقعی درگاه، به جای callback مستقیم، authority/track_id درگاه را ذخیره و به آدرس درگاه هدایت کنید
    const mockCallbackUrl = `${origin}/api/billing/verify?orderId=${order.id}&status=OK`;

    return NextResponse.json({
      orderId: order.id,
      amountToman: order.amount_toman,
      paymentUrl: mockCallbackUrl,
    });
  } catch {
    return NextResponse.json({ error: 'خطای سرور در ساخت سفارش.' }, { status: 500 });
  }
=======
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
      return NextResponse.json({ error: 'اطلاعات سفارش نامعتبر است.' }, { status: 400 });
    }

    let planSlug: string | null = null;
    let tokenCount = 0;
    let amountToman = 0;

    if (orderType === 'plan') {
      const slug = body?.planSlug as 'starter' | 'growth';
      if (!PLAN_PRICES_TOMAN[slug]) {
        return NextResponse.json({ error: 'پلن انتخاب‌شده معتبر نیست.' }, { status: 400 });
      }
      planSlug = slug;
      amountToman = PLAN_PRICES_TOMAN[slug].price;
    } else {
      const rawTokens = Number(body?.tokenCount ?? 0);
      if (!Number.isInteger(rawTokens) || rawTokens < 1 || rawTokens > 500) {
        return NextResponse.json({ error: 'تعداد توکن باید بین ۱ تا ۵۰۰ باشد.' }, { status: 400 });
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
        { error: 'خطا در ثبت سفارش: ' + (error?.message || '') },
        { status: 500 }
      );
    }

    const origin = req.nextUrl.origin;
    // در مرحله اتصال واقعی درگاه، به جای callback مستقیم، authority/track_id درگاه را ذخیره و به آدرس درگاه هدایت کنید
    const mockCallbackUrl = `${origin}/api/billing/verify?orderId=${order.id}&status=OK`;

    return NextResponse.json({
      orderId: order.id,
      amountToman: order.amount_toman,
      paymentUrl: mockCallbackUrl,
    });
  } catch {
    return NextResponse.json({ error: 'خطای سرور در ساخت سفارش.' }, { status: 500 });
  }
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}