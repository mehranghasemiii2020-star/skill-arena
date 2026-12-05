<<<<<<< HEAD
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const PLAN_QUOTAS: Record<string, number> = {
  starter: 15,
  growth: 60,
};

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, serviceKey);
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const orderId = req.nextUrl.searchParams.get('orderId');
  const gatewayStatus = req.nextUrl.searchParams.get('status');

  if (!orderId) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  const supabase = getServiceSupabase();

  const { data: order, error: orderError } = await supabase
    .from('organization_orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (orderError || !order) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  if (order.status === 'paid') {
    return NextResponse.redirect(`${origin}/pricing?payment=success`);
  }

  // اینجا در درگاه واقعی باید استعلام/verify درگاه با order.amount_toman انجام شود
  const isVerified = gatewayStatus === 'OK';

  if (!isVerified) {
    await supabase
      .from('organization_orders')
      .update({ status: 'failed' })
      .eq('id', order.id);

    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  const { data: org } = await supabase
    .from('organizations')
    .select('id, extra_tokens_balance')
    .eq('id', order.organization_id)
    .single();

  if (!org) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  if (order.order_type === 'plan' && order.plan_slug) {
    const nextQuota = PLAN_QUOTAS[order.plan_slug] ?? 15;
    await supabase
      .from('organizations')
      .update({
        plan_slug: order.plan_slug,
        monthly_invitation_quota: nextQuota,
        used_monthly_invitations: 0,
      })
      .eq('id', org.id);
  }

  if (order.order_type === 'extra_tokens' && order.token_count > 0) {
    const nextExtra = Number(org.extra_tokens_balance ?? 0) + Number(order.token_count);
    await supabase
      .from('organizations')
      .update({
        extra_tokens_balance: nextExtra,
      })
      .eq('id', org.id);
  }

  await supabase
    .from('organization_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
    })
    .eq('id', order.id);

  return NextResponse.redirect(`${origin}/pricing?payment=success`);
=======
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const PLAN_QUOTAS: Record<string, number> = {
  starter: 15,
  growth: 60,
};

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, serviceKey);
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const orderId = req.nextUrl.searchParams.get('orderId');
  const gatewayStatus = req.nextUrl.searchParams.get('status');

  if (!orderId) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  const supabase = getServiceSupabase();

  const { data: order, error: orderError } = await supabase
    .from('organization_orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (orderError || !order) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  if (order.status === 'paid') {
    return NextResponse.redirect(`${origin}/pricing?payment=success`);
  }

  // اینجا در درگاه واقعی باید استعلام/verify درگاه با order.amount_toman انجام شود
  const isVerified = gatewayStatus === 'OK';

  if (!isVerified) {
    await supabase
      .from('organization_orders')
      .update({ status: 'failed' })
      .eq('id', order.id);

    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  const { data: org } = await supabase
    .from('organizations')
    .select('id, extra_tokens_balance')
    .eq('id', order.organization_id)
    .single();

  if (!org) {
    return NextResponse.redirect(`${origin}/pricing?payment=failed`);
  }

  if (order.order_type === 'plan' && order.plan_slug) {
    const nextQuota = PLAN_QUOTAS[order.plan_slug] ?? 15;
    await supabase
      .from('organizations')
      .update({
        plan_slug: order.plan_slug,
        monthly_invitation_quota: nextQuota,
        used_monthly_invitations: 0,
      })
      .eq('id', org.id);
  }

  if (order.order_type === 'extra_tokens' && order.token_count > 0) {
    const nextExtra = Number(org.extra_tokens_balance ?? 0) + Number(order.token_count);
    await supabase
      .from('organizations')
      .update({
        extra_tokens_balance: nextExtra,
      })
      .eq('id', org.id);
  }

  await supabase
    .from('organization_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
    })
    .eq('id', order.id);

  return NextResponse.redirect(`${origin}/pricing?payment=success`);
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}